'use strict';

// Self-update: check the GitHub release feed, download the NSIS installer,
// and run it silently so it overwrites the current install in place.
//
// Deliberately hand-rolled instead of electron-updater: this build ships an
// unsigned exe (icons are stamped with rcedit after packing), and the official
// updater insists on verifying a code signature plus maintaining latest.yml.
// Talking to the Releases API directly keeps the pipeline untouched.

const https = require('https');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const { app, ipcMain, shell } = require('electron');

const REPO = 'tingquanluo/TOX-taskboard';
const UA = 'taskboard-updater';

// app.getVersion() reports the Electron runtime version when the app is not
// packaged, so prefer the version declared in the app's own package.json.
let APP_VERSION = null;
try { APP_VERSION = require('./package.json').version; } catch (e) {}

function currentVersion() {
  return APP_VERSION || app.getVersion();
}

function parts(v) {
  return String(v || '')
    .replace(/^v/i, '')
    .split('.')
    .map(function (n) { return parseInt(n, 10) || 0; });
}

function cmpVersion(a, b) {
  const pa = parts(a);
  const pb = parts(b);
  const len = Math.max(pa.length, pb.length);
  for (let i = 0; i < len; i++) {
    const x = pa[i] || 0;
    const y = pb[i] || 0;
    if (x !== y) return x > y ? 1 : -1;
  }
  return 0;
}

function isPortable() {
  return !!process.env.PORTABLE_EXECUTABLE_DIR;
}

function fetchJson(url, redirects) {
  redirects = redirects || 0;
  return new Promise(function (resolve, reject) {
    const req = https.get(url, {
      timeout: 12000,
      headers: {
        'User-Agent': UA,
        'Accept': 'application/vnd.github+json'
      }
    }, function (res) {
      const code = res.statusCode || 0;
      if (code >= 300 && code < 400 && res.headers.location) {
        res.resume();
        if (redirects > 4) return reject(new Error('too many redirects'));
        return fetchJson(res.headers.location, redirects + 1).then(resolve, reject);
      }
      if (code !== 200) {
        res.resume();
        return reject(new Error('HTTP ' + code));
      }
      let body = '';
      res.setEncoding('utf8');
      res.on('data', function (c) { body += c; });
      res.on('end', function () {
        try { resolve(JSON.parse(body)); } catch (e) { reject(new Error('bad json')); }
      });
    });
    req.on('timeout', function () { req.destroy(new Error('timeout')); });
    req.on('error', reject);
  });
}

async function check() {
  const current = currentVersion();
  const data = await fetchJson('https://api.github.com/repos/' + REPO + '/releases/latest');
  const latest = String(data.tag_name || data.name || '').replace(/^v/i, '');
  const assets = Array.isArray(data.assets) ? data.assets : [];
  const setup = assets.find(function (a) {
    return /\.exe$/i.test(a.name) && /setup/i.test(a.name);
  });
  const portable = assets.find(function (a) {
    return /\.exe$/i.test(a.name) && /portable/i.test(a.name);
  });
  const apk = assets.find(function (a) { return /\.apk$/i.test(a.name); });
  return {
    ok: true,
    current: current,
    latest: latest || current,
    hasUpdate: !!latest && cmpVersion(latest, current) > 0,
    portableMode: isPortable(),
    setup: setup ? { name: setup.name, size: setup.size, url: setup.browser_download_url } : null,
    portableAsset: portable ? { name: portable.name, url: portable.browser_download_url } : null,
    apk: apk ? { name: apk.name, url: apk.browser_download_url } : null,
    notes: String(data.body || '').slice(0, 800),
    page: data.html_url || ('https://github.com/' + REPO + '/releases/latest')
  };
}

function download(url, name, onProgress) {
  const safeName = String(name || 'taskboard-setup.exe').replace(/[^\w.\-]/g, '_');
  const dir = path.join(app.getPath('temp'), 'taskboard-update');
  fs.mkdirSync(dir, { recursive: true });
  const target = path.join(dir, safeName);
  const tmp = target + '.part';

  return new Promise(function (resolve, reject) {
    function go(u, depth) {
      if (depth > 4) return reject(new Error('too many redirects'));
      https.get(u, {
        timeout: 30000,
        headers: { 'User-Agent': UA, 'Accept': 'application/octet-stream' }
      }, function (res) {
        const code = res.statusCode || 0;
        if (code >= 300 && code < 400 && res.headers.location) {
          res.resume();
          return go(res.headers.location, depth + 1);
        }
        if (code !== 200) {
          res.resume();
          return reject(new Error('HTTP ' + code));
        }
        const total = parseInt(res.headers['content-length'], 10) || 0;
        const out = fs.createWriteStream(tmp);
        let got = 0;
        let lastSent = 0;
        res.on('data', function (chunk) {
          got += chunk.length;
          const now = Date.now();
          if (now - lastSent > 140) {
            lastSent = now;
            try { onProgress(got, total); } catch (e) {}
          }
        });
        res.pipe(out);
        out.on('finish', function () {
          out.close(function () {
            try {
              fs.renameSync(tmp, target);
              onProgress(got, total || got);
              resolve({ ok: true, path: target, size: got });
            } catch (e) { reject(e); }
          });
        });
        out.on('error', reject);
        res.on('error', reject);
      }).on('error', reject);
    }
    go(url, 0);
  });
}

// The bundled NSIS uninstaller blocks a silent overwrite (it aborts the new
// installer when it cannot clean up the old install). Renaming it first makes
// the new installer lay its files straight on top; a fresh uninstaller is
// written by that same run.
function detachUninstaller(dir) {
  const moved = [];
  try {
    for (const name of fs.readdirSync(dir)) {
      if (/^Uninstall .*\.exe$/i.test(name)) {
        try {
          fs.renameSync(path.join(dir, name), path.join(dir, name + '.old'));
          moved.push(name);
        } catch (e) {}
      }
    }
  } catch (e) {}
  return moved;
}

// Leftover renamed uninstallers are removed once the new build is running.
function sweepOldUninstallers() {
  try {
    const dir = path.dirname(app.getPath('exe'));
    for (const name of fs.readdirSync(dir)) {
      if (/\.exe\.old$/i.test(name)) {
        try { fs.unlinkSync(path.join(dir, name)); } catch (e) {}
      }
    }
  } catch (e) {}
}

function backupData() {
  try {
    const file = path.join(app.getPath('userData'), 'tasks.json');
    if (fs.existsSync(file)) {
      fs.copyFileSync(file, file + '.pre-update.bak');
      return true;
    }
  } catch (e) {}
  return false;
}

function install(filePath) {
  if (!filePath || !fs.existsSync(filePath)) {
    return { ok: false, error: 'installer missing' };
  }
  const targetDir = path.dirname(app.getPath('exe'));
  detachUninstaller(targetDir);
  const args = ['--updated', '/S'];
  // NSIS takes /D last and without quotes; skip it if the path has spaces and
  // let the installer fall back to its recorded install location.
  if (targetDir && !/\s/.test(targetDir)) args.push('/D=' + targetDir);
  try {
    const child = spawn(filePath, args, { detached: true, stdio: 'ignore' });
    child.unref();
  } catch (e) {
    return { ok: false, error: e.message };
  }
  backupData();
  setTimeout(function () { app.quit(); }, 900);
  return { ok: true, dir: targetDir };
}

function register(sender) {
  app.whenReady().then(function () { setTimeout(sweepOldUninstallers, 4000); });
  ipcMain.handle('tb:update-info', function () {
    return { version: currentVersion(), portable: isPortable(), platform: process.platform };
  });
  ipcMain.handle('tb:update-check', function () {
    return check().catch(function (e) { return { ok: false, error: String(e.message || e) }; });
  });
  ipcMain.handle('tb:update-download', function (event, url, name) {
    return download(url, name, function (got, total) {
      if (!event.sender.isDestroyed()) {
        event.sender.send('tb:update-progress', { received: got, total: total });
      }
    }).catch(function (e) { return { ok: false, error: String(e.message || e) }; });
  });
  ipcMain.handle('tb:update-install', function (event, filePath) {
    return install(filePath);
  });
  ipcMain.handle('tb:update-open', function (event, url) {
    if (typeof url !== 'string' || url.slice(0, 8).toLowerCase() !== 'https://') return false;
    shell.openExternal(url);
    return true;
  });
}

module.exports = { register: register, isPortable: isPortable };
