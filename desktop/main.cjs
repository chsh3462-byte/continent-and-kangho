const { app, BrowserWindow, Menu } = require('electron');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
function launch() {
  Menu.setApplicationMenu(null);
  const win = new BrowserWindow({
    show: false,
    width: 1360,
    height: 850,
    minWidth: 600,
    minHeight: 420,
    backgroundColor: '#1b2327',
    webPreferences: {
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: false,
    },
  });
  win.once('ready-to-show', () => win.show());
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  const entry = path.join(__dirname, '..', 'index.html');
  const entryUrl = pathToFileURL(entry).href;
  const viewerUrl = pathToFileURL(path.join(__dirname, '..', 'knight-viewer.html')).href;
  win.webContents.on('will-navigate', (event, url) => {
    const destination = new URL(url);
    destination.search = '';
    destination.hash = '';
    if (![entryUrl, viewerUrl].includes(destination.href)) event.preventDefault();
  });
  win.loadFile(entry);
}
app.whenReady().then(launch);
app.on('activate', () => {
  if (!BrowserWindow.getAllWindows().length) launch();
});
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
