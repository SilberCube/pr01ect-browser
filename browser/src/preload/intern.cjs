// Nur fuer eigene Oberflaechen (pr01ect://). Webseiten bekommen diese Datei nie.
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('pr01ect', {
  ruf: (name, ...a) => ipcRenderer.invoke('pr01ect', name, ...a),
  auf: (kanal, f) => { if (['zustand', 'modus', 'ereignis'].includes(kanal)) ipcRenderer.on(kanal, (_, d) => f(d)); },
});
