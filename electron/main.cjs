// Electron main process: opens one window running the Vite-built game.
// Dev: scripts/electron-dev.mjs sets HEXFALL_DEV_URL to the Vite dev server.
// Packaged: loads dist/index.html from inside the app archive.
const { app, BrowserWindow, Menu, dialog, shell } = require('electron');
const path = require('node:path');

const devUrl = process.env.HEXFALL_DEV_URL;

/**
 * Auto-update from published GitHub Releases (draft releases are never seen).
 * Runs only in installed builds: the Windows installer and the Linux AppImage. The Windows
 * portable .exe can't replace itself, and dev runs have nothing to update.
 */
function setupAutoUpdate(win) {
  if (!app.isPackaged || process.env.PORTABLE_EXECUTABLE_DIR) return;
  if (process.platform === 'linux' && !process.env.APPIMAGE) return;

  const { autoUpdater } = require('electron-updater');
  // While Hexfall's versions are alphas/betas (0.2.0-alpha), accept pre-release versions too.
  autoUpdater.allowPrerelease = app.getVersion().includes('-');
  autoUpdater.autoDownload = true;
  autoUpdater.autoInstallOnAppQuit = true;

  let prompted = false;
  autoUpdater.on('update-downloaded', async (info) => {
    if (prompted || win.isDestroyed()) return;
    prompted = true;
    const { response } = await dialog.showMessageBox(win, {
      type: 'info',
      title: 'Update ready',
      message: `Hexfall ${info.version} is ready to install.`,
      detail: 'Restart now to update, or keep playing and it will install the next time you close the game. Your run is saved.',
      buttons: ['Restart now', 'Later'],
      defaultId: 0,
      cancelId: 1,
    });
    if (response === 0) autoUpdater.quitAndInstall();
  });
  // Offline, rate-limited, etc.: just play the current version.
  autoUpdater.on('error', (err) => console.warn('Update check failed:', err?.message ?? err));

  autoUpdater.checkForUpdates().catch(() => {});
}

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

  win.once('ready-to-show', () => {
    win.show();
    setupAutoUpdate(win);
  });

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
