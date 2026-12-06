const { app, BrowserWindow, Menu, shell, dialog, ipcMain, safeStorage } = require('electron');
const path = require('node:path');
const fs = require('node:fs');

const APP_ICON = path.join(
  __dirname,
  'build',
  process.platform === 'win32' ? 'icon.ico' : 'icon.png'
);

if (process.platform === 'win32') {
  app.setAppUserModelId('dev.vector.desktop');
}

const isDev = !app.isPackaged;
const devUrl = process.env.VECTOR_DEV_URL || 'http://localhost:3000';

/**
 * Puter signs in through a popup that posts the session back to the embedded
 * builder with window.opener. Sending that popup to the system browser breaks
 * the opener link, so the desktop has to open it as a child window instead.
 */
const AUTH_POPUP_HOSTS = [
  /(^|\.)puter\.com$/i,
  /(^|\.)puter\.site$/i,
  /(^|\.)google\.com$/i,
  /(^|\.)googleusercontent\.com$/i,
  /(^|\.)gstatic\.com$/i,
  /(^|\.)apple\.com$/i,
  /(^|\.)github\.com$/i,
  /(^|\.)githubusercontent\.com$/i,
  /(^|\.)microsoftonline\.com$/i,
  /(^|\.)live\.com$/i,
  /(^|\.)microsoft\.com$/i,
  /(^|\.)facebook\.com$/i,
  /(^|\.)fbcdn\.net$/i,
  /(^|\.)auth0\.com$/i,
  /(^|\.)okta\.com$/i,
];

function isAuthPopup(url, frameName) {
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    return false;
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false;
  const host = parsed.hostname;
  if (/(^|\.)puter\.com$/i.test(host)) {
    // Only Puter's own sign-in popup belongs inside the app. Normal Puter
    // links ("Open Puter", templates, docs) still open in the browser.
    return /^Puter-sign-in-/i.test(frameName || '') || /^\/action\/sign-in/i.test(parsed.pathname);
  }
  return AUTH_POPUP_HOSTS.some((pattern) => pattern.test(host));
}

function handleWindowOpen({ url, frameName }) {
  if (isAuthPopup(url, frameName)) {
    return {
      action: 'allow',
      overrideBrowserWindowOptions: {
        width: 620,
        height: 760,
        minWidth: 420,
        minHeight: 560,
        autoHideMenuBar: true,
        backgroundColor: '#ffffff',
        icon: APP_ICON,
        title: 'Sign in',
        webPreferences: {
          contextIsolation: true,
          nodeIntegration: false,
          sandbox: true,
          spellcheck: false,
        },
      },
    };
  }
  if (/^https?:\/\//i.test(url)) shell.openExternal(url);
  return { action: 'deny' };
}

/** The web build ships as an extraResource so the packaged app works offline. */
function resolveAppEntry() {
  const candidates = [
    path.join(process.resourcesPath || '', 'app', 'index.html'),
    path.join(__dirname, '..', 'ui', 'web-app', 'dist', 'index.html'),
  ];
  return candidates.find((candidate) => fs.existsSync(candidate)) || null;
}

/**
 * A Chromium profile can lose localStorage (crash, disk cleanup, a killed
 * token refresh). Keep the Supabase session in the user data folder as well so
 * the desktop stays signed in instead of silently dropping to the login page.
 */
function sessionFilePath() {
  return path.join(app.getPath('userData'), 'auth-session.json');
}

function readSessionStore() {
  try {
    const parsed = JSON.parse(fs.readFileSync(sessionFilePath(), 'utf8'));
    if (!parsed || typeof parsed !== 'object') return {};
    if (parsed.encrypted && typeof parsed.data === 'string') {
      if (!safeStorage.isEncryptionAvailable()) return {};
      const plain = safeStorage.decryptString(Buffer.from(parsed.data, 'base64'));
      const store = JSON.parse(plain);
      return store && typeof store === 'object' ? store : {};
    }
    if (parsed.store && typeof parsed.store === 'object') return parsed.store;
    return parsed;
  } catch {
    return {};
  }
}

function writeSessionStore(store) {
  try {
    const file = sessionFilePath();
    fs.mkdirSync(path.dirname(file), { recursive: true });
    const payload = safeStorage.isEncryptionAvailable()
      ? { encrypted: true, data: safeStorage.encryptString(JSON.stringify(store)).toString('base64') }
      : { encrypted: false, store };
    fs.writeFileSync(file, JSON.stringify(payload), { mode: 0o600 });
  } catch {
    // Sign-in must never fail because the backup file is unwritable.
  }
}

ipcMain.handle('vector:session-get', (_event, key) => {
  if (typeof key !== 'string' || key.length > 300) return null;
  const store = readSessionStore();
  return typeof store[key] === 'string' ? store[key] : null;
});

ipcMain.handle('vector:session-set', (_event, key, value) => {
  if (typeof key !== 'string' || key.length > 300) return false;
  if (typeof value !== 'string' || value.length > 200000) return false;
  const store = readSessionStore();
  store[key] = value;
  writeSessionStore(store);
  return true;
});

ipcMain.handle('vector:session-remove', (_event, key) => {
  if (typeof key !== 'string' || key.length > 300) return false;
  const store = readSessionStore();
  delete store[key];
  writeSessionStore(store);
  return true;
});

function createWindow() {
  const win = new BrowserWindow({
    width: 1440,
    height: 960,
    minWidth: 1024,
    minHeight: 700,
    backgroundColor: '#08090A',
    icon: APP_ICON,
    titleBarStyle: process.platform === 'darwin' ? 'hiddenInset' : 'default',
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: true,
    },
  });

  win.once('ready-to-show', () => win.show());

  // External links open in the user's browser. Puter's sign-in popup is the
  // exception: it must stay inside the app so it can hand the session back.
  win.webContents.setWindowOpenHandler(handleWindowOpen);

  win.webContents.on('will-navigate', (event, url) => {
    const target = new URL(url);
    const internal = url.startsWith(devUrl) || target.protocol === 'file:';
    if (!internal) {
      event.preventDefault();
      shell.openExternal(url);
    }
  });

  if (isDev) {
    win.loadURL(devUrl).catch(() => {
      const entry = resolveAppEntry();
      if (entry) win.loadFile(entry);
    });
  } else {
    const entry = resolveAppEntry();
    if (entry) {
      win.loadFile(entry);
    } else {
      dialog.showErrorBox(
        'Vector could not start',
        'The web build was not found. Run "npm run build" in ui/web-app, then rebuild the desktop app.'
      );
    }
  }

  return win;
}

function buildMenu() {
  const template = [
    ...(process.platform === 'darwin'
      ? [{ role: 'appMenu' }]
      : []),
    {
      label: 'File',
      submenu: [
        { label: 'New project', accelerator: 'CmdOrCtrl+N', click: () => sendNav('projects') },
        { type: 'separator' },
        { role: process.platform === 'darwin' ? 'close' : 'quit' },
      ],
    },
    { role: 'editMenu' },
    {
      label: 'View',
      submenu: [
        { label: 'Dashboard', accelerator: 'CmdOrCtrl+1', click: () => sendNav('dashboard') },
        { label: 'Projects', accelerator: 'CmdOrCtrl+2', click: () => sendNav('projects') },
        { label: 'Templates', accelerator: 'CmdOrCtrl+3', click: () => sendNav('templates') },
        { type: 'separator' },
        { role: 'reload' },
        { role: 'toggleDevTools' },
        { type: 'separator' },
        { role: 'resetZoom' },
        { role: 'zoomIn' },
        { role: 'zoomOut' },
        { role: 'togglefullscreen' },
      ],
    },
    {
      role: 'help',
      submenu: [
        { label: 'Learn', click: () => sendNav('learn') },
        { label: 'Plans and pricing', click: () => sendNav('pricing') },
        { type: 'separator' },
        { label: 'Vector website', click: () => shell.openExternal('https://www.vectorco.in') },
      ],
    },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

function sendNav(tab) {
  const win = BrowserWindow.getFocusedWindow() || BrowserWindow.getAllWindows()[0];
  win?.webContents.send('vector:navigate', tab);
}

// Popups opened by the Puter frame (and its OAuth providers) stay in-app so
// the auth result can be posted back through window.opener.
app.on('web-contents-created', (_event, contents) => {
  contents.setWindowOpenHandler(handleWindowOpen);
});

// OAuth providers reject user agents that advertise Electron.
const uaPlatform =
  process.platform === 'darwin'
    ? 'Macintosh; Intel Mac OS X 10_15_7'
    : process.platform === 'win32'
      ? 'Windows NT 10.0; Win64; x64'
      : 'X11; Linux x86_64';
app.userAgentFallback =
  `Mozilla/5.0 (${uaPlatform}) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36`;

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    const win = BrowserWindow.getAllWindows()[0];
    if (win) {
      if (win.isMinimized()) win.restore();
      win.focus();
    }
  });

  app.whenReady().then(() => {
    buildMenu();
    createWindow();
    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
  });
}

