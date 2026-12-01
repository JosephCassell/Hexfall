// Electron main process: opens one window running the Vite-built game.
// Dev: scripts/electron-dev.mjs sets HEXFALL_DEV_URL to the Vite dev server.
// Packaged: loads dist/index.html from inside the app archive.
const { app, BrowserWindow, Menu, shell } = require('electron');
const path = require('node:path');

const devUrl = process.env.HEXFALL_DEV_URL;

function createWindow() {
  const win = new BrowserWindow({
    width: 1600,
    height: 900,
    minWidth: 1024,
    minHeight: 640,
    backgroundColor: '#0a0b12',
    title: 'Hexfall',
    show: false,
    autoHideMenuBar: true,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      // Keep the game running at full speed when the window loses focus.
      backgroundThrottling: false,
    },
  });

  win.once('ready-to-show', () => win.show());

  // The game is self-contained: never navigate the window away or open new windows in-app.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (event, url) => {
    if (devUrl && url.startsWith(devUrl)) return;
    event.preventDefault();
  });

  // With no menu there are no default accelerators, so wire the useful ones by hand.
  win.webContents.on('before-input-event', (event, input) => {
    if (input.type !== 'keyDown') return;
    if (input.key === 'F11' || (input.alt && input.key === 'Enter')) {
      win.setFullScreen(!win.isFullScreen());
      event.preventDefault();
    } else if (input.key === 'F12' && !app.isPackaged) {
      win.webContents.toggleDevTools();
      event.preventDefault();
    } else if ((input.control || input.meta) && input.key.toLowerCase() === 'r' && !app.isPackaged) {
      win.webContents.reload();
      event.preventDefault();
    }
  });

  if (devUrl) win.loadURL(devUrl);
  else win.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
}

// One copy at a time: a second launch focuses the existing window (saves live in shared localStorage).
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    const [win] = BrowserWindow.getAllWindows();
    if (win) {
      if (win.isMinimized()) win.restore();
      win.focus();
    }
  });

  Menu.setApplicationMenu(null);
  app.whenReady().then(() => {
    createWindow();
    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  });
  app.on('window-all-closed', () => app.quit());
}
