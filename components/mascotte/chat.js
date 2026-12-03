// Kobi · la chat scritta: una casella sopra la testa della mascotte, si apre dall'HUD («Scrivi a Kobi»).
// Il testo va a onInvia(testo): che cosa farne (l'IA locale, il RAG) lo decide chi monta Kobi.

export const STILE_CHAT = `
.kobi-chat{position:fixed;left:0;top:0;width:min(340px,calc(100vw - 16px));box-sizing:border-box;display:flex;gap:6px;padding:8px;
  background:#fffdf8;border:2px solid #24161c;border-radius:14px;box-shadow:0 6px 20px rgba(36,22,28,.18)}
.kobi-chat[hidden]{display:none}
.kobi-chat input{flex:1;min-width:0;font:500 15px/1.3 system-ui,"Segoe UI",sans-serif;color:#24161c;border:0;outline:none;background:transparent;padding:6px 4px}
.kobi-chat button{font:600 13px/1 system-ui,"Segoe UI",sans-serif;color:#fff;background:#24161c;border:0;border-radius:8px;padding:0 12px;cursor:pointer}
.kobi-chat button:hover,.kobi-chat button:focus-visible{background:#e2560f;outline:none}
`;

export function creaChat({ zIndex, onInvia }) {
  const el = document.createElement('form');
  el.className = 'kobi-chat';
  el.hidden = true;
  el.style.zIndex = String(zIndex);
  el.setAttribute('aria-label', 'Scrivi a Kobi');
  const input = document.createElement('input');
  input.type = 'text';
  input.placeholder = 'Chiedimi qualcosa sul lavoro…';
  input.maxLength = 300;
  input.setAttribute('aria-label', 'La tua domanda');
  const invia = document.createElement('button');
  invia.type = 'submit';
  invia.textContent = 'Chiedi';
  el.append(input, invia);
  document.body.append(el);
  let aperta = false;
  const chiudi = () => { aperta = false; el.hidden = true; input.value = ''; };
  el.addEventListener('submit', (e) => {
    e.preventDefault();
    const t = input.value.trim();
    chiudi();
    if (t) onInvia(t);
  });
  input.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); chiudi(); } });
  return {
    el,
    get aperta() { return aperta; },
    // x, y = la testa di Kobi in pixel: la casella sta sopra, dentro lo schermo
    apri(x, y, vw) {
      aperta = true;
      el.hidden = false;
      const w = el.offsetWidth, h = el.offsetHeight;
      el.style.transform = `translate(${Math.round(Math.min(Math.max(8, x - w / 2), vw - w - 8))}px, ${Math.round(Math.max(8, y - h - 18))}px)`;
      setTimeout(() => input.focus(), 30);
    },
    chiudi,
    contiene: (n) => el.contains(n),
    distruggi() { el.remove(); },
  };
}
