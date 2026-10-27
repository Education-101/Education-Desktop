import { app, BrowserWindow, ipcMain, Menu } from 'electron';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import 'dotenv/config';
import { registerApiProxy } from './apiProxy';
import { keychainTokenStore } from './tokenStore';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// The built directory structure
//
// ├─┬─┬ dist
// │ │ └── index.html
// │ │
// │ ├─┬ dist-electron
// │ │ ├── main.js
// │ │ └── preload.mjs
// │
process.env.APP_ROOT = path.join(__dirname, '..');

// 🚧 Use ['ENV_NAME'] avoid vite:define plugin - Vite@2.x
export const VITE_DEV_SERVER_URL = process.env['VITE_DEV_SERVER_URL'];
export const MAIN_DIST = path.join(process.env.APP_ROOT, 'dist-electron');
export const RENDERER_DIST = path.join(process.env.APP_ROOT, 'dist');

process.env.VITE_PUBLIC = VITE_DEV_SERVER_URL
  ? path.join(process.env.APP_ROOT, 'public')
  : RENDERER_DIST;

let win: BrowserWindow | null;
function createWindow() {
  win = new BrowserWindow({
    icon: path.join(process.env.VITE_PUBLIC, 'electron-vite.svg'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.mjs'),
    },
    title: 'Education-101',
    width: 1200,
    height: 800,
    minWidth: 1000, // minimum width
    minHeight: 600, // minimum height
  });
  // menu
  const menu = Menu.buildFromTemplate(menuTemplate);
  Menu.setApplicationMenu(menu);

  if (VITE_DEV_SERVER_URL) {
    win.loadURL(VITE_DEV_SERVER_URL);
  } else {
    // win.loadFile('dist/index.html')
    win.loadFile(path.join(RENDERER_DIST, 'index.html'));
  }
}
app.whenReady().then(() => {
  // register IPC handlers before creating the window
  registerApiProxy({
    tokens: keychainTokenStore(),
    // the server rejected the saved login: send every window to sign-in
    onSignedOut: () =>
      BrowserWindow.getAllWindows().forEach((w) => w.webContents.send('auth:expired')),
  });

  // after a confirm()/alert() popup on Windows, text fields stop taking keys
  // until the window is focused again
  ipcMain.handle('window:refocus', (event) => {
    const w = BrowserWindow.fromWebContents(event.sender);
    w?.blur();
    w?.focus();
    event.sender.focus();
  });

  // THEN create the window
  createWindow();
});
// Quit when all windows are closed, except on macOS. There, it's common
// for applications and their menu bar to stay active until the user quits
// explicitly with Cmd + Q.
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
    win = null;
  }
});

app.on('activate', () => {
  // On OS X it's common to re-create a window in the app when the
  // dock icon is clicked and there are no other windows open.
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});
const menuTemplate: Electron.MenuItemConstructorOptions[] = [
  {
    label: 'File',
    submenu: [
      {
        label: 'Reload',
        accelerator: 'CmdOrCtrl+R',
        click: (_, win) => win?.reload(),
      },
      {
        label: 'Close',
        accelerator: 'CmdOrCtrl+Q',
        click: () => app.quit(),
      },
    ],
  },
  {
    label: 'View',
    submenu: [{ role: 'togglefullscreen' }, { role: 'toggleDevTools' }],
  },
  {
    label: 'Help',
    submenu: [
      {
        label: 'About',
        click: () => {
          console.log('About clicked');
        },
      },
    ],
  },
];