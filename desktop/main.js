// Kobi desktop: la mascotte libera sopra Windows.
// - Una finestra trasparente grande quanto lo schermo (barra delle applicazioni esclusa), sempre in primo piano.
//   I clic passano alle app sotto, tranne quando il mouse è su Kobi, sull'HUD o sul fumetto.
// - finestra-attiva.ps1 dice su che finestra stai lavorando: Kobi ci si siede sopra. Il titolo resta sul PC.
// - Il gestionale (CRM) si apre in una sua finestra: lì window.kobi parla con la mascotte, che vola sui campi.
const { app, BrowserWindow, screen, ipcMain, Tray, Menu, nativeImage, shell } = require('electron');
const path = require('node:path');
const fs = require('node:fs');
const { spawn } = require('node:child_process');
const readline = require('node:readline');

if (!app.requestSingleInstanceLock()) app.quit();
// la finestra trasparente di Kobi copre tutto lo schermo: senza questo Chromium crede il gestionale "coperto"
// e non lo disegna (resta bianco finché non ci clicchi). Trovato da Mariano sul portatile della demo.
app.commandLine.appendSwitch('disable-features', 'CalculateNativeWinOcclusion');

// 127.0.0.1 e non localhost: il gestionale ascolta solo su 127.0.0.1, e Windows a volte risolve localhost come ::1
const CRM = (process.env.KOBI_CRM || 'http://127.0.0.1:3000').replace(/\/$/, '');
let kobiWin = null, crmWin = null, tray = null, watcher = null, chiusura = false;
let kobiHwnd = 0, interattivo = false, zona = null, cliccabile = null, segui = true, timerVuota = null;
const attese = new Map();
let seq = 0;

const CSS_EVIDENZIA = `[data-kobi-evidenzia]{outline:3px solid #ff8a1a !important;outline-offset:3px;border-radius:6px;animation:kobi-pulsa 1.1s ease-in-out infinite}
[data-kobi-evidenzia=allerta]{outline-color:#d81e1e !important}
[data-kobi-evidenzia=avviso]{outline-color:#f2a100 !important}
@keyframes kobi-pulsa{50%{outline-offset:7px}}`;

const log = (...a) => { if (process.env.KOBI_LOG) console.log('[kobi]', ...a); };
const invia = (canale, dato) => { if (kobiWin && !kobiWin.isDestroyed()) kobiWin.webContents.send(canale, dato); };
// chiede qualcosa alla mascotte (nella finestra trasparente) e aspetta la risposta
function chiedi(metodo, args = [], attesaMs = 20000) {
  return new Promise((ok) => {
    const id = ++seq;
    attese.set(id, ok);
    invia('comando', { id, metodo, args });
    setTimeout(() => { if (attese.has(id)) { attese.delete(id); ok(null); } }, attesaMs);
  });
}

// ---------------------------------------------------------------- l'icona: un uovo con le macchie e una fiammella (uovo.cjs, niente file)
const { pixelUovo } = require('./uovo.cjs');
const iconaUovo = (n) => nativeImage.createFromBitmap(pixelUovo(n).bgra, { width: n, height: n });

// ---------------------------------------------------------------- la finestra trasparente di Kobi
function creaKobi() {
  const wa = screen.getPrimaryDisplay().workArea;
  kobiWin = new BrowserWindow({
    ...wa,
    transparent: true, backgroundColor: '#00000000', frame: false, resizable: false, movable: false,
    minimizable: false, maximizable: false, fullscreenable: false, hasShadow: false, skipTaskbar: true,
    alwaysOnTop: true, show: false, title: 'Kobi', icon: iconaUovo(256),
    webPreferences: { preload: path.join(__dirname, 'preload-kobi.cjs'), contextIsolation: true, sandbox: true, backgroundThrottling: false },
  });
  kobiWin.setAlwaysOnTop(true, 'screen-saver');
  kobiWin.setIgnoreMouseEvents(true, { forward: true }); // con forward la pagina riceve lo stesso i movimenti del mouse
  kobiWin.loadFile(path.join(__dirname, 'kobi.html'));
  kobiWin.once('ready-to-show', () => kobiWin.showInactive());
  const h = kobiWin.getNativeWindowHandle();
  kobiHwnd = Number(h.length >= 8 ? h.readBigUInt64LE(0) : h.readUInt32LE(0));
  if (process.env.KOBI_DEBUG) kobiWin.webContents.openDevTools({ mode: 'detach' });
  if (process.env.KOBI_LOG) kobiWin.webContents.on('console-message', (e, livello, msg) => console.log('[kobi]', e.message ?? msg));
}
// i clic non passano sotto quando il mouse è su Kobi (anche durante il trascinamento di un file da Esplora file)
function controllaPuntatore() {
  if (!kobiWin || kobiWin.isDestroyed()) return;
  const p = screen.getCursorScreenPoint(), b = kobiWin.getBounds();
  const x = p.x - b.x, y = p.y - b.y;
  const sopra = !!zona && x >= zona.x - 16 && x <= zona.x + zona.w + 16 && y >= zona.y - 16 && y <= zona.y + zona.h + 16;
  const on = interattivo || sopra;
  if (on !== cliccabile) { cliccabile = on; kobiWin.setIgnoreMouseEvents(!on, { forward: true }); }
}

// ---------------------------------------------------------------- la finestra attiva
function avviaWatcher() {
  watcher = spawn('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', path.join(__dirname, 'finestra-attiva.ps1')], { windowsHide: true });
  readline.createInterface({ input: watcher.stdout }).on('line', (riga) => {
    try { finestraCambiata(JSON.parse(riga)); } catch { /* riga incompleta */ }
  });
  watcher.on('exit', () => { if (!chiusura) setTimeout(avviaWatcher, 2000); });
}
function finestraCambiata(f) {
  if (!kobiWin || kobiWin.isDestroyed() || Number(f.hwnd) === kobiHwnd) return; // Kobi stesso non conta
  const vuota = !f.titolo || /^(ShellExperienceHost|SearchHost|StartMenuExperienceHost|LockApp)$/i.test(f.app || '')
    || (/^explorer$/i.test(f.app || '') && /^(Program Manager)?$/.test(f.titolo));
  clearTimeout(timerVuota);
  // desktop, barra delle applicazioni, menu Start: aspetta un attimo prima di tornare a casa (si passa spesso di lì)
  if (vuota || f.min) { timerVuota = setTimeout(() => invia('finestra', null), 700); return; }
  const d = screen.screenToDipRect(null, { x: f.x, y: f.y, width: f.w, height: f.h });
  const b = kobiWin.getBounds();
  invia('finestra', {
    titolo: f.titolo, app: f.app, massimizzata: !!f.max, minimizzata: !!f.min,
    rect: { left: d.x - b.x, top: d.y - b.y, width: d.width, height: d.height },
  });
}

// ---------------------------------------------------------------- il gestionale in una sua finestra
function apriCRM(percorso = '/') {
  if (crmWin && !crmWin.isDestroyed()) {
    if (percorso) crmWin.loadURL(CRM + percorso);
    crmWin.show(); crmWin.focus();
    return;
  }
  crmWin = new BrowserWindow({
    width: 1320, height: 840, title: 'Gestionale · Elettroforniture Lametine', autoHideMenuBar: true, icon: iconaUovo(256),
    webPreferences: { preload: path.join(__dirname, 'preload-crm.cjs'), contextIsolation: true, sandbox: true, backgroundThrottling: false },
  });
  crmWin.loadURL(CRM + percorso);
  crmWin.webContents.on('did-finish-load', () => crmWin.webContents.insertCSS(CSS_EVIDENZIA));
  // pagina nuova caricata (non i cambi interni di Next): un fumetto rimasto aperto (guida, pulsanti) non vale più
  crmWin.webContents.on('did-navigate', () => { chiedi('zitto'); chiedi('torna'); });
  crmWin.webContents.on('did-fail-load', (_e, codice, descr, url) => {
    if (codice === -3) return; // navigazione annullata
    crmWin.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(`<body style="font:16px system-ui;padding:40px"><h2>Il gestionale non risponde</h2><p>${url}: ${descr}</p><p>Avvialo dalla radice del repo con <b>npm run demo</b> (o <b>npm run dev</b> mentre si sviluppa) e riapri il gestionale dal menu di Kobi.</p></body>`)}`);
  });
  crmWin.on('closed', () => { crmWin = null; });
}
// dove sta un campo del gestionale, in pixel della finestra di Kobi (cerca data-kobi, poi name, poi id)
async function rettangoloCampo(id, scorri = false) {
  if (!crmWin || crmWin.isDestroyed() || crmWin.isMinimized() || !crmWin.isVisible() || !kobiWin) {
    if (scorri) log('gestionale non visibile:', !!crmWin, crmWin && !crmWin.isDestroyed() && crmWin.isMinimized(), crmWin && !crmWin.isDestroyed() && crmWin.isVisible());
    return null;
  }
  const js = `(() => {
    const id = ${JSON.stringify(String(id))}, k = CSS.escape(id);
    const el = document.querySelector('[data-kobi="' + k + '"]') || document.querySelector('[name="' + k + '"]') || document.getElementById(id);
    if (!el) return { manca: k, url: location.href, conName: document.querySelectorAll('[name]').length };
    let r = el.getBoundingClientRect();
    if (${scorri ? 'true' : 'false'} && (r.top < 70 || r.bottom > innerHeight - 20)) { el.scrollIntoView({ block: 'center' }); r = el.getBoundingClientRect(); }
    return r.width || r.height ? { x: r.left, y: r.top, w: r.width, h: r.height } : null;
  })()`;
  const r = await crmWin.webContents.executeJavaScript(js, true).catch((e) => { log('rettangolo: errore', String(e)); return null; });
  if (r && r.manca) { if (scorri) log('campo non trovato:', JSON.stringify(r)); return null; }
  if (!r || !crmWin || crmWin.isDestroyed()) { if (scorri) log('campo senza misure:', id, JSON.stringify(r)); return null; }
  const c = crmWin.getContentBounds(), z = crmWin.webContents.getZoomFactor(), b = kobiWin.getBounds();
  const out = { left: c.x + r.x * z - b.x, top: c.y + r.y * z - b.y, width: r.w * z, height: r.h * z };
  if (scorri) log('campo', id, JSON.stringify(out));
  return out;
}
function suCampo(cosa, id, tipo) {
  if (!crmWin || crmWin.isDestroyed()) return;
  const togli = "document.querySelectorAll('[data-kobi-evidenzia]').forEach((e) => e.removeAttribute('data-kobi-evidenzia'));";
  const trova = `const id = ${JSON.stringify(String(id || ''))}, k = CSS.escape(id);
    const el = document.querySelector('[data-kobi="' + k + '"]') || document.querySelector('[name="' + k + '"]') || document.getElementById(id);`;
  const js = cosa === 'togli' ? `(() => { ${togli} })()`
    : cosa === 'evidenzia' ? `(() => { ${togli} ${trova} if (el) el.setAttribute('data-kobi-evidenzia', ${JSON.stringify(tipo || 'si')}); })()`
    : `(() => { ${trova} if (el) el.scrollIntoView({ block: 'center', behavior: 'smooth' }); })()`;
  crmWin.webContents.executeJavaScript(js, true).catch(() => {});
}

// ---------------------------------------------------------------- messaggi
ipcMain.on('interattivo', (_e, on) => { interattivo = !!on; controllaPuntatore(); });
ipcMain.on('zona', (_e, z) => { zona = z; });
ipcMain.on('risposta', (_e, id, valore) => { const ok = attese.get(id); if (ok) { attese.delete(id); ok(valore); } });
ipcMain.on('campo', (_e, cosa, id, tipo) => suCampo(cosa, id, tipo));
ipcMain.handle('rettangolo', (_e, id) => rettangoloCampo(id, false));
ipcMain.on('azione', (_e, id) => { if (id === 'gestionale') apriCRM('/'); });
// apre il gestionale su una pagina e, appena il Guardiano è pronto (window.kobiGuida), fa partire la guida passo per passo
async function guidaNelGestionale(passi, schermata) {
  const giaAperto = crmWin && !crmWin.isDestroyed();
  const caricato = new Promise((ok) => {
    const t = setTimeout(ok, 15000);
    const attacca = () => crmWin.webContents.once('did-finish-load', () => { clearTimeout(t); ok(); });
    if (giaAperto) attacca();
    apriCRM(schermata);
    if (!giaAperto) attacca();
  });
  await caricato;
  if (!crmWin || crmWin.isDestroyed()) return;
  const js = `new Promise((ok) => { const t = Date.now(); (function p() {
    if (typeof window.kobiGuida === 'function') { window.kobiGuida(${JSON.stringify(passi)}, '', ${JSON.stringify(schermata)}); ok(true); }
    else if (Date.now() - t < 10000) setTimeout(p, 200); else ok(false);
  })(); })`;
  const ok = await crmWin.webContents.executeJavaScript(js, true).catch(() => false);
  log('guida nel gestionale:', schermata, ok);
}
// "Analizzalo": il testo del file va a /api/analizza; se la risposta indica un campo del gestionale aperto, Kobi ci vola
ipcMain.handle('analizza', async (_e, dati) => {
  try {
    const r = await fetch(`${CRM}/api/analizza`, {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ nome: String(dati?.nome || ''), testo: String(dati?.testo || '').slice(0, 20000) }),
      signal: AbortSignal.timeout(30000),
    });
    if (!r.ok) throw new Error(String(r.status));
    const j = await r.json();
    let indica = null;
    if (j.indica) { const rect = await rettangoloCampo(j.indica, true); if (rect) indica = { id: String(j.indica), rect }; }
    chiedi('esegui', [{ stato: j.stato || 'parla', indica, testo: j.testo }]);
    return true;
  } catch (err) {
    log('analizza: errore', String(err));
    chiedi('esegui', [{ stato: 'avviso', testo: 'Adesso non riesco a leggere il file. Il gestionale è acceso? Riprova tra poco, oppure chiedi a Maria.' }]);
    return false;
  }
});
// la chat scritta: se il gestionale è aperto risponde lui (sa che pagina hai davanti), altrimenti chiediamo noi a /api/ask
ipcMain.on('domanda', async (_e, testo) => {
  const q = JSON.stringify(String(testo));
  if (crmWin && !crmWin.isDestroyed()) {
    const ok = await crmWin.webContents.executeJavaScript(
      `typeof window.kobiChiedi === 'function' ? (window.kobiChiedi(${q}), true) : false`, true).catch(() => false);
    if (ok) return;
  }
  try {
    const r = await fetch(`${CRM}/api/ask`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ domanda: String(testo) }) });
    if (!r.ok) throw new Error(String(r.status));
    const j = await r.json();
    const base = { stato: j.stato || 'parla', testo: j.testo || j.risposta || 'Non lo trovo nelle procedure.' };
    if (!Array.isArray(j.passi) || !j.passi.length) { chiedi('esegui', [base]); return; }
    // ci sono i passi del manuale: «Fammi vedere» apre il gestionale sulla pagina giusta e lì parte la guida
    const scelta = await chiedi('esegui', [{ ...base, pulsanti: [{ id: 'guida', etichetta: 'Fammi vedere', primario: true }, { id: 'no', etichetta: 'Grazie' }] }], 600000);
    if (scelta === 'guida') guidaNelGestionale(j.passi, j.schermata || '/');
  } catch (err) {
    log('domanda: errore', String(err));
    chiedi('esegui', [{ stato: 'parla', testo: "Non riesco a raggiungere l'IA: il gestionale è acceso? Aprilo dal mio menu." }]);
  }
});
// "Brucialo": il file va nel Cestino di Windows, da cui si recupera
ipcMain.handle('cestina', async (_e, percorso) => {
  try {
    if (!percorso || !fs.statSync(percorso).isFile()) return false;
    await shell.trashItem(percorso);
    return true;
  } catch { return false; }
});
// dal gestionale: window.kobi.esegui / vaiA / stato / dici … I campi si cercano nella finestra del gestionale
ipcMain.handle('kobi', async (_e, metodo, ...args) => {
  log('dal gestionale:', metodo, JSON.stringify(args).slice(0, 160));
  if (metodo === 'esegui' && args[0] && args[0].indica) {
    const id = String(args[0].indica), rect = await rettangoloCampo(id, true);
    args[0] = { ...args[0], indica: rect ? { id, rect } : null };
  } else if (metodo === 'vaiA') {
    const id = String(args[0]), rect = await rettangoloCampo(id, true);
    if (!rect) return false;
    args[0] = { id, rect };
  }
  // con i pulsanti nel fumetto si aspetta la scelta dell'utente (fino a 10 minuti)
  const pulsanti = (metodo === 'esegui' && args[0] && args[0].pulsanti) || (metodo === 'dici' && args[1] && args[1].pulsanti);
  return chiedi(metodo, args, pulsanti ? 600000 : 20000);
});

// ---------------------------------------------------------------- icona nella barra delle applicazioni
function menuTray() {
  const pg = (n) => ({ label: n[0].toUpperCase() + n.slice(1), type: 'radio', click: () => chiedi('cambiaPersonaggio', [n]) });
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: 'Kobi', enabled: false },
    { type: 'separator' },
    { label: 'Apri il gestionale', click: () => apriCRM('/') },
    { label: 'Nuovo DDT · CASO-03', click: () => apriCRM('/ddt/nuovo?caso=CASO-03') },
    { label: 'Posta · email del cambio IBAN', click: () => apriCRM('/posta/email-iban') },
    { type: 'separator' },
    { label: "Schiudi l'uovo", click: () => chiedi('schiudi', []) },
    { label: 'Evolvi in fenice', click: () => chiedi('evolvi', ['fenice']) },
    { label: 'Personaggio', submenu: [pg('pulcino'), pg('fenice')] },
    { label: 'Siediti sulla finestra attiva', type: 'checkbox', checked: segui, click: (m) => { segui = m.checked; chiedi('seguiFinestra', [segui]); } },
    { type: 'separator' },
    { label: 'Esci', click: () => app.quit() },
  ]));
}

app.whenReady().then(() => {
  creaKobi();
  avviaWatcher();
  setInterval(controllaPuntatore, 40);
  tray = new Tray(iconaUovo(32));
  tray.setToolTip('Kobi');
  tray.on('click', () => apriCRM(null));
  menuTray();
  screen.on('display-metrics-changed', () => { if (kobiWin) kobiWin.setBounds(screen.getPrimaryDisplay().workArea); });
  // per le prove: KOBI_APRI=/ddt/nuovo?caso=CASO-03 apre il gestionale dopo la schiusa; KOBI_PROVA=1 preme anche «Conferma»
  if (process.env.KOBI_APRI) {
    setTimeout(() => {
      apriCRM(process.env.KOBI_APRI);
      if (process.env.KOBI_PROVA) crmWin.webContents.once('did-finish-load', () => setTimeout(() => crmWin && crmWin.webContents.executeJavaScript("document.getElementById('ddt-conferma')?.click(); document.getElementById('iban-conferma')?.click();").catch(() => {}), 3000));
    }, 7500);
  }
});
app.on('second-instance', () => apriCRM(null));
app.on('before-quit', () => { chiusura = true; if (watcher) watcher.kill(); });
app.on('window-all-closed', () => { /* Kobi resta anche se chiudi il gestionale */ });
