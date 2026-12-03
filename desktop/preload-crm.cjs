// Nel gestionale aperto dall'app desktop c'è window.kobi, con gli stessi metodi della mascotte nella pagina.
// Così il codice del Guardiano e dell'IA (window.kobi.esegui…) funziona uguale nel browser e sul desktop.
const { contextBridge, ipcRenderer } = require('electron');

const METODI = ['esegui', 'stato', 'vaiA', 'torna', 'dici', 'ritesto', 'zitto', 'cambiaPersonaggio', 'schiudi', 'evolvi', 'apriHud', 'chiudiHud'];
const kobi = { desktop: true, personaggi: ['pulcino', 'fenice'] };
for (const m of METODI) kobi[m] = (...args) => ipcRenderer.invoke('kobi', m, ...args);
contextBridge.exposeInMainWorld('kobi', kobi);
