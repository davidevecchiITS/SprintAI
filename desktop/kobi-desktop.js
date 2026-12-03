// Kobi sul desktop: il motore della mascotte dentro la finestra trasparente di Electron.
// Riceve la finestra attiva e i comandi dal gestionale (via main.js); i campi del gestionale sono «remoti».
import { createKobi } from '../components/mascotte/engine.js';
import { VOCI_HUD } from '../components/mascotte/hud.js';

const desk = window.desk;

// ---------------------------------------------------------------- campi del gestionale: rettangolo aggiornato circa 8 volte al secondo
let attivo = null;
const NASCOSTO = { left: -1e4, top: -1e4, right: -1e4, bottom: -1e4, width: 0, height: 0 };
const conBordi = (r) => r && { ...r, right: r.left + r.width, bottom: r.top + r.height };
function campoRemoto({ id, rect }) {
  const v = {
    id, r: conBordi(rect), isConnected: !!rect, persi: 0,
    getBoundingClientRect: () => v.r || NASCOSTO,
    scrollIntoView: () => desk.campo('scorri', id),
    kobiEvidenzia: (tipo) => desk.campo('evidenzia', id, tipo),
    kobiTogli: () => { desk.campo('togli', id); if (attivo === v) attivo = null; },
  };
  attivo = v;
  return v;
}
setInterval(async () => {
  const v = attivo;
  if (!v) return;
  const r = await desk.rettangolo(v.id);
  if (v !== attivo) return;
  if (r) { v.r = conBordi(r); v.persi = 0; v.isConnected = true; }
  else if (++v.persi > 4) v.isConnected = false; // sparito davvero (pagina cambiata, gestionale chiuso o ridotto a icona)
}, 120);

// ---------------------------------------------------------------- la mascotte
const PROSSIMAMENTE = {
  ritaglio: 'Il ritaglio dello schermo arriva presto: per ora trascinami un file.',
  voce: 'Il microfono arriva presto: per ora scrivimi.',
};
const kobi = createKobi({
  altezza: 120,
  seguiFinestra: true,
  campoRemoto,
  voci: [...VOCI_HUD, { id: 'gestionale', etichetta: 'Apri il gestionale', icona: 'documento' }],
  onInterattivo: (on) => desk.interattivo(on),
  onZona: (z) => desk.zona(z),
  onDomanda: ({ testo }) => desk.domanda(testo),
  onAzione: ({ id }) => {
    desk.azione(id);
    if (PROSSIMAMENTE[id]) kobi.dici(PROSSIMAMENTE[id]);
  },
  onFile: async ({ azione, file }) => {
    if (azione === 'elimina') {
      const ok = await desk.cestina(file);
      kobi.dici(ok ? `«${file.name}» è nel Cestino: se ti serve, lo recuperi da lì.` : `Non sono riuscito a buttare «${file.name}».`);
    } else if (azione === 'analizza') {
      // come analizzaFile di lib/ia/kobi-client.js: solo file di testo brevi; foto e PDF sono roadmap
      const testuale = (file.type || '').startsWith('text/') || file.type === 'message/rfc822' || /\.(eml|txt|md|csv|html?|json|log)$/i.test(file.name || '');
      if (!testuale || file.size > 300000) {
        kobi.esegui({ stato: 'parla', testo: testuale ? 'Questo file è troppo grande per me: per ora leggo email e documenti di testo brevi.' : 'Per ora leggo email e file di testo. Foto e PDF li imparo presto!' });
        return;
      }
      desk.analizza({ nome: file.name, testo: (await file.text()).slice(0, 20000) }); // risponde l'IA del gestionale (/api/analizza)
    }
  },
});

desk.onFinestra((f) => kobi.finestraAttiva(f));
desk.onComando(async ({ id, metodo, args }) => {
  let v = null;
  try { v = await kobi[metodo]?.(...(args || [])); } catch (e) { console.error('[kobi]', e); }
  desk.rispondi(id, typeof v === 'boolean' || typeof v === 'string' ? v : null);
});

// all'avvio l'uovo cade ed esce il personaggio scelto (la prima volta il pulcino)
let scelto = null;
try { scelto = localStorage.getItem('kobi-personaggio'); } catch { /* niente */ }
kobi.schiudi(scelto || 'pulcino');
