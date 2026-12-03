'use client';
// Kobi in React / Next.js. Va messo una volta sola, nel layout:
//
//   import Mascotte from '@/components/mascotte/Mascotte';
//   const kobi = useRef(null);
//   <Mascotte ref={kobi} onAzione={({ id }) => ...} onFile={({ azione, file }) => ...} />
//   kobi.current?.esegui({ stato: 'allerta', indica: 'righe[0].prezzo', testo: '...' });
//
// Non disegna niente nel DOM di React: il motore crea da sé il canvas trasparente sopra la pagina,
// il fumetto e l'HUD. Fuori da React c'è anche window.kobi (stessi metodi).
import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';

const METODI = ['esegui', 'stato', 'vaiA', 'torna', 'dici', 'ritesto', 'zitto', 'cambiaPersonaggio', 'schiudi', 'evolvi'];

const Mascotte = forwardRef(function Mascotte({ altezza = 110, personaggio, schiusa = false, onAzione, onFile }, ref) {
  const kobi = useRef(null);
  const cb = useRef({ onAzione, onFile });
  cb.current = { onAzione, onFile }; // sempre le funzioni più recenti, senza ricreare il motore

  useEffect(() => {
    let vivo = true, k = null;
    // il motore (e three.js) si carica solo nel browser: niente rendering lato server
    import('./engine.js').then(({ createKobi }) => {
      if (!vivo) return; // StrictMode monta due volte: il primo montaggio è già stato smontato
      k = createKobi({
        altezza,
        personaggio,
        schiusa,
        onAzione: (d) => cb.current.onAzione?.(d),
        onFile: (d) => cb.current.onFile?.(d),
      });
      kobi.current = k;
    });
    return () => { vivo = false; if (k) k.distruggi(); kobi.current = null; };
    // altezza, personaggio e schiusa contano solo alla creazione
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useImperativeHandle(ref, () => Object.fromEntries(METODI.map((m) => [m, (...a) => kobi.current?.[m](...a)])), []);
  return null;
});

export default Mascotte;
