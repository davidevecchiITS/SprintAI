'use client';
// Il Guardiano di Kobi nel gestionale: intercetta «Conferma» del DDT (#ddt-form) e del cambio IBAN (#iban-form),
// fa decidere le regole R01–R10 (elettroforniture-lametine/scripts/regole.mjs) e manda Kobi sul campo sbagliato.
// Le regole decidono, Kobi spiega: il testo è il messaggio della regola (l'IA potrà riformularlo con /api/spiega).
// Si attiva solo se c'è window.kobi: l'app desktop di Kobi o <Mascotte /> nella pagina. Senza, il gestionale resta com'è.
// I dati (listino, clienti, calendario…) arrivano dal layout, che è un componente server: <KobiGuardiano dati={datiGuardiano} />
import { useEffect } from 'react';
import { controlla } from '@/elettroforniture-lametine/scripts/regole.mjs';

const numero = (v) => {
  const n = parseFloat(String(v ?? '').replace(/\s/g, '').replace(',', '.'));
  return Number.isFinite(n) ? n : 0;
};

// il DDT letto dai name del form: "righe[0].prezzo", "dataConsegna", "clienteId"…
function leggiDDT(form) {
  const fd = new FormData(form), righe = [];
  for (const [k, v] of fd) {
    const m = k.match(/^righe\[(\d+)\]\.(\w+)$/);
    if (m) (righe[Number(m[1])] ??= {})[m[2]] = v;
  }
  return {
    tipo: 'DDT', clienteId: fd.get('clienteId'), dataConsegna: fd.get('dataConsegna'),
    operatoreRuolo: fd.get('operatoreRuolo'), causale: fd.get('causale'),
    righe: righe.filter((r) => r && r.codice).map((r) => ({
      codice: r.codice, qta: numero(r.qta), um: r.um, prezzo: numero(r.prezzo), scontoExtraPct: numero(r.scontoExtraPct),
    })),
  };
}
function leggiIban(form) {
  const fd = new FormData(form);
  return {
    tipo: 'MODIFICA_IBAN', fornitoreId: fd.get('fornitoreId'), nuovoIban: fd.get('nuovoIban'),
    nuovoIntestatario: fd.get('nuovoIntestatario'),
    verificaTelefonica: ['on', 'true', 'si', 'sì'].includes(String(fd.get('verificaTelefonica') ?? '').toLowerCase()),
    email: { da: String(fd.get('email.da') ?? ''), oggetto: String(fd.get('email.oggetto') ?? ''), testo: String(fd.get('email.testo') ?? '') },
  };
}

export default function KobiGuardiano({ dati }) {
  useEffect(() => {
    const datiGuardiano = dati;
    const avvisati = new Set(); // documenti già avvisati: con un semplice avviso, la seconda conferma passa
    function onSubmit(e) {
      const kobi = window.kobi, form = e.target;
      if (!kobi || !(form instanceof HTMLFormElement)) return;
      const ddt = form.id === 'ddt-form', iban = form.id === 'iban-form';
      if (!ddt && !iban) return;
      let esito;
      const doc = ddt ? leggiDDT(form) : leggiIban(form);
      try { esito = controlla(doc, datiGuardiano); } catch (err) { console.error('[kobi] regole', err); return; }
      const firma = JSON.stringify(doc);
      if (esito.esito === 'ok') {
        kobi.esegui({ stato: 'felice', testo: ddt ? 'Ho controllato il DDT: è tutto a posto.' : 'Ho controllato: la richiesta è in regola.' });
        return; // il gestionale conferma come sempre
      }
      if (esito.esito === 'avviso' && avvisati.has(firma)) {
        kobi.esegui({ stato: 'felice', testo: 'Confermato. Ricordati di avvisare Maria.' });
        return;
      }
      // fermo prima del gestionale: il documento non parte
      e.preventDefault();
      e.stopImmediatePropagation();
      avvisati.add(firma);
      const p = esito.problemi.find((x) => x.gravita === 'blocco') ?? esito.problemi[0];
      const altri = esito.problemi.length - 1;
      const coda = altri > 0 ? ` Poi ${altri === 1 ? "c'è un'altra cosa" : `ci sono altre ${altri} cose`} da controllare.` : '';
      const fine = esito.esito === 'avviso' ? ' Se va bene così, premi di nuovo Conferma.' : '';
      kobi.esegui({ stato: esito.statoKobi, indica: p.campo, testo: p.messaggio + coda + fine });
    }
    window.addEventListener('submit', onSubmit, true); // in cattura: prima del gestionale
    return () => window.removeEventListener('submit', onSubmit, true);
  }, [dati]);
  return null;
}
