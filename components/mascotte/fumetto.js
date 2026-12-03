// Kobi · il fumetto: un elemento DOM sopra la testa della mascotte, con il testo che si scrive da sé.
// Il testo entra sempre come textContent (mai HTML): quello che scrive l'IA non può iniettare codice nella pagina.
// Lo stile sta nelle classi .kobi-fumetto (vedi STILE in engine.js): il gestionale può ridefinirle.

const CARATTERI_AL_SECONDO = 45;

export function creaFumetto({ onClick } = {}) {
  const el = document.createElement('div');
  el.className = 'kobi-fumetto';
  el.hidden = true;
  const sr = document.createElement('span'); // per gli screen reader: la frase intera, subito
  sr.className = 'kobi-sr';
  sr.setAttribute('role', 'status');
  sr.setAttribute('aria-live', 'polite');
  const p = document.createElement('p'); // quello che si vede, una lettera alla volta
  p.setAttribute('aria-hidden', 'true');
  const vis = document.createElement('span'), inv = document.createElement('span');
  inv.style.visibility = 'hidden';
  p.append(vis, inv);
  el.append(sr, p);
  document.body.append(el);
  el.addEventListener('click', () => onClick && onClick());

  let pieno = '', mostrati = 0, scade = 0, visibile = false, resta = false, scelta = 0;

  return {
    el,
    get visibile() { return visibile; },
    get scrive() { return visibile && mostrati < pieno.length; },
    mostra(testo, opz = {}) {
      pieno = String(testo);
      mostrati = 0;
      scelta = 0;
      resta = !!opz.resta;
      scade = 4 + pieno.length * 0.06; // tempo per leggerlo, dopo che è stato scritto
      vis.textContent = '';
      inv.textContent = pieno; // il resto c'è già ma invisibile: il fumetto ha subito la sua misura e non si sposta mentre scrive
      sr.textContent = pieno;
      el.hidden = false;
      visibile = true;
    },
    nascondi() {
      visibile = false;
      el.hidden = true;
      pieno = '';
      sr.textContent = '';
    },
    // a ogni fotogramma: avanza la scrittura e segue la testa (ax, ay in pixel); alto = spazio da lasciare sopra la testa.
    // ostacoli = rettangoli da non coprire (il campo indicato, Kobi, l'HUD, la scheda del file); corpo = il rettangolo di Kobi
    update(dt, ax, ay, vw, vh, umore, alto, ostacoli = [], corpo = null) {
      if (!visibile) return;
      if (mostrati < pieno.length) {
        mostrati = Math.min(pieno.length, mostrati + dt * CARATTERI_AL_SECONDO);
        const n = Math.floor(mostrati);
        vis.textContent = pieno.slice(0, n);
        inv.textContent = pieno.slice(n);
      } else if (!resta) {
        scade -= dt;
        if (scade <= 0) { this.nascondi(); return; }
      }
      el.dataset.umore = umore;
      const bw = el.offsetWidth, bh = el.offsetHeight, g = 12;
      const sopra = ay - alto - bh - g;
      const cand = [['sopra', ax - bw / 2, sopra], ['sopra', ax - bw + 40, sopra], ['sopra', ax - 40, sopra]];
      if (corpo) {
        const my = (corpo.top + corpo.bottom) / 2 - bh / 2 - 16;
        cand.push(['lato', corpo.left - bw - g, my], ['lato', corpo.right + g, my]);
      }
      // sceglie la posizione che copre meno gli ostacoli; a parità preferisce sopra la testa e quella di prima
      let best = null;
      cand.forEach(([tipo, x0, y0], i) => {
        const x = Math.min(Math.max(8, x0), vw - bw - 8), y = Math.min(Math.max(8, y0), vh - bh - 8);
        let costo = i * 40 - (i === scelta ? 500 : 0);
        for (const r of ostacoli) {
          costo += Math.max(0, Math.min(x + bw, r.right) - Math.max(x, r.left)) * Math.max(0, Math.min(y + bh, r.bottom) - Math.max(y, r.top));
        }
        if (!best || costo < best.costo) best = { i, tipo, x, y, costo };
      });
      scelta = best.i;
      el.style.transform = `translate(${Math.round(best.x)}px, ${Math.round(best.y)}px)`;
      el.dataset.coda = best.tipo === 'sopra' && best.y + bh <= ay - alto ? 'giu' : 'no'; // la punta solo se è davvero sopra la testa
      el.style.setProperty('--coda', `${Math.round(Math.min(Math.max(18, ax - best.x), bw - 18))}px`);
    },
    distruggi() { el.remove(); },
  };
}
