// Kobi · motore della mascotte dentro il gestionale.
// Un canvas trasparente sopra la pagina (lascia passare i clic), un personaggio 3D in stile «fiamma viva»,
// gli stati come linguaggio e il volo fino ai campi marcati con data-kobi.
// JS puro: funziona in qualunque pagina; in React/Next.js si monta con Mascotte.jsx.
//
//   const kobi = createKobi();                       // anche window.kobi
//   kobi.esegui({ dici, stato, indica });            // l'intenzione dell'IA (o delle regole)
//   kobi.stato('pensa'); kobi.vaiA('ddt.riga-1.prezzo'); kobi.torna(); kobi.dici('...');
//   kobi.cambiaPersonaggio('pulcino');               // fenice (predefinito) o pulcino
import * as THREE from 'three';
import { creaTexture, creaKitViva, FUOCO } from './kit-viva.js';
import { PERSONAGGI } from './personaggi.js';
import { creaFumetto } from './fumetto.js';
import { creaUovo, creaScintille, pulcinoInSchiusa, SCHIUSA, UOVO_DX } from './schiusa.js';
import { creaHud, creaCarta, VOCI_HUD, VOCI_FILE, STILE_HUD } from './hud.js';
import { creaChat, STILE_CHAT } from './chat.js';

export const STATI = ['riposo', 'ascolta', 'pensa', 'parla', 'felice', 'allerta', 'avviso', 'dorme'];
const ALIAS = {
  sit: 'riposo', idle: 'riposo', listen: 'ascolta', think: 'pensa', talk: 'parla', happy: 'felice',
  alert: 'allerta', warn: 'avviso', warning: 'avviso', sleep: 'dorme',
};
// accetta i nomi italiani e quelli inglesi della prova delle intenzioni (parla | happy | alert)
export function normalizzaStato(s) {
  if (!s) return null;
  const k = String(s).toLowerCase().trim();
  const n = ALIAS[k] || k;
  return STATI.includes(n) ? n : null;
}

// pose: un bersaglio di parametri per umore, smorzato a ogni fotogramma (come nel prototipo)
const BASE = { bob: 1, open: 1, happy: 0, wide: 0, mouth: 0, talk: 0, think: 0, alert: 0, warn: 0, sleep: 0, jump: 0, lean: 0, point: 0, fly: 0, hang: 0, ali: 0, fiamma: 0 };
const GESTI = ['guarda', 'saltello', 'ali', 'fiamma']; // piccoli gesti a riposo: si guarda intorno, saltella, stiracchia le ali, ravviva il fuoco
const POSE = {
  riposo: {},
  ascolta: { wide: 0.55, lean: 1, bob: 0.6 },
  pensa: { think: 1, bob: 0.7 },
  parla: { talk: 1 },
  felice: { happy: 1, jump: 1, mouth: 0.35 },
  allerta: { alert: 1, wide: 1, mouth: 0.6, bob: 0.3 },
  avviso: { warn: 1, wide: 0.45, lean: 0.5, bob: 0.6 },
  dorme: { sleep: 1, open: 0, bob: 0.5 },
};
const DURATA = { felice: 3 }; // poi torna a riposo da sé
const H_REF = 2.5; // altezza di riferimento in unità: tutti i personaggi vengono scalati a questa
const CHIAVE = 'kobi-personaggio'; // la scelta del personaggio resta nel browser (non è un dato sull'attività)

const STILE = `
.kobi-canvas{position:fixed;inset:0;width:100%;height:100%;display:block;pointer-events:none}
.kobi-fumetto{position:fixed;left:0;top:0;max-width:min(300px,calc(100vw - 16px));box-sizing:border-box;margin:0;padding:10px 14px;
  background:#fffdf8;color:#24161c;border:2px solid #24161c;border-radius:14px;box-shadow:0 6px 20px rgba(36,22,28,.18);
  font:500 15px/1.4 system-ui,"Segoe UI",sans-serif;cursor:pointer;will-change:transform}
.kobi-fumetto[hidden]{display:none}
.kobi-fumetto p{margin:0;white-space:pre-line}
.kobi-fumetto::after{content:"";position:absolute;left:var(--coda,50%);bottom:-9px;width:14px;height:14px;background:inherit;
  border:inherit;border-top:0;border-left:0;transform:translateX(-50%) rotate(45deg)}
.kobi-fumetto[data-umore=allerta]{border-color:#c41616}
.kobi-fumetto[data-umore=avviso]{border-color:#d98200}
.kobi-fumetto[data-coda=no]::after{display:none}
.kobi-pulsanti{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px;opacity:.35;pointer-events:none;transition:opacity .2s}
.kobi-pulsanti.pronti{opacity:1;pointer-events:auto}
.kobi-pulsanti[hidden]{display:none}
.kobi-pulsanti button{font:600 13px/1 system-ui,"Segoe UI",sans-serif;color:#24161c;background:#fff;border:2px solid #24161c;border-radius:8px;padding:8px 12px;cursor:pointer}
.kobi-pulsanti button:hover,.kobi-pulsanti button:focus-visible{background:#ffe9d6;outline:none}
.kobi-pulsanti button[data-primario]{background:#24161c;color:#fff}
.kobi-fumetto[data-umore=allerta] .kobi-pulsanti button[data-primario]{background:#c41616;border-color:#c41616}
.kobi-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.kobi-menu{position:fixed;min-width:180px;padding:6px;background:#fffdf8;border:2px solid #24161c;border-radius:12px;
  box-shadow:0 6px 20px rgba(36,22,28,.18);font:500 14px/1.3 system-ui,"Segoe UI",sans-serif;color:#24161c}
.kobi-menu[hidden]{display:none}
.kobi-menu b{display:block;padding:4px 8px 6px;font-size:12px;color:#6b5a60}
.kobi-menu button{display:block;width:100%;text-align:left;font:inherit;color:inherit;background:none;border:0;border-radius:8px;padding:8px;cursor:pointer}
.kobi-menu button:hover,.kobi-menu button:focus-visible{background:#ffe9d6;outline:none}
.kobi-menu button[aria-checked=true]::after{content:" ✓";color:#e2560f}
[data-kobi-evidenzia]{outline:3px solid #ff8a1a !important;outline-offset:3px;border-radius:6px;animation:kobi-pulsa 1.1s ease-in-out infinite}
[data-kobi-evidenzia=allerta]{outline-color:#d81e1e !important}
[data-kobi-evidenzia=avviso]{outline-color:#f2a100 !important}
@keyframes kobi-pulsa{50%{outline-offset:7px}}
@media (prefers-reduced-motion:reduce){[data-kobi-evidenzia]{animation:none}}
`;

export function createKobi(opzioni = {}) {
  const o = {
    altezza: 110, // pixel sullo schermo
    personaggio: null, // null = l'ultimo scelto, altrimenti il primo di PERSONAGGI
    casa: { destra: 84, basso: 16 }, // dove si siede quando non ha niente da fare (pixel dal bordo)
    inattivo: 60, // secondi senza attività prima di addormentarsi (0 = mai)
    zIndex: 2147483000,
    globale: true, // espone window.kobi
    menu: true, // tasto destro su Kobi: scegli il personaggio
    schiusa: false, // true = all'avvio cade l'uovo ed esce il pulcino (il primo giorno)
    voci: VOCI_HUD, // le voci dell'HUD ad arco che si apre cliccando Kobi
    onAzione: null, // (detail: { id }) quando si sceglie una voce dell'HUD; c'è anche l'evento window «kobi:azione»
    onFile: null, // (detail: { azione: 'analizza' | 'elimina', file }) quando gli consegni un file; evento «kobi:file»
    onDomanda: null, // (detail: { testo }) la domanda scritta nella chat dell'HUD; senza, «Scrivi a Kobi» manda solo kobi:azione
    ...opzioni,
  };
  const { damp, clamp, lerp } = THREE.MathUtils;
  const rand = (a, b) => a + Math.random() * (b - a);

  // ---------------------------------------------------------------- DOM e renderer
  if (!document.getElementById('kobi-stile')) {
    const st = document.createElement('style');
    st.id = 'kobi-stile';
    st.textContent = STILE + STILE_HUD + STILE_CHAT;
    document.head.append(st);
  }
  const canvas = document.createElement('canvas');
  canvas.className = 'kobi-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.zIndex = String(o.zIndex);
  document.body.append(canvas);

  // low-power: il browser usa la GPU integrata e lascia la VRAM della NVIDIA ai modelli locali
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene();
  // camera ortografica dritta: 1 unità = PPU pixel, così i punti del mondo coincidono con i pixel della pagina
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
  camera.position.set(0, 0, 30);
  camera.lookAt(0, 0, 0);
  const PPU = o.altezza / H_REF;
  const view = { w: 1, h: 1 };
  const wx = (px) => (px - view.w / 2) / PPU, wy = (py) => (view.h / 2 - py) / PPU;
  const sx = (x) => x * PPU + view.w / 2, sy = (y) => view.h / 2 - y * PPU;
  function resize() {
    view.w = canvas.clientWidth || window.innerWidth;
    view.h = canvas.clientHeight || window.innerHeight;
    renderer.setSize(view.w, view.h, false);
    camera.left = -view.w / 2 / PPU; camera.right = view.w / 2 / PPU;
    camera.top = view.h / 2 / PPU; camera.bottom = -view.h / 2 / PPU;
    camera.updateProjectionMatrix();
  }
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  resize();

  const TX = creaTexture();
  const K = creaKitViva(TX);
  K.luci(scene, renderer);

  // gerarchia: holder (piedi + oscillazione) > tilt (un filo dall'alto) > scala (stessa altezza per tutti) > personaggio
  const holder = new THREE.Group();
  scene.add(holder);
  const tilt = new THREE.Group();
  tilt.rotation.x = 0.16;
  holder.add(tilt);
  const scala = new THREE.Group();
  tilt.add(scala);

  let pg = null, scalaBase = 1; // il personaggio attuale
  function leggiScelta() { try { return localStorage.getItem(CHIAVE); } catch { return null; } }
  function cambiaPersonaggio(nome) {
    const make = PERSONAGGI[nome];
    if (!make) { console.warn(`[kobi] personaggio sconosciuto: ${nome}`); return false; }
    if (pg && pg.nome === nome) return true;
    if (pg) pg.dispose();
    pg = make(K);
    scala.add(pg.root);
    scalaBase = H_REF / pg.misure.altezza;
    scala.scale.setScalar(scalaBase);
    try { localStorage.setItem(CHIAVE, nome); } catch { /* navigazione privata: pazienza */ }
    aggiornaMenu();
    return true;
  }

  // ombra morbida sotto i piedi (un'ellisse dietro al personaggio)
  const ombra = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({ map: TX.ombra, transparent: true, depthWrite: false, opacity: 0.26 }),
  );
  ombra.position.z = -3;
  ombra.renderOrder = -1;
  scene.add(ombra);

  // effetti sopra la testa: pensiero, «!», z, cuori
  const fx = (() => {
    const mk = (map) => {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthTest: false, depthWrite: false }));
      s.renderOrder = 20; s.visible = false; scene.add(s); return s;
    };
    const dots = [mk(TX.pensiero), mk(TX.pensiero), mk(TX.pensiero)], bang = mk(TX.allerta), warn = mk(TX.avviso);
    const zs = [mk(TX.z), mk(TX.z)], hearts = [mk(TX.cuore), mk(TX.cuore), mk(TX.cuore)];
    return {
      // quanto spazio occupano sopra la testa (in unità), per alzare il fumetto
      alto: (P) => (P.alert > 0.3 || P.warn > 0.3 || P.sleep > 0.3 || P.happy > 0.3 ? 0.9 : 0),
      update(t, P, top, lato) {
        dots.forEach((s, i) => {
          s.visible = P.think > 0.03;
          s.scale.setScalar([0.1, 0.15, 0.22][i] * P.think * (0.85 + 0.15 * Math.sin(t * 4 - i * 0.9)));
          s.position.set(top.x + lato * (0.42 + i * 0.24), top.y - 0.3 + i * 0.26, 5);
        });
        bang.visible = P.alert > 0.05;
        bang.scale.setScalar(0.5 * Math.min(1, P.alert * 1.3) * (1 + 0.08 * Math.sin(t * 12)));
        bang.position.set(top.x, top.y + 0.3, 5);
        warn.visible = P.warn > 0.05 && !bang.visible;
        warn.scale.setScalar(0.44 * Math.min(1, P.warn * 1.3));
        warn.position.set(top.x, top.y + 0.28, 5);
        zs.forEach((s, i) => {
          const ph = (t * 0.45 + i * 0.5) % 1;
          s.visible = P.sleep > 0.3;
          s.position.set(top.x + lato * (0.3 + ph * 0.35), top.y - 0.1 + ph * 0.7, 5);
          s.scale.setScalar((0.16 + ph * 0.18) * P.sleep);
          s.material.opacity = Math.min(1, (1 - ph) * 2.5) * P.sleep;
        });
        hearts.forEach((s, i) => {
          const ph = (t * 0.6 + i / 3) % 1;
          s.visible = P.happy > 0.3;
          s.position.set(top.x + Math.sin(i * 2.1) * 0.6, top.y - 0.3 + ph * 0.9, 5);
          s.scale.setScalar(0.2 * P.happy * (0.7 + 0.3 * Math.sin(ph * Math.PI)));
          s.material.opacity = Math.min(1, (1 - ph) * 3) * P.happy;
        });
      },
    };
  })();

  const scintille = creaScintille(scene, TX);
  // lampo dell'evoluzione
  const lampo = new THREE.Sprite(new THREE.SpriteMaterial({ map: TX.alone, transparent: true, depthWrite: false, depthTest: false, color: '#ffd27a', opacity: 0 }));
  lampo.renderOrder = 18;
  lampo.visible = false;
  scene.add(lampo);

  const fumetto = creaFumetto({ onClick: () => zitto() });

  // menu del tasto destro: scegli il personaggio
  const menu = document.createElement('div');
  menu.className = 'kobi-menu';
  menu.hidden = true;
  menu.setAttribute('role', 'menu');
  menu.style.zIndex = String(o.zIndex + 2);
  menu.innerHTML = '<b>Scegli il personaggio</b>';
  for (const [nome, make] of Object.entries(PERSONAGGI)) {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('role', 'menuitemradio');
    b.dataset.personaggio = nome;
    b.textContent = nome.charAt(0).toUpperCase() + nome.slice(1);
    b.addEventListener('click', () => { cambiaPersonaggio(nome); chiudiMenu(); stato('felice'); });
    menu.append(b);
    void make;
  }
  document.body.append(menu);
  function aggiornaMenu() {
    for (const b of menu.querySelectorAll('button')) b.setAttribute('aria-checked', String(pg && b.dataset.personaggio === pg.nome));
  }
  function apriMenu(x, y) {
    menu.hidden = false;
    const r = menu.getBoundingClientRect();
    menu.style.left = `${Math.min(x, view.w - r.width - 8)}px`;
    menu.style.top = `${Math.min(y, view.h - r.height - 8)}px`;
    menu.querySelector('button[aria-checked=true]')?.focus();
  }
  function chiudiMenu() { menu.hidden = true; }

  // ---------------------------------------------------------------- HUD ad arco e file consegnati
  const hud = creaHud({ zIndex: o.zIndex + 3, onScegli: (id) => scegli(id) });
  const COL_FUOCO = FUOCO.norm.map((h) => new THREE.Color(h));
  let hudModo = null, carta = null, rogo = null, fileDrag = null;
  function emetti(tipo, detail) {
    const cb = { azione: o.onAzione, file: o.onFile, domanda: o.onDomanda }[tipo];
    try { cb?.(detail); } catch (err) { console.error('[kobi]', err); }
    window.dispatchEvent(new CustomEvent(`kobi:${tipo}`, { detail }));
  }
  const centroKobi = () => ({ cx: sx(S.x), cy: sy(S.y) - 0.95 * PPU });
  function apriHud() {
    if (schiusa || evo) return;
    zitto(); // il fumetto non resta sotto l'arco
    const { cx, cy } = centroKobi();
    const verso = Math.atan2(view.h / 2 - cy, view.w / 2 - cx); // il ventaglio si apre verso il centro dello schermo
    hud.apri(o.voci, { cx, cy, raggio: 2.6 * PPU, verso, passo: 0.6, vw: view.w, vh: view.h });
    hudModo = 'hud';
    stato('ascolta');
    squashV = -3;
  }
  function chiudiHud() {
    if (!hud.aperto) return;
    const modo = hudModo;
    hudModo = null;
    hud.chiudi();
    if (modo === 'file') annullaCarta();
    else if (S.umore === 'ascolta') stato('riposo');
  }
  function scegli(id) {
    const modo = hudModo;
    hudModo = null;
    hud.chiudi();
    if (modo === 'file') return decidiFile(id);
    if (id === 'personaggio') { const { cx, cy } = centroKobi(); apriMenu(cx - 220, cy - 140); stato('riposo'); return; }
    if (id === 'chat' && o.onDomanda) { const t = pg.top(); chat.apri(sx(t.x), sy(t.y), view.w); stato('ascolta'); return; }
    if (id !== 'chat' && id !== 'voce') stato('riposo'); // chat e voce: resta in ascolto
    emetti('azione', { id });
  }
  // la chat scritta: la domanda va a chi monta Kobi (o.onDomanda), Kobi intanto pensa
  const chat = creaChat({ zIndex: o.zIndex + 3, onInvia: (testo) => { stato('pensa'); emetti('domanda', { testo }); } });
  // un file lasciato su Kobi: lo tiene sopra la testa e chiede che cosa farne
  function riceviFile(file) {
    zitto();
    chiudiMenu();
    if (hud.aperto) { hudModo = null; hud.chiudi(); }
    if (carta) { carta.el.remove(); carta = null; }
    carta = { file, el: creaCarta(file, o.zIndex - 1), via: false, rect: null }; // sotto al canvas: le fiamme 3D ci passano sopra
    stato('ascolta');
    squashV = -4;
    const { cx, cy } = centroKobi();
    hud.apri(VOCI_FILE, { cx, cy, raggio: 2.1 * PPU, verso: cx > view.w / 2 ? Math.PI : 0, passo: 0.85, vw: view.w, vh: view.h, modo: 'file' });
    hudModo = 'file';
  }
  function decidiFile(id) {
    const c = carta;
    if (!c) return;
    if (id === 'analizza') {
      c.via = true;
      const r = c.rect || c.el.getBoundingClientRect(), { cx, cy } = centroKobi();
      c.el.classList.add('mangia'); // la scheda gli entra in testa
      c.el.style.transform = `translate(${cx - r.width / 2}px, ${cy - r.height / 2}px) scale(0.08)`;
      c.el.style.opacity = '0';
      setTimeout(() => { c.el.remove(); if (carta === c) carta = null; squashV = -4; }, 470);
      stato('pensa');
      emetti('file', { azione: 'analizza', file: c.file });
    } else if (id === 'elimina') {
      c.via = true;
      if (!c.rect) { const r = c.el.getBoundingClientRect(); c.rect = { left: r.left, top: r.top, width: r.width, height: r.height }; }
      // lingue di fuoco sottili e di altezze diverse lungo il bordo che brucia
      const fuochi = [[0.08, 0.5, 1.2], [0.25, 0.65, 1.7], [0.42, 0.55, 1.35], [0.58, 0.7, 1.9], [0.75, 0.5, 1.25], [0.92, 0.55, 1.45]]
        .map(([u, w, h], i) => {
          const f = K.piuma(w, h);
          f.paint(COL_FUOCO);
          f.pivot.scale.setScalar(0.001);
          f.u = u + (Math.random() - 0.5) * 0.06;
          f.fase = i * 1.7 + Math.random();
          scene.add(f.pivot);
          return f;
        });
      rogo = { t: 0, c, fuochi, prossima: 0 };
      stato('riposo');
      emetti('file', { azione: 'elimina', file: c.file });
    } else annullaCarta();
  }
  function annullaCarta() {
    const c = carta;
    if (!c || c.via) return;
    carta = null;
    c.el.style.transition = 'opacity .25s';
    c.el.style.opacity = '0';
    setTimeout(() => c.el.remove(), 260);
    if (S.umore === 'ascolta') stato('riposo');
  }
  function fineRogo() {
    const r = rogo;
    rogo = null;
    const mats = r.fuochi.map((f) => f.pivot.children[0].material);
    K.dimentica(mats);
    for (const f of r.fuochi) f.pivot.removeFromParent();
    for (const m of mats) m.dispose();
    r.c.el.remove();
    if (carta === r.c) carta = null;
    stato('felice');
  }

  // ---------------------------------------------------------------- stato
  const S = { umore: 'riposo', tUmore: 0, dormeDaSolo: false, modo: 'casa', x: 0, y: 0, dir: -1, pointDir: 0, campo: null, parlando: false, ultimo: 0 };
  const P = { ...BASE }, T = { ...BASE };
  const look = { x: 0, y: 0 };
  const mouse = { x: 0, y: 0, t: -99, visto: false };
  const ctx = { t: 0, dt: 0, P, look, blink: 1, mouth: 0, jumpY: 0, squash: 1, facing: -0.45, pointDir: 0 };
  let tempo = 0, facing = -0.45, swing = 0, squash = 1, squashV = 0, blinkIn = rand(1, 3), blinkOn = 0;
  let volo = null, press = null, hover = false, grabVX = 0, giro = 0;
  let schiusa = null, evo = null; // le due grandi animazioni: l'uovo che si schiude, il pulcino che diventa fenice
  let gesto = null, gestoT = 0, gestoIn = 6 + Math.random() * 4;
  const tmpV = new THREE.Vector3();
  const corpo = { left: 0, top: 0, right: 0, bottom: 0 }, ostacoli = [];
  let zonaT = 0, zonaK = '';
  const casa = { ...o.casa };

  function attivita() {
    S.ultimo = tempo;
    if (S.umore === 'dorme' && S.dormeDaSolo) { S.umore = 'riposo'; S.tUmore = 0; S.dormeDaSolo = false; }
  }
  function stato(nome, { daSolo = false } = {}) {
    const n = normalizzaStato(nome);
    if (!n) { console.warn(`[kobi] stato sconosciuto: ${nome}`); return false; }
    if (!daSolo) attivita();
    S.umore = n;
    S.tUmore = 0;
    S.dormeDaSolo = daSolo && n === 'dorme';
    evidenzia();
    return true;
  }

  // ---------------------------------------------------------------- posti: casa e campi della pagina (in pixel)
  const metaCasa = () => ({ px: view.w - casa.destra, py: view.h - casa.basso, dir: 0 });
  function metaCampo(el) {
    if (!el.isConnected) return null;
    const r = el.getBoundingClientRect();
    if (!r.width && !r.height) return null; // nascosto
    const half = 0.8 * PPU, gap = 8;
    const ali = pg.misure.ali * (H_REF / pg.misure.altezza) * PPU; // altezza delle ali sullo schermo
    let px, py, dir;
    if (r.right + gap + 2 * half < view.w - 4) { px = r.right + gap + half; dir = -1; } // a destra del campo, indica a sinistra
    else if (r.left - gap - 2 * half > 4) { px = r.left - gap - half; dir = 1; } // a sinistra, indica a destra
    else { px = clamp(r.right - half, half, view.w - half); dir = 0; } // nessuno spazio ai lati: si posa sopra
    py = dir ? r.top + r.height / 2 + ali * 0.85 : r.top + 2;
    py = clamp(py, 2.2 * PPU, view.h - 4); // tutto il corpo resta nella finestra
    return { px, py, dir };
  }
  function trovaCampo(id) {
    if (id instanceof Element) return id;
    // un campo di un'altra finestra (app desktop: il CRM aperto accanto). Lo costruisce l'app con o.campoRemoto:
    // ha getBoundingClientRect(), isConnected, scrollIntoView() e, al posto degli attributi, kobiEvidenzia(tipo) e kobiTogli()
    if (id && typeof id === 'object') return id.getBoundingClientRect ? id : (o.campoRemoto ? o.campoRemoto(id) : null);
    // prima data-kobi, poi name, poi id: il CRM usa name e id uguali ai percorsi delle regole ("righe[0].prezzo", "dataConsegna"…)
    const k = CSS.escape(String(id));
    const el = document.querySelector(`[data-kobi="${k}"]`) || document.querySelector(`[name="${k}"]`) || document.getElementById(String(id));
    if (!el) console.warn(`[kobi] nessun campo con data-kobi, name o id "${id}"`);
    return el;
  }
  function evidenzia() {
    if (!S.campo) return;
    const tipo = S.umore === 'allerta' ? 'allerta' : S.umore === 'avviso' ? 'avviso' : 'si';
    if (S.campo.kobiEvidenzia) S.campo.kobiEvidenzia(tipo);
    else S.campo.setAttribute('data-kobi-evidenzia', tipo);
  }
  function lasciaCampo() {
    if (S.campo) { if (S.campo.kobiTogli) S.campo.kobiTogli(); else S.campo.removeAttribute('data-kobi-evidenzia'); }
    S.campo = null;
    S.pointDir = 0;
  }

  // ---------------------------------------------------------------- volo: un arco dal punto attuale al bersaglio (che può muoversi)
  // arrivo = che cosa diventa una volta atterrato senza campo: 'casa' o 'finestra' (seduto sulla finestra attiva)
  function vola(meta, el, arrivo = 'casa') {
    if (volo) volo.risolvi(false); // un nuovo volo annulla quello in corso
    if (hud.aperto && hudModo === 'hud') { hudModo = null; hud.chiudi(); }
    lasciaCampo();
    S.modo = 'volo';
    return new Promise((risolvi) => {
      const m = meta() || metaCasa();
      const d = Math.hypot(m.px - sx(S.x), m.py - sy(S.y));
      volo = { x0: S.x, y0: S.y, t: 0, dur: clamp(0.45 + d / 800, 0.55, 1.6), meta, el, risolvi, arrivo };
    });
  }
  function atterra(m) {
    const v = volo;
    volo = null;
    S.x = wx(m.px); S.y = wy(m.py);
    squashV = -5;
    if (v.el) { S.modo = 'posato'; S.campo = v.el; S.pointDir = m.dir; evidenzia(); }
    else S.modo = v.arrivo;
    v.risolvi(true);
  }
  const aRiposo = () => S.modo === 'casa' || S.modo === 'finestra'; // non ha niente da fare
  function vaiA(id) {
    attivita();
    chiudiMenu();
    const el = trovaCampo(id);
    if (!el) return Promise.resolve(false);
    const r = el.getBoundingClientRect();
    if (r.bottom < 0 || r.top > view.h) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    return vola(() => metaCampo(el), el);
  }
  // torna a riposo: sulla finestra attiva se la segue e c'è posto, altrimenti a casa
  function torna() {
    attivita();
    const mf = o.seguiFinestra && metaFinestra();
    const arrivo = mf ? 'finestra' : 'casa';
    if (S.modo === arrivo && !volo) return Promise.resolve(true);
    return vola(mf ? metaFinestra : metaCasa, null, arrivo);
  }

  // ---------------------------------------------------------------- la finestra attiva del desktop (la manda l'app desktop)
  // info = { titolo, app, rect: { left, top, width, height } in pixel della finestra di Kobi, massimizzata, minimizzata } oppure null
  // Il titolo resta sul PC: serve solo a Kobi per sedersi sulla finestra e come contesto per l'IA, e non si salva.
  let finestra = null;
  const salutate = new Set(); // programmi già salutati in questa sessione (solo in memoria)
  const SUGGERIMENTI = [
    [/outlook|thunderbird|posta|mail/i, 'Se una mail chiede di cambiare IBAN o di pagare in fretta, trascinala su di me prima di rispondere.'],
    [/gestionale|elettroforniture|kobi crm/i, 'Sono qui: controllo i DDT prima che li confermi.'],
  ];
  function metaFinestra() {
    if (!finestra || finestra.massimizzata || finestra.minimizzata || !finestra.rect) return null;
    const r = finestra.rect;
    if (r.top < 2.3 * PPU || r.width < 4 * PPU) return null; // nessuno spazio sopra la finestra: meglio a casa
    const px = r.left + r.width - 190; // a destra, ma lontano dai pulsanti riduci / ingrandisci / chiudi
    if (px < PPU || px > view.w - PPU || r.top > view.h - 4) return null;
    return { px, py: r.top + 1, dir: 0 };
  }
  function finestraAttiva(info) {
    finestra = info && info.rect ? info : null;
    emetti('finestra', finestra ? { titolo: finestra.titolo, app: finestra.app } : null);
    if (!aRiposo() || schiusa || evo || press) return; // se sta facendo qualcosa, non lo interrompe
    if (o.seguiFinestra) torna();
    if (!finestra) return;
    const chi = `${finestra.app || ''} ${finestra.titolo || ''}`;
    const s = SUGGERIMENTI.find(([re]) => re.test(chi));
    if (s && !salutate.has(s[1]) && S.umore !== 'dorme' && !fumetto.visibile) {
      salutate.add(s[1]);
      setTimeout(() => { if (aRiposo() && !fumetto.visibile) dici(s[1]); }, 1300);
    }
  }

  // ---------------------------------------------------------------- parole
  // opz.pulsanti = [{ id, etichetta, primario }]: restituisce una Promise con l'id scelto (null se il fumetto si chiude prima)
  function dici(testo, opz = {}) {
    if (testo == null || testo === '') return Promise.resolve(null);
    attivita();
    return fumetto.mostra(testo, { resta: opz.resta ?? !aRiposo(), pulsanti: opz.pulsanti });
  }
  function zitto() { fumetto.nascondi(); }

  // l'intenzione dell'IA o delle regole: { stato: parla|allerta|avviso|felice (anche alert|happy…), indica: id data-kobi | null, testo }
  // (testo si può chiamare anche dici, come nella prova delle intenzioni)
  async function esegui(intenzione = {}) {
    const mio = ++giro;
    const testo = intenzione.testo ?? intenzione.dici;
    zitto();
    stato(normalizzaStato(intenzione.stato) || 'parla');
    const el = intenzione.indica ? trovaCampo(intenzione.indica) : null;
    const ok = el ? await vaiA(el) : await torna();
    if (mio !== giro) return false; // nel frattempo è arrivata un'intenzione più nuova
    // con i pulsanti esegui restituisce la scelta dell'utente (o null); senza, true se è arrivato dove doveva
    if (intenzione.pulsanti && intenzione.pulsanti.length) return dici(testo || '…', { pulsanti: intenzione.pulsanti });
    if (testo) dici(testo);
    return ok && (!intenzione.indica || !!el);
  }

  // ---------------------------------------------------------------- la schiusa: l'uovo cade accanto alla casa ed esce il pulcino
  // dall'uovo esce il pulcino; all'avvio dell'app desktop può uscire il personaggio già scelto (la fenice che rinasce)
  function schiudi(nome = 'pulcino') {
    if (schiusa) return schiusa.promessa;
    if (evo) fineEvoluzione();
    if (volo) { volo.risolvi(false); volo = null; }
    lasciaCampo();
    zitto();
    chiudiMenu();
    cambiaPersonaggio(PERSONAGGI[nome] ? nome : 'pulcino');
    const uovo = creaUovo(K, TX);
    uovo.group.rotation.x = 0.16;
    scene.add(uovo.group);
    S.modo = 'schiusa';
    S.umore = 'riposo';
    S.tUmore = 0;
    let risolvi;
    const promessa = new Promise((r) => { risolvi = r; });
    schiusa = { h: 0, uovo, risolvi, promessa };
    return promessa;
  }
  function fineSchiusa() {
    if (!schiusa) return;
    const s = schiusa;
    schiusa = null;
    s.uovo.dispose();
    holder.visible = true;
    scala.scale.setScalar(scalaBase);
    S.modo = 'casa';
    s.risolvi(true);
  }

  // ---------------------------------------------------------------- l'evoluzione: il pulcino si accuccia, sale in un bozzolo di fuoco, gira, lampo… fenice
  const EVO = { su: 0.5, cambio: 1.5, apre: 2.3, giu: 2.9, fine: 3.4 };
  function evolvi(verso = 'fenice') {
    if (!PERSONAGGI[verso] || (pg && pg.nome === verso) || evo || schiusa) return Promise.resolve(false);
    zitto();
    chiudiMenu();
    return torna().then(() => new Promise((risolvi) => {
      const boz = K.piuma(1.7, 3.1); // il bozzolo: una grande fiamma intorno al personaggio
      boz.paint(FUOCO.norm.map((h) => new THREE.Color(h)));
      boz.pivot.position.set(0, -0.35, 0.25);
      boz.pivot.scale.setScalar(0.001);
      holder.add(boz.pivot);
      evo = { h: 0, verso, boz, cambiato: false, risolvi };
      S.umore = 'riposo';
      S.tUmore = 0;
      squashV = -4; // si accuccia per darsi la spinta
    }));
  }
  function fineEvoluzione() {
    if (!evo) return;
    const e = evo;
    evo = null;
    const mat = e.boz.pivot.children[0].material;
    K.dimentica([mat]);
    mat.dispose();
    e.boz.pivot.removeFromParent();
    lampo.visible = false;
    if (!e.cambiato) cambiaPersonaggio(e.verso);
    stato('felice');
    e.risolvi(true);
  }
  const liscio = (a, b, x) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };

  // ---------------------------------------------------------------- mouse: riflessi senza IA (sguardo, carezza, trascinamento)
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  function hit(mx, my) {
    if (!pg) return false;
    const kx = sx(S.x), ky = sy(S.y);
    if (Math.abs(mx - kx) > 0.95 * PPU || my < ky - 2.3 * PPU || my > ky + 0.15 * PPU) return false;
    ndc.set((mx / view.w) * 2 - 1, -(my / view.h) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    return ray.intersectObject(pg.root, true).length > 0;
  }
  function setHover(on) {
    hover = on;
    canvas.style.pointerEvents = on || press ? 'auto' : 'none';
    canvas.style.cursor = press && S.modo === 'trascina' ? 'grabbing' : on ? 'grab' : '';
  }
  const onMove = (e) => {
    mouse.x = e.clientX; mouse.y = e.clientY; mouse.t = tempo; mouse.visto = true;
    attivita();
    if (press && S.modo !== 'trascina' && Math.hypot(e.clientX - press.x, e.clientY - press.y) > 6) {
      if (volo) { volo.risolvi(false); volo = null; }
      lasciaCampo();
      zitto();
      S.modo = 'trascina';
      grabVX = 0;
    }
    if (!press) setHover(hit(e.clientX, e.clientY));
    else setHover(true);
    aggiornaInterattivo(e.target && e.target.closest && e.target.closest('.kobi-hud-btn, .kobi-fumetto, .kobi-menu, .kobi-chat'));
  };
  // sul desktop la finestra di Kobi lascia passare i clic: l'app deve sapere quando il mouse è su qualcosa di cliccabile
  let interattivo = false;
  function aggiornaInterattivo(sopraUI) {
    const on = hover || !!press || !!sopraUI;
    if (on === interattivo) return;
    interattivo = on;
    o.onInterattivo?.(on);
  }
  const onDown = (e) => {
    if (e.button !== 0 || !hover || schiusa || evo) return;
    e.preventDefault();
    chiudiMenu();
    press = { x: e.clientX, y: e.clientY };
    canvas.setPointerCapture?.(e.pointerId);
  };
  const onUp = (e) => {
    if (!press) return;
    press = null;
    if (S.modo === 'trascina') {
      casa.destra = clamp(view.w - e.clientX, 0.8 * PPU, view.w - 0.8 * PPU); // la nuova casa è dove l'hai lasciato
      vola(metaCasa, null);
    } else if (hud.aperto && hudModo === 'hud') chiudiHud(); // clic su Kobi: apre e chiude l'HUD ad arco
    else if (!carta) { if (S.umore === 'dorme') stato('riposo'); apriHud(); }
    setHover(hit(e.clientX, e.clientY));
    aggiornaInterattivo(false);
  };
  const onMenu = (e) => {
    if (!o.menu || !hit(e.clientX, e.clientY)) return;
    e.preventDefault();
    chiudiHud();
    apriMenu(e.clientX, e.clientY);
  };
  const onKey = (e) => { attivita(); if (e.key === 'Escape') { chiudiMenu(); chiudiHud(); } };
  const onDocDown = (e) => {
    if (!menu.hidden && !menu.contains(e.target)) chiudiMenu();
    if (hud.aperto && !hud.contiene(e.target) && e.target !== canvas) chiudiHud();
    if (chat.aperta && !chat.contiene(e.target) && e.target !== canvas) { chat.chiudi(); if (S.umore === 'ascolta') stato('riposo'); }
  };
  // un file trascinato sopra la pagina: Kobi lo guarda quando si avvicina, lo prende se lo lasci su di lui
  const haFile = (e) => !!e.dataTransfer && Array.from(e.dataTransfer.types || []).includes('Files');
  const onDragOver = (e) => {
    if (!haFile(e) || schiusa || evo || carta) return;
    mouse.x = e.clientX; mouse.y = e.clientY; mouse.t = tempo; mouse.visto = true;
    const kx = sx(S.x), ky = sy(S.y);
    const sopra = Math.abs(e.clientX - kx) < 1.1 * PPU && e.clientY > ky - 2.6 * PPU && e.clientY < ky + 0.3 * PPU;
    const vicino = Math.hypot(e.clientX - kx, e.clientY - (ky - PPU)) < 4.5 * PPU;
    if (vicino && S.umore === 'dorme') stato('riposo');
    if (vicino) attivita();
    fileDrag = { t: tempo, sopra, vicino };
    if (sopra) { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; }
  };
  const onDrop = (e) => {
    const f = fileDrag;
    fileDrag = null;
    if (!f || !f.sopra || !haFile(e)) return;
    e.preventDefault();
    e.stopPropagation();
    const file = e.dataTransfer.files && e.dataTransfer.files[0];
    if (file) riceviFile(file);
  };
  window.addEventListener('pointermove', onMove, { passive: true });
  window.addEventListener('pointerup', onUp);
  window.addEventListener('keydown', onKey);
  window.addEventListener('dragover', onDragOver, true);
  window.addEventListener('drop', onDrop, true);
  document.addEventListener('pointerdown', onDocDown, true);
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('contextmenu', onMenu);

  // ---------------------------------------------------------------- un fotogramma
  function frame(dt) {
    tempo += dt;
    S.tUmore += dt;
    if (DURATA[S.umore] && S.tUmore > DURATA[S.umore]) stato('riposo', { daSolo: true });
    if (S.umore === 'parla' && !fumetto.scrive && S.tUmore > 3) stato('riposo', { daSolo: true });
    if (o.inattivo && S.umore === 'riposo' && aRiposo() && !fumetto.visibile && tempo - S.ultimo > o.inattivo) stato('dorme', { daSolo: true });

    // dove sta
    let swingT = 0;
    if (S.modo === 'volo' && volo) {
      const m = volo.meta();
      if (!m) { const v = volo; volo = null; v.risolvi(false); S.modo = 'casa'; torna(); } // il bersaglio è sparito: torna a riposo
      else {
        volo.t += dt;
        const k = Math.min(1, volo.t / volo.dur), e = k * k * (3 - 2 * k);
        const tx = wx(m.px), ty = wy(m.py), dx = tx - volo.x0;
        const arc = 0.5 + Math.hypot(dx, ty - volo.y0) * 0.22;
        S.x = lerp(volo.x0, tx, e);
        S.y = lerp(volo.y0, ty, e) + Math.sin(Math.PI * k) * arc;
        if (Math.abs(dx) > 0.05) S.dir = Math.sign(dx);
        swingT = -Math.sign(dx) * Math.min(Math.abs(dx) * 0.05, 0.25) * Math.sin(Math.PI * k);
        if (k >= 1) atterra(m);
      }
    } else if (S.modo === 'posato') {
      const m = S.campo && metaCampo(S.campo); // segue il campo se la pagina scorre
      if (!m) { lasciaCampo(); S.modo = 'casa'; torna(); }
      else { S.x = wx(m.px); S.y = wy(m.py); S.pointDir = m.dir; }
    } else if (S.modo === 'casa') {
      const m = metaCasa();
      S.x = wx(m.px); S.y = wy(m.py);
    } else if (S.modo === 'finestra') { // seduto sulla barra del titolo della finestra attiva: la segue se la sposti
      const m = metaFinestra();
      if (!m) { S.modo = 'casa'; torna(); }
      else { S.x = damp(S.x, wx(m.px), 14, dt); S.y = damp(S.y, wy(m.py), 14, dt); }
    } else if (S.modo === 'trascina') {
      const nx = wx(mouse.x);
      grabVX = lerp(grabVX, (nx - S.x) / Math.max(dt, 1e-3), 0.25);
      S.x = nx;
      S.y = wy(mouse.y + 1.35 * PPU);
      swingT = clamp(-grabVX * 0.05, -0.6, 0.6);
    } else if (S.modo === 'schiusa' && schiusa) {
      schiusa.h += dt;
      const m = metaCasa(), hx = wx(m.px), hy = wy(m.py);
      schiusa.uovo.group.position.set(hx + UOVO_DX, hy, 0);
      if (schiusa.uovo.update(schiusa.h, dt)) scintille.scoppio(schiusa.uovo.centro(tmpV), 40, { forza: 2.4, su: 2.2 });
      const c = pulcinoInSchiusa(schiusa.h);
      S.x = hx + c.x;
      S.y = hy + c.y;
      holder.visible = c.visibile;
      scala.scale.setScalar(scalaBase * c.s);
      if (schiusa.h > SCHIUSA.fine) { fineSchiusa(); stato('felice'); }
    }

    // l'evoluzione si sovrappone alla casa: sale, gira nel fuoco, lampo, cambia personaggio, scende
    let spin = 0, evoY = 0;
    if (evo) {
      evo.h += dt;
      const h = evo.h;
      evoY = liscio(EVO.su, EVO.cambio, h) * (1 - liscio(EVO.apre, EVO.giu, h)) * 0.8;
      spin = Math.PI * 4 * liscio(EVO.su - 0.05, EVO.apre, h);
      const b = liscio(0.35, 1.25, h) * (1 - liscio(EVO.cambio + 0.1, EVO.apre, h));
      evo.boz.pivot.scale.setScalar(Math.max(0.001, b * (1 + 0.06 * Math.sin(tempo * 23))));
      const centro = tmpV.set(S.x, S.y + 1.2 + evoY, 6);
      if (!evo.cambiato && h >= EVO.cambio) {
        evo.cambiato = true;
        cambiaPersonaggio(evo.verso);
        scintille.scoppio(centro, 70, { forza: 3.4, su: 2.6, spargi: 0.6 });
      }
      const fk = h >= EVO.cambio && h < EVO.cambio + 0.6 ? 1 - (h - EVO.cambio) / 0.6 : 0;
      lampo.visible = fk > 0;
      lampo.material.opacity = fk;
      lampo.scale.setScalar(1 + (1 - fk) * 5);
      lampo.position.copy(centro);
      if (h >= EVO.giu && !evo.atterrato) { evo.atterrato = true; squashV = -5; }
      if (h >= EVO.fine) fineEvoluzione();
    }

    // verso dove guarda il corpo
    const lato = S.modo === 'posato' && S.pointDir ? S.pointDir
      : S.modo === 'schiusa' ? 1
      : S.modo === 'casa' ? (sx(S.x) > view.w / 2 ? -1 : 1)
      : S.modo === 'finestra' && finestra ? (finestra.rect.left + finestra.rect.width / 2 < sx(S.x) ? -1 : 1) // guarda dentro la finestra
      : S.dir;
    facing = damp(facing, lato * (S.modo === 'volo' ? 1.0 : 0.45), 6, dt);

    // dove guardano gli occhi
    let lx = 0, ly = 0;
    if (S.modo === 'posato' && S.pointDir) { lx = S.pointDir * 0.9; ly = -0.15; }
    else if (schiusa) { lx = 0; ly = 0.2; }
    else if (gesto === 'guarda') { lx = Math.sin(gestoT * 3.2) * 0.9; ly = 0.15; } // si guarda intorno
    else if (evo) { lx = 0; ly = evo.h < EVO.cambio ? 0.9 : 0; } // guarda in su, verso il fuoco
    else if (S.umore === 'pensa') { lx = 0.4; ly = 0.7; }
    else if (S.umore === 'allerta' || S.umore === 'dorme') { lx = 0; ly = 0; } // ti guarda fisso, o dorme
    else if (mouse.visto && tempo - mouse.t < 6) {
      const hx = sx(S.x), hy = sy(S.y + 1.6);
      lx = clamp((mouse.x - hx) / 260, -1, 1);
      ly = clamp((hy - mouse.y) / 260, -1, 1);
    }
    look.x = damp(look.x, lx, 5, dt);
    look.y = damp(look.y, ly, 5, dt);

    // posa
    Object.assign(T, BASE, POSE[S.umore]);
    if (S.parlando) T.talk = 1;
    if (S.modo === 'volo') { T.fly = 1; T.jump = 0; T.lean = 0; }
    if (S.modo === 'trascina') { T.hang = 1; T.jump = 0; }
    if (S.modo === 'posato' && S.pointDir) { T.point = 1; T.jump *= 0.5; }
    if (schiusa) { // rannicchiato a occhi chiusi dentro l'uovo, poi felice e saltella
      const dentro = schiusa.h < SCHIUSA.pop + 0.45;
      Object.assign(T, BASE, dentro ? { open: 0, bob: 0.3 } : POSE.felice);
      if (schiusa.h < SCHIUSA.hop) T.jump = 0;
    }
    if (evo) { // prima gli occhi spalancati e la bocca aperta, poi la fenice felice
      Object.assign(T, BASE, evo.h < EVO.cambio ? { wide: 1, mouth: 0.4 } : POSE.felice);
      T.jump = 0;
    }
    if (fileDrag && tempo - fileDrag.t > 0.3) fileDrag = null; // il file se n'è andato
    if (fileDrag && !carta) { // curioso quando si avvicina, «dammelo!» quando è sopra di lui
      if (fileDrag.sopra) Object.assign(T, { wide: 1, mouth: 0.55, jump: 0.35, lean: 0.6, happy: 0 });
      else if (fileDrag.vicino) Object.assign(T, { wide: 0.7, lean: 1 });
    }
    if (carta && !carta.via) T.jump = 0; // tiene fermo il file sopra la testa
    if (rogo) Object.assign(T, { mouth: 0.75, wide: 0.9, happy: 0, jump: 0 }); // soffia fuoco
    // piccoli gesti quando non ha niente da fare, ogni 7-14 secondi
    const libero = S.umore === 'riposo' && aRiposo() && !volo && !press && !carta && !hud.aperto && !chat.aperta
      && !fumetto.visibile && !evo && !schiusa && !fileDrag;
    if (!libero) { if (gesto) { gesto = null; gestoIn = 7 + Math.random() * 7; } }
    else if (!gesto && (gestoIn -= dt) <= 0) { gesto = GESTI[Math.floor(Math.random() * GESTI.length)]; gestoT = 0; }
    if (gesto) {
      gestoT += dt;
      if (gesto === 'saltello') T.jump = gestoT < 0.75 ? 0.6 : 0;
      if (gesto === 'ali') T.ali = gestoT < 1.1 ? 1 : 0;
      if (gesto === 'fiamma') T.fiamma = gestoT < 1.2 ? 1 : 0;
      if (gestoT > 1.9) { gesto = null; gestoIn = 7 + Math.random() * 7; }
    }
    const k = S.umore === 'dorme' ? 2.5 : 6;
    for (const key in BASE) P[key] = damp(P[key], T[key], key === 'fly' || key === 'hang' || key === 'point' ? 9 : k, dt);

    blinkIn -= dt;
    if (blinkIn <= 0) { blinkIn = rand(2.2, 5); blinkOn = 0.12; }
    let blink = 1;
    if (blinkOn > 0) { blinkOn -= dt; blink = 0.05; }
    squashV += (1 - squash) * 160 * dt - squashV * 11 * dt; // molla dell'atterraggio
    squash = clamp(squash + squashV * dt, 0.7, 1.2);
    const syl = P.talk * (0.2 + 0.8 * Math.abs(Math.sin(tempo * 8.5)) * (0.55 + 0.45 * Math.sin(tempo * 2.3)));
    const jp = Math.abs(Math.sin(tempo * 5.2));
    ctx.t = tempo; ctx.dt = dt; ctx.blink = blink;
    ctx.mouth = Math.max(P.mouth, syl);
    ctx.jumpY = jp * 0.32 * P.jump;
    ctx.squash = (1 - (1 - Math.min(1, jp * 4)) * 0.16 * P.jump) * squash;
    ctx.facing = facing + spin;
    ctx.pointDir = S.pointDir;

    swing = damp(swing, swingT, 6, dt);
    holder.position.set(S.x, S.y + evoY, 0);
    holder.rotation.z = swing;
    pg.update(ctx);
    scintille.update(dt);

    const inAria = S.modo === 'trascina' ? 1 : Math.max(P.fly, Math.min(1, evoY * 1.2));
    const f = (1 - Math.min(ctx.jumpY, 0.5) * 0.8) * (1 - inAria);
    ombra.visible = f > 0.02 && holder.visible;
    ombra.position.set(S.x, S.y - 0.02, -3);
    ombra.scale.set(1.5 * f, 0.34 * f, 1);

    const top = pg.top();
    // il file consegnato: sopra la testa finché non scegli; poi brucia dal basso verso l'alto
    if (carta && !carta.via) {
      const w = carta.el.offsetWidth, h = carta.el.offsetHeight;
      const x = clamp(sx(top.x) - w / 2, 8, view.w - w - 8), y = Math.max(8, sy(top.y) - h - 6);
      carta.el.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px) rotate(${(Math.sin(tempo * 2.2) * 2).toFixed(2)}deg)`;
      carta.rect = { left: x, top: y, width: w, height: h };
    }
    if (rogo) {
      rogo.t += dt;
      const r = rogo.c.rect, p = liscio(0.25, 1.6, rogo.t);
      rogo.c.el.style.clipPath = `inset(-30px -30px ${(p * 100).toFixed(1)}% -30px)`;
      rogo.c.el.style.filter = `sepia(${Math.min(1, rogo.t * 1.5).toFixed(2)}) saturate(${(1 + 2 * p).toFixed(2)}) brightness(${(1 - 0.45 * p).toFixed(2)})`;
      rogo.c.el.style.setProperty('--brucia', `${(p * 100).toFixed(1)}%`); // bordo bruciacchiato (::after in hud.js)
      const bordo = r.top + r.height * (1 - p);
      const s = liscio(0, 0.3, rogo.t) * (1 - liscio(1.55, 1.95, rogo.t));
      for (const f of rogo.fuochi) {
        f.pivot.position.set(wx(r.left + r.width * f.u), wy(bordo) - 0.18, 4);
        const k = Math.max(0.001, s * (1 + 0.16 * Math.sin(tempo * 13 + f.fase)));
        f.pivot.scale.set(k, k * (0.85 + 0.3 * Math.abs(Math.sin(tempo * 7 + f.fase))), k);
        f.pivot.rotation.z = Math.sin(tempo * 5 + f.fase) * 0.12;
      }
      rogo.prossima -= dt;
      if (rogo.prossima <= 0 && rogo.t < 1.7) {
        rogo.prossima = 0.06;
        scintille.scoppio(tmpV.set(wx(r.left + Math.random() * r.width), wy(bordo), 0), 3, { forza: 1.2, su: 1.8, durata: [0.4, 1] });
      }
      if (rogo.t > 2.0) fineRogo();
    }
    fx.update(tempo, P, top, sx(S.x) > view.w - 1.6 * PPU ? -1 : 1);
    // il fumetto evita il campo indicato, Kobi, l'HUD e la scheda del file
    const kx = sx(S.x), ky = sy(S.y);
    corpo.left = kx - PPU; corpo.right = kx + PPU; corpo.top = ky - 2.5 * PPU; corpo.bottom = ky;
    ostacoli.length = 0;
    ostacoli.push(corpo);
    if (S.campo) { const r = S.campo.getBoundingClientRect(); ostacoli.push({ left: r.left - 8, top: r.top - 8, right: r.right + 8, bottom: r.bottom + 8 }); }
    if (carta && carta.rect) ostacoli.push({ left: carta.rect.left, top: carta.rect.top, right: carta.rect.left + carta.rect.width, bottom: carta.rect.top + carta.rect.height });
    if (hud.aperto && hud.rect) ostacoli.push(hud.rect);
    fumetto.update(dt, sx(top.x), sy(top.y), view.w, view.h, S.umore, fx.alto(P) * PPU, ostacoli, corpo);
    S.parlando = fumetto.scrive;
    // la zona di Kobi sullo schermo: all'app desktop serve per non far passare sotto clic e file trascinati
    if (o.onZona) {
      zonaT -= dt;
      if (zonaT <= 0) {
        zonaT = 0.1;
        const z = holder.visible ? `${Math.round(corpo.left)},${Math.round(corpo.top)},${Math.round(2 * PPU)},${Math.round(2.5 * PPU)}` : '';
        if (z !== zonaK) { zonaK = z; o.onZona(z ? { x: Math.round(corpo.left), y: Math.round(corpo.top), w: Math.round(2 * PPU), h: Math.round(2.5 * PPU) } : null); }
      }
    }
  }

  // ---------------------------------------------------------------- avvio e ciclo
  cambiaPersonaggio(PERSONAGGI[o.personaggio] ? o.personaggio : PERSONAGGI[leggiScelta()] ? leggiScelta() : Object.keys(PERSONAGGI)[0]);
  const m0 = metaCasa();
  S.x = wx(m0.px); S.y = wy(m0.py);
  if (o.schiusa) schiudi();

  const timer = new THREE.Timer();
  timer.connect(document);
  let acc = 0;
  renderer.setAnimationLoop(() => {
    timer.update();
    acc += Math.max(0, Math.min(timer.getDelta(), 0.1));
    // a riposo bastano 30 fotogrammi al secondo: meno lavoro per la GPU integrata
    const calmo = (S.umore === 'riposo' || S.umore === 'dorme') && aRiposo() && !press && !evo && !fumetto.visibile
      && !scintille.attive && !hud.aperto && !carta && !rogo && !fileDrag;
    if (calmo && acc < 1 / 30) return;
    const dt = Math.min(acc, 0.05);
    acc = 0;
    frame(dt);
    renderer.render(scene, camera);
  });

  function distruggi() {
    renderer.setAnimationLoop(null);
    timer.dispose?.();
    ro.disconnect();
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('keydown', onKey);
    window.removeEventListener('dragover', onDragOver, true);
    window.removeEventListener('drop', onDrop, true);
    document.removeEventListener('pointerdown', onDocDown, true);
    hud.distruggi();
    chat.distruggi();
    if (carta) carta.el.remove();
    if (rogo) rogo.c.el.remove();
    if (volo) { volo.risolvi(false); volo = null; }
    if (schiusa) { schiusa.risolvi(false); schiusa = null; }
    if (evo) { evo.risolvi(false); evo = null; }
    lasciaCampo();
    fumetto.distruggi();
    menu.remove();
    if (pg) pg.dispose();
    scene.traverse((ob) => {
      if (ob.isMesh) { ob.geometry.dispose(); ob.material.dispose(); }
      if (ob.isSprite) ob.material.dispose();
    });
    K.dispose();
    for (const t of Object.values(TX)) t.dispose();
    renderer.dispose();
    canvas.remove();
    if (o.globale && window.kobi === api) delete window.kobi;
  }

  const api = {
    esegui, stato, vaiA, torna, dici, zitto, cambiaPersonaggio, schiudi, evolvi, distruggi,
    apriHud, chiudiHud, finestraAttiva,
    ritesto: (testo) => { attivita(); return fumetto.ritesto(testo); }, // nuovo testo nel fumetto aperto, pulsanti compresi
    seguiFinestra(on) { o.seguiFinestra = !!on; torna(); return true; }, // si siede o no sulla finestra attiva
    // la finestra su cui sta lavorando l'utente (solo sul desktop): contesto per l'IA, non si salva
    contesto: () => (finestra ? { titolo: finestra.titolo, app: finestra.app } : null),
    consegna: riceviFile, // come se l'utente lasciasse un file su Kobi
    scegli: (id) => { if (hud.aperto) scegli(id); }, // sceglie una voce dell'HUD aperto (anche da comando vocale)
    get umore() { return S.umore; },
    get modo() { return S.modo; },
    get personaggio() { return pg?.nome; },
    personaggi: Object.keys(PERSONAGGI),
    // dove sta la testa sullo schermo (pixel): per chi vuole disegnare un fumetto suo
    ancora() { const t = pg.top(); return { x: sx(t.x), y: sy(t.y) }; },
    // per i test: avanza la simulazione senza aspettare il tempo reale
    _passo(sec, n = 30) { for (let i = 0; i < n; i++) frame(sec / n); renderer.render(scene, camera); },
    _info: () => ({ calls: renderer.info.render.calls, triangoli: renderer.info.render.triangles }),
    _scene: scene,
  };
  if (o.globale) window.kobi = api;
  return api;
}
