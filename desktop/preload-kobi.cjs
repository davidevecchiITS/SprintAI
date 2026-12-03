// Ponte tra la finestra trasparente di Kobi e il processo principale.
const { contextBridge, ipcRenderer, webUtils } = require('electron');

contextBridge.exposeInMainWorld('desk', {
  interattivo: (on) => ipcRenderer.send('interattivo', !!on), // il mouse è su qualcosa di cliccabile
  zona: (z) => ipcRenderer.send('zona', z), // dove sta Kobi (lì i clic e i file non passano sotto)
  azione: (id) => ipcRenderer.send('azione', id), // voce dell'HUD
  domanda: (testo) => ipcRenderer.send('domanda', testo), // la chat scritta: risponde l'IA del gestionale
  analizza: (dati) => ipcRenderer.invoke('analizza', dati), // "Analizzalo": { nome, testo } a /api/analizza
  campo: (cosa, id, tipo) => ipcRenderer.send('campo', cosa, id, tipo), // evidenzia / togli / scorri nel gestionale
  rettangolo: (id) => ipcRenderer.invoke('rettangolo', id), // dove sta un campo del gestionale
  cestina: (file) => ipcRenderer.invoke('cestina', webUtils.getPathForFile(file)), // "Brucialo": nel Cestino
  rispondi: (id, valore) => ipcRenderer.send('risposta', id, valore),
  onFinestra: (cb) => ipcRenderer.on('finestra', (_e, f) => cb(f)),
  onComando: (cb) => ipcRenderer.on('comando', (_e, c) => cb(c)),
});
