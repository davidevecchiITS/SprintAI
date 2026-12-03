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
  el.append(sr, p);
  document.body.append(el);
  el.addEventListener('click', () => onClick && onClick());

  let pieno = '', mostrati = 0, scade = 0, visibile = false, resta = false;

  return {
    el,
    get visibile() { return visibile; },
    get scrive() { return visibile && mostrati < pieno.length; },
    mostra(testo, opz = {}) {
      pieno = String(testo);
      mostrati = 0;
      resta = !!opz.resta;
      scade = 4 + pieno.length * 0.06; // tempo per leggerlo, dopo che è stato scritto
      p.textContent = '';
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
    // a ogni fotogramma: avanza la scrittura e segue la testa (ax, ay in pixel); alto = spazio da lasciare sopra la testa
    update(dt, ax, ay, vw, vh, umore, alto) {
      if (!visibile) return;
      if (mostrati < pieno.length) {
        mostrati = Math.min(pieno.length, mostrati + dt * CARATTERI_AL_SECONDO);
        p.textContent = pieno.slice(0, Math.floor(mostrati));
      } else if (!resta) {
        scade -= dt;
        if (scade <= 0) { this.nascondi(); return; }
      }
      el.dataset.umore = umore;
      const bw = el.offsetWidth, bh = el.offsetHeight;
      const left = Math.min(Math.max(8, ax - bw / 2), vw - bw - 8);
      const top = Math.min(Math.max(8, ay - alto - bh - 12), vh - bh - 8);
      el.style.transform = `translate(${Math.round(left)}px, ${Math.round(top)}px)`;
      el.style.setProperty('--coda', `${Math.round(Math.min(Math.max(18, ax - left), bw - 18))}px`);
    },
    distruggi() { el.remove(); },
  };
}
