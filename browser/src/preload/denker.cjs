// Verbindung zum Rechenfenster der lokalen KI. Es kennt nur Auftraege und Antworten.
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('denker', { sag: d => ipcRenderer.send('denker', d), auf: f => ipcRenderer.on('denker', (_, d) => f(d)) });
