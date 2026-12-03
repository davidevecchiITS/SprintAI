'use client';
// Il Guardiano di Kobi nel gestionale: intercetta «Conferma» del DDT (#ddt-form) e del cambio IBAN (#iban-form),
// fa decidere le regole R01–R10 (elettroforniture-lametine/scripts/regole.mjs) e manda Kobi sul campo sbagliato.
// Le regole decidono, Kobi spiega; l'ultima parola resta all'utente: nel fumetto ci sono «Correggi» (se la regola
// ha una correzione) e «Confermo comunque» (con il perché nelle Note), oppure «Va bene, conferma» per gli avvisi.
// Si attiva solo se c'è window.kobi: l'app desktop di Kobi o <Mascotte /> nella pagina. Senza, il gestionale resta com'è.
// I dati (listino, clienti, calendario…) arrivano dal layout, che è un componente server: <KobiGuardiano dati={datiGuardiano} />
import { useEffect } from 'react';
import { controlla } from '@/elettroforniture-lametine/scripts/regole.mjs';

const numero = (v) => {
  const n = parseFloat(String(v ?? '').replace(/\s/g, '').replace(',', '.'));
  return Number.isFinite(n) ? n : 0;
};
const pausa = (ms) => new Promise((r) => setTimeout(r, ms));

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
const leggi = (form) => (form.id === 'ddt-form' ? leggiDDT(form) : leggiIban(form));
const campo = (form, nome) => form.querySelector(`[name="${CSS.escape(nome)}"]`) || document.getElementById(nome);

// i campi del gestionale sono controllati da React: si usa il setter nativo e poi l'evento, come farebbe l'utente
function riempi(el, v) {
  const proto = el instanceof HTMLSelectElement ? HTMLSelectElement.prototype
    : el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, String(v));
  el.dispatchEvent(new Event(el instanceof HTMLSelectElement ? 'change' : 'input', { bubbles: true }));
}

export default function KobiGuardiano({ dati }) {
  useEffect(() => {
    const avvisati = new Set(); // con un semplice avviso, la seconda conferma passa anche senza pulsanti

    // un problema alla volta: Kobi lo indica e chiede che cosa fare
    async function guida(form, esito) {
      const kobi = window.kobi;
      const p = esito.problemi.find((x) => x.gravita === 'blocco') ?? esito.problemi[0];
      const altri = esito.problemi.length - 1;
      const blocco = esito.esito === 'blocco';
      const correggibile = p.suggerimento != null && !!campo(form, p.campo);
      const pulsanti = [];
      if (correggibile) pulsanti.push({ id: 'correggi', etichetta: 'Correggi', primario: true });
      pulsanti.push(blocco ? { id: 'comunque', etichetta: 'Confermo comunque' } : { id: 'conferma', etichetta: 'Va bene, conferma', primario: !correggibile });
      const coda = altri > 0 ? ` Poi ${altri === 1 ? "c'è un'altra cosa" : `ci sono altre ${altri} cose`} da controllare.` : '';
      const scelta = await kobi.esegui({ stato: esito.statoKobi, indica: p.campo, testo: p.messaggio + coda, pulsanti });

      if (scelta === 'correggi') {
        riempi(campo(form, p.campo), p.suggerimento);
        await pausa(120); // React aggiorna lo stato (e per il codice anche U.M. e prezzo)
        const nuovo = controlla(leggi(form), dati);
        if (nuovo.esito === 'ok') {
          kobi.esegui({ stato: 'felice', testo: 'Corretto. Ora è tutto a posto: puoi confermare.' });
          return;
        }
        return guida(form, nuovo); // resta qualcos'altro (per esempio l'avviso sul fido)
      }
      if (scelta === 'conferma') { // avviso accettato: il documento parte
        form.dataset.kobiVia = '1';
        form.requestSubmit();
        return;
      }
      if (scelta === 'comunque') { // l'ultima parola all'utente, ma con il perché nelle Note
        form.dataset.kobiForza = '1';
        const note = campo(form, 'note');
        if (note) note.focus({ preventScroll: true });
        kobi.esegui({ stato: 'parla', indica: note ? 'note' : null, testo: 'Va bene, decidi tu. Scrivi nelle Note perché lo confermi lo stesso, poi premi di nuovo Conferma.' });
      }
    }

    function onSubmit(e) {
      const kobi = window.kobi, form = e.target;
      if (!kobi || !(form instanceof HTMLFormElement)) return;
      const ddt = form.id === 'ddt-form', iban = form.id === 'iban-form';
      if (!ddt && !iban) return;

      // già deciso dall'utente nel fumetto
      if (form.dataset.kobiVia) { delete form.dataset.kobiVia; kobi.esegui({ stato: 'felice', testo: 'Confermato.' }); return; }
      if (form.dataset.kobiForza) {
        const note = campo(form, 'note');
        if (!note || note.value.trim()) {
          delete form.dataset.kobiForza;
          kobi.esegui({ stato: 'felice', testo: 'Confermato con la tua motivazione nelle Note.' });
          return;
        }
        e.preventDefault(); e.stopImmediatePropagation();
        kobi.esegui({ stato: 'avviso', indica: 'note', testo: 'Manca il perché: scrivilo nelle Note, poi premi Conferma.' });
        return;
      }

      let esito;
      const doc = leggi(form);
      try { esito = controlla(doc, dati); } catch (err) { console.error('[kobi] regole', err); return; }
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
      guida(form, esito).catch((err) => console.error('[kobi]', err));
    }
    window.addEventListener('submit', onSubmit, true); // in cattura: prima del gestionale
    return () => window.removeEventListener('submit', onSubmit, true);
  }, [dati]);
  return null;
}
