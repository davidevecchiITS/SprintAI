# Gestionale Elettroforniture Lametine (CRM)

Il CRM della demo di **Kobi** (AI Sprint, 3 dicembre 2026, squadra Fenice). Legge i dati di fantasia in `elettroforniture-lametine/dati/`. Kobi è fatto da Davide (`components/mascotte/`, `desktop/`). Nel CRM c'è solo `<KobiGuardiano />` in `app/layout.tsx`, che si attiva quando Kobi è acceso e si aggancia ai `name` e agli `id` qui sotto. Le pagine del CRM non dipendono da Kobi: senza Kobi funzionano uguale.

```bash
npm install
npm run demo    # per la demo e le prove generali: compila e avvia la versione finale su http://localhost:3000
npm run dev     # mentre si sviluppa: si ricarica da solo a ogni modifica
npm run build   # controllo completo: tipi, lint, prerender
```

**Sul palco si usa `npm run demo`, non `npm run dev`.** La versione finale apre ogni pagina subito, mentre `dev` la compila al primo clic. In più, il riquadro «Casi di prova» in fondo al Nuovo DDT c'è solo con `dev`. Con `demo` un caso si apre dall'indirizzo, per esempio http://localhost:3000/ddt/nuovo?caso=CASO-03. Dopo ogni modifica al codice si rilancia `npm run demo`.

Il gestionale ascolta solo su `127.0.0.1`: si apre da questo PC (http://localhost:3000), non dagli altri della stessa rete. Vale anche per le route `/api/*`. Per avviarlo a mano su un'altra porta: `npx next start -H 127.0.0.1 -p 3100` dopo `npm run build`.

Next.js 16.5 (App Router, Cache Components, Turbopack) · React 19 · TypeScript strict · Tailwind CSS 4. Nessun database e nessun log: i dati si leggono dai JSON e basta. Nessuna dipendenza da internet: niente font remoti.

## Pagine

| Percorso | Pagina |
|---|---|
| `/` | Scrivania: numeri del giorno, consegne, posta, clienti da seguire, opportunità |
| `/clienti`, `/clienti/[id]` | Elenco con ricerca e scheda cliente: fido ed esposizione, bollino «fatture scadute», zona e chiusure, consumi medi, attività, opportunità, DDT recenti |
| `/ddt`, `/ddt/nuovo` | Documenti › Elenco DDT e Nuovo DDT. `?cliente=CL001` sceglie il cliente, `?data=2026-12-09` la data di consegna, `?caso=CASO-03` carica un caso di prova |
| `/prodotti` | Listino dicembre 2026 con giacenze, confezioni e stato |
| `/calendario`, `/calendario/[mese]` | Calendario consegne del mese: zone in giro, chiusure aziendali, consegne programmate, clienti chiusi; il dettaglio del giorno porta al Nuovo DDT con quella data (`/ddt/nuovo?data=2026-12-09`) |
| `/fornitori` | Anagrafica fornitori con IBAN verificato e prossimo pagamento |
| `/posta`, `/posta/[id]` | Posta; l'email del CASO-09 apre il modulo Modifica IBAN |

## Struttura

```
app/                      pagine (Server Component) e layout
components/ui.tsx         componenti grafici di base
components/gestionale/    parti interattive (Client Component): menu, ricerca clienti, modulo DDT, modulo IBAN
lib/dati/                 lettura dei JSON (solo server) e tipi
lib/calcoli.ts            prezzo proposto (listino meno sconto concordato) e totali con IVA 22%
lib/formato.ts            euro, date e giorni in italiano
```

## Manuale

In `manuale/` c'è la guida del gestionale per il RAG di Kobi: una funzione per file, con i passi legati agli id qui sotto. Vedi `manuale/README.md`.

## Agganci per Kobi (HTML normale: name e id stabili)

I `name` dei campi sono gli stessi percorsi usati dalle regole del Guardiano (`campo` in `scripts/regole.mjs`), così un documento si ricostruisce leggendo il modulo.

**Nuovo DDT**: `<form id="ddt-form">`, pulsante `#ddt-conferma` (submit)
- nascosti: `tipo` = `DDT`, `clienteId`, `operatoreRuolo`, `dataDocumento`, `numero`
- visibili: `cliente` (valore = codice, per esempio `CL001`), `causale` (`vendita`, `reso`, `conto_visione`), `dataConsegna` (AAAA-MM-GG), `note`
- righe: `righe[0].codice`, `righe[0].qta`, `righe[0].um`, `righe[0].prezzo`, `righe[0].scontoExtraPct` (contate da 0); il totale è in `#totale`
- numeri nelle caselle all'italiana: virgola per i decimali, punto per le migliaia (`9,16`, `1.000`, `1.234,50`). Si leggono con `leggiNumero` e si scrivono con `scriviNumero`, tutti e due in `lib/calcoli.ts`. `9.16` non è un numero valido: la casella diventa rossa e la conferma si blocca
- altri elementi: `#ddt-aggiungi-riga`, `#ddt-scheda-cliente` (zona, giri, chiusure, fido), `#ddt-confermato` (messaggio dopo la conferma)
- il modulo si costruisce nel browser (legge `?cliente=`, `?caso=`, `?data=`): i suoi elementi non sono nell'HTML del server

**Modifica IBAN** (Posta, CASO-09): `<form id="iban-form">`, pulsante `#iban-conferma`
- `tipo` = `MODIFICA_IBAN`, `operatoreRuolo`, `fornitoreId`, `nuovoIban`, `nuovoIntestatario`, `verificaTelefonica` (checkbox), `email.da`, `email.oggetto`, `email.testo`; dopo l'invio `#iban-registrata`

**Posta**: `#posta.elenco`, ogni email `#posta.<id>` (per esempio `#posta.email-iban`), nel dettaglio `#email.intestazione` e `#email.testo`

**Clienti**: ricerca `#cerca-cliente`, elenco `#clienti.elenco`; nella scheda `#scheda.fatture-scadute` (solo se ci sono), `#scheda.fido`, `#scheda.consegna`, `#scheda.condizioni`, `#scheda.consumi`, `#scheda.opportunita`, `#scheda.attivita`, `#scheda.ddt`, `#scheda.nuovo-ddt`

**Fornitori**: `#fornitori.elenco`, ogni fornitore `#fornitore.F01` …

**Calendario**: `#calendario.mese`, `#calendario.mese-precedente`, `#calendario.mese-successivo`, ogni giorno `#calendario.giorno-AAAA-MM-GG` (per esempio `#calendario.giorno-2026-12-08`), `#calendario.dettaglio`, `#calendario.nuovo-ddt`, `#calendario.zone`

**Menu**: `#menu.scrivania`, `#menu.clienti`, `#menu.ddt`, `#menu.ddt-nuovo`, `#menu.prodotti`, `#menu.calendario`, `#menu.fornitori`, `#menu.posta`
