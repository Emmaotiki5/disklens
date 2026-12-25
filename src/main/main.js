'use strict';

const { app, BrowserWindow, ipcMain, dialog, shell, clipboard } = require('electron');
const path = require('path');
const os = require('os');
const { analyzeDirectory } = require('./diskService');

let mainWindow = null;
const gotLock = app.requestSingleInstanceLock();
if (!gotLock) app.quit();
else {
  app.on('second-instance', () => {
    if (mainWindow) { if (mainWindow.isMinimized()) mainWindow.restore(); mainWindow.show(); mainWindow.focus(); }
  });
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1160,
    height: 760,
    minWidth: 880,
    minHeight: 560,
    backgroundColor: '#101116',
    titleBarStyle: 'hidden',
    titleBarOverlay: { color: '#101116', symbolColor: '#e8ebf2', height: 40 },
    show: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });
  mainWindow.loadFile(path.join(__dirname, '..', 'renderer', 'index.html'));
  mainWindow.on('closed', () => { mainWindow = null; });
}

ipcMain.handle('disk:defaultDir', () => os.homedir());
ipcMain.handle('disk:pickDir', async () => {
  const res = await dialog.showOpenDialog(mainWindow, {
    title: 'Select Folder to Analyze',
    properties: ['openDirectory'],
  });
  if (res.canceled || !res.filePaths.length) return null;
  return res.filePaths[0];
});
ipcMain.handle('disk:analyze', (_e, dir) => analyzeDirectory(dir));
ipcMain.handle('shell:reveal', (_e, p) => { if (p) shell.showItemInFolder(p); });
ipcMain.handle('clip:copy', (_e, t) => { clipboard.writeText(String(t ?? '')); return true; });

app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
