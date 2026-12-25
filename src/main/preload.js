'use strict';

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('diskLens', {
  getDefaultDir: () => ipcRenderer.invoke('disk:defaultDir'),
  pickDir: () => ipcRenderer.invoke('disk:pickDir'),
  analyze: (dir) => ipcRenderer.invoke('disk:analyze', dir),
  reveal: (p) => ipcRenderer.invoke('shell:reveal', p),
  copy: (t) => ipcRenderer.invoke('clip:copy', t),
});
