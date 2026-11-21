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
  buildMenu();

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

  // the page tells us its language (on start and when it changes) so the menu matches
  ipcMain.on('language:current', (_event, lang: unknown) => {
    if (isLanguage(lang) && lang !== language) {
      language = lang;
      buildMenu();
    }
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
type Language = 'en' | 'fr' | 'ar';
const LANGUAGES: { code: Language; label: string }[] = [
  { code: 'en', label: 'English' },
  { code: 'fr', label: 'Français' },
  { code: 'ar', label: 'العربية' },
];
const isLanguage = (value: unknown): value is Language => LANGUAGES.some((l) => l.code === value);
let language: Language = 'en';

/** The menu bar's own words, in the page's language. */
const MENU_TEXT: Record<Language, Record<'file' | 'reload' | 'close' | 'view' | 'fullScreen' | 'devTools' | 'help' | 'about' | 'language', string>> = {
  en: { file: 'File', reload: 'Reload', close: 'Close', view: 'View', fullScreen: 'Toggle Full Screen', devTools: 'Developer Tools', help: 'Help', about: 'About', language: 'Language' },
  fr: { file: 'Fichier', reload: 'Recharger', close: 'Fermer', view: 'Affichage', fullScreen: 'Plein écran', devTools: 'Outils de développement', help: 'Aide', about: 'À propos', language: 'Langue' },
  ar: { file: 'ملف', reload: 'إعادة التحميل', close: 'إغلاق', view: 'عرض', fullScreen: 'ملء الشاشة', devTools: 'أدوات المطور', help: 'مساعدة', about: 'حول', language: 'اللغة' },
};

/** File, View, Help and Language; the ticked language is the one the app shows. */
const buildMenu = () => {
  const text = MENU_TEXT[language];
  const template: Electron.MenuItemConstructorOptions[] = [
    {
      label: text.file,
      submenu: [
        { label: text.reload, accelerator: 'CmdOrCtrl+R', click: (_, win) => win?.reload() },
        { label: text.close, accelerator: 'CmdOrCtrl+Q', click: () => app.quit() },
      ],
    },
    {
      label: text.view,
      submenu: [
        { role: 'togglefullscreen', label: text.fullScreen },
        { role: 'toggleDevTools', label: text.devTools },
      ],
    },
    { label: text.help, submenu: [{ label: text.about, click: () => console.log('About clicked') }] },
    {
      label: text.language,
      submenu: LANGUAGES.map(({ code, label }) => ({
        label,
        type: 'radio' as const,
        checked: code === language,
        click: () => {
          language = code;
          buildMenu();
          BrowserWindow.getAllWindows().forEach((w) => w.webContents.send('language:set', code));
        },
      })),
    },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
};
