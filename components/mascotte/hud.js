// Kobi · l'HUD ad arco e la scheda del file consegnato.
// L'HUD: pulsanti tondi che escono a ventaglio da Kobi verso il centro dello schermo.
// Che cosa fanno ritaglio, chat e voce lo decide il gestionale: il motore manda solo l'evento (onAzione / kobi:azione).
// Le etichette entrano come textContent; le icone sono SVG fissi scritti qui.

const svg = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const ICONE = {
  ritaglio: svg('<path d="M6 2v14a2 2 0 0 0 2 2h14"/><path d="M18 22V8a2 2 0 0 0-2-2H2"/>'),
  chat: svg('<path d="M21 15a2 2 0 0 1-2 2H8l-5 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/><path d="M8 9h8M8 13h5"/>'),
  voce: svg('<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M19 10v1a7 7 0 0 1-14 0v-1"/><path d="M12 18v4"/>'),
  personaggio: svg('<path d="M12 3c3.6 0 6.5 5.2 6.5 10.2A6.5 6.5 0 0 1 5.5 13.2C5.5 8.2 8.4 3 12 3z"/><path d="M8.5 12.5l2-1.5 1.5 2 1.5-2 2 1.5"/>'),
  analizza: svg('<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>'),
  fuoco: svg('<path d="M12 22c4.2 0 7-2.9 7-6.8 0-4.6-4-6.6-4.6-11.2-2.7 1.9-4.5 4.6-4.4 7.6-1.2-.8-2-2-2.3-3.6C5.9 9.8 5 12.4 5 15.2 5 19.1 7.8 22 12 22z"/>'),
  documento: svg('<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h6"/>'),
};

export const VOCI_HUD = [
  { id: 'ritaglio', etichetta: 'Ritaglia lo schermo', icona: 'ritaglio' },
  { id: 'chat', etichetta: 'Scrivi a Kobi', icona: 'chat' },
  { id: 'voce', etichetta: 'Parla con Kobi', icona: 'voce' },
  { id: 'personaggio', etichetta: 'Cambia personaggio', icona: 'personaggio' },
];
export const VOCI_FILE = [
  { id: 'analizza', etichetta: 'Analizzalo', icona: 'analizza' },
  { id: 'elimina', etichetta: 'Brucialo', icona: 'fuoco', pericolo: true },
];

export const STILE_HUD = `
.kobi-hud{position:fixed;inset:0;pointer-events:none}
.kobi-hud[hidden]{display:none}
.kobi-hud-btn{position:absolute;width:50px;height:50px;margin:-25px 0 0 -25px;padding:0;border-radius:50%;border:2px solid #24161c;
  background:#fffdf8;color:#24161c;display:grid;place-items:center;cursor:pointer;pointer-events:auto;
  box-shadow:0 6px 16px rgba(36,22,28,.2);transform:translate(0,0) scale(.2);opacity:0;
  transition:transform .32s cubic-bezier(.3,1.6,.5,1),opacity .18s,background .15s}
.kobi-hud.aperto .kobi-hud-btn{transform:translate(var(--dx),var(--dy)) scale(1);opacity:1}
.kobi-hud:not(.aperto) .kobi-hud-btn{pointer-events:none;transition-delay:0s !important}
.kobi-hud-btn:hover,.kobi-hud-btn:focus-visible{background:#ffe9d6;border-color:#e2560f;outline:none}
.kobi-hud-btn[data-pericolo]{border-color:#c41616;color:#c41616}
.kobi-hud-btn[data-pericolo]:hover,.kobi-hud-btn[data-pericolo]:focus-visible{background:#ffe1dc}
.kobi-hud-btn svg,.kobi-file svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.kobi-hud-btn span{position:absolute;top:50%;right:calc(100% + 8px);transform:translateY(-50%);white-space:nowrap;background:#24161c;color:#fff;
  font:500 12px/1 system-ui,"Segoe UI",sans-serif;padding:6px 8px;border-radius:6px;opacity:0;pointer-events:none;transition:opacity .15s}
.kobi-hud-btn[data-lato=destra] span{right:auto;left:calc(100% + 8px)}
.kobi-hud-btn:hover span,.kobi-hud-btn:focus-visible span,.kobi-hud[data-modo=file] .kobi-hud-btn span{opacity:1}
.kobi-file{position:fixed;left:0;top:0;width:210px;box-sizing:border-box;padding:10px 12px;display:flex;gap:10px;align-items:center;background:#fff;
  border:2px solid #24161c;border-radius:10px;box-shadow:0 8px 22px rgba(36,22,28,.22);font:500 13px/1.3 system-ui,"Segoe UI",sans-serif;color:#24161c}
.kobi-file svg{flex:none;width:28px;height:28px;color:#e2560f}
.kobi-file b{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:146px}
.kobi-file small{color:#6b5a60}
.kobi-file{--brucia:0%}
.kobi-file::after{content:"";position:absolute;inset:0;border-radius:8px;pointer-events:none;
  background:linear-gradient(to top,rgba(40,14,4,.95) var(--brucia),rgba(255,110,20,.75) calc(var(--brucia) + 3%),rgba(120,50,10,.25) calc(var(--brucia) + 12%),transparent calc(var(--brucia) + 22%));
  opacity:0;transition:opacity .2s}
.kobi-file[style*="--brucia"]::after{opacity:1}
.kobi-file.mangia{transition:transform .45s cubic-bezier(.5,0,.8,.4),opacity .45s ease-in}
@media (prefers-reduced-motion:reduce){.kobi-hud-btn{transition:opacity .15s}}
`;

// dove mettere n pulsanti sull'arco senza che escano dallo schermo né si sovrappongano.
// Nell'angolo lo spazio libero è un quarto di cerchio: prima si ruota il ventaglio verso lo spazio libero,
// poi si stringono i pulsanti (mai sotto DISTANZA px tra i centri), poi si allarga l'arco. Il limite ai bordi solo alla fine.
const MARGINE = 34, DISTANZA = 62;
export function disponi(n, { cx, cy, raggio, verso, passo, vw, vh }) {
  const posizioni = (r, v, p) => Array.from({ length: n }, (_, i) => {
    const a = v - (p * (n - 1)) / 2 + p * i;
    return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
  });
  const dentro = ([x, y]) => x >= MARGINE && x <= vw - MARGINE && y >= MARGINE && y <= vh - MARGINE;
  for (let r = raggio; r <= raggio * 2; r += 10) {
    const pMin = 2 * Math.asin(Math.min(1, DISTANZA / (2 * r))); // l'angolo che tiene i centri a DISTANZA px
    for (let p = Math.max(passo, pMin); p >= pMin - 1e-9; p -= 0.03) {
      for (let k = 0; k <= 40; k++) { // 0, +0.1, -0.1, +0.2, -0.2 … rad attorno al verso di partenza
        const pos = posizioni(r, verso + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.1, p);
        if (pos.every(dentro)) return pos;
      }
      if (n < 2) break;
    }
  }
  const lim = (v, max) => Math.min(Math.max(v, MARGINE), max - MARGINE); // schermo minuscolo: almeno dentro
  return posizioni(raggio, verso, passo).map(([x, y]) => [lim(x, vw), lim(y, vh)]);
}

export function creaHud({ zIndex, onScegli }) {
  const el = document.createElement('div');
  el.className = 'kobi-hud';
  el.hidden = true;
  el.setAttribute('role', 'menu');
  el.setAttribute('aria-label', 'Kobi');
  el.style.zIndex = String(zIndex);
  document.body.append(el);
  let aperto = false, timer = 0, rect = null;
  return {
    el,
    get aperto() { return aperto; },
    get rect() { return rect; }, // il rettangolo occupato dai pulsanti (per non metterci sopra il fumetto)
    contiene: (n) => el.contains(n),
    // cx, cy = centro dell'arco (pixel); verso = direzione di mezzo (radianti, y verso il basso); passo = distanza tra i pulsanti
    apri(voci, { cx, cy, raggio, verso, passo = 0.62, vw, vh, modo = 'hud' }) {
      clearTimeout(timer);
      el.replaceChildren();
      el.dataset.modo = modo;
      rect = { left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity };
      const pos = disponi(voci.length, { cx, cy, raggio, verso, passo, vw, vh });
      voci.forEach((v, i) => {
        const [x, y] = pos[i];
        rect.left = Math.min(rect.left, x - 30); rect.right = Math.max(rect.right, x + 30);
        rect.top = Math.min(rect.top, y - 30); rect.bottom = Math.max(rect.bottom, y + 30);
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'kobi-hud-btn';
        b.setAttribute('role', 'menuitem');
        b.setAttribute('aria-label', v.etichetta);
        if (v.pericolo) b.dataset.pericolo = '';
        b.dataset.lato = x >= cx ? 'destra' : 'sinistra'; // l'etichetta va verso l'esterno dell'arco
        b.innerHTML = ICONE[v.icona] || ICONE.documento;
        const s = document.createElement('span');
        s.textContent = v.etichetta;
        b.append(s);
        b.style.left = `${cx}px`;
        b.style.top = `${cy}px`;
        b.style.setProperty('--dx', `${x - cx}px`);
        b.style.setProperty('--dy', `${y - cy}px`);
        b.style.transitionDelay = `${i * 45}ms`;
        b.addEventListener('click', (e) => { e.stopPropagation(); if (aperto) onScegli(v.id); });
        el.append(b);
      });
      el.hidden = false;
      void el.offsetWidth; // fa partire la transizione dal centro
      el.classList.add('aperto');
      aperto = true;
    },
    chiudi() {
      if (!aperto) return;
      aperto = false;
      el.classList.remove('aperto');
      timer = setTimeout(() => { el.hidden = true; }, 240);
    },
    distruggi() { clearTimeout(timer); el.remove(); },
  };
}

// la scheda del file che Kobi tiene sopra la testa
export function creaCarta(file, zIndex) {
  const el = document.createElement('div');
  el.className = 'kobi-file';
  el.style.zIndex = String(zIndex);
  el.innerHTML = ICONE.documento;
  const t = document.createElement('div');
  const b = document.createElement('b');
  b.textContent = file.name || 'file';
  const s = document.createElement('small');
  const kb = (file.size || 0) / 1024;
  s.textContent = kb > 1024 ? `${(kb / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(kb))} KB`;
  t.append(b, s);
  el.append(t);
  document.body.append(el);
  return el;
}
