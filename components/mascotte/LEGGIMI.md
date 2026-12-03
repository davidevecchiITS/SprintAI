# Kobi · la mascotte

Un personaggio 3D (three.js, stile «fiamma viva») che vive sopra il gestionale:
- vola fino ai campi e li indica;
- parla nei fumetti;
- si apre in un HUD ad arco quando lo clicchi;
- prende i file che gli lasci sopra.

La storia: **l'uovo si schiude, esce il pulcino, con il tempo diventa fenice.**

## Provarla da sola

Dalla radice del repo:

```bash
python -m http.server 8765
```

Poi apri http://localhost:8765/components/mascotte/prova.html.

È un finto DDT (CASO-03) con i pulsanti per stati, scene della demo, schiusa ed evoluzione. Parametri utili:
- `?schiusa`: parte la schiusa;
- `?personaggio=fenice`;
- `?scena=guardiano`.

La pagina di prova carica three.js dalla CDN. Nel gestionale arriva da npm.

## Nel gestionale (Next.js)

```bash
npm install three
```

```jsx
import Mascotte from '@/components/mascotte/Mascotte';

const kobi = useRef(null);
<Mascotte ref={kobi} onAzione={({ id }) => ...} onFile={({ azione, file }) => ...} />
```

Va messo una volta sola, nel layout. Fuori da React c'è anche `window.kobi`, con gli stessi metodi.

## API

| Metodo | Che cosa fa |
|---|---|
| `esegui({ stato, indica, testo })` | L'intenzione dell'IA o delle regole: cambia umore, vola fino al campo (o torna a casa se `indica` è null) e parla. Restituisce una Promise |
| `stato(nome)` | `riposo`, `ascolta`, `pensa`, `parla`, `felice`, `allerta`, `avviso`, `dorme`. Accetta anche `alert`, `happy`, `talk`, `warn` |
| `dici(testo)` / `zitto()` | Fumetto con il testo che si scrive da sé (sempre testo semplice, mai HTML) / lo chiude |
| `vaiA(campo)` / `torna()` | Vola fino al campo e lo indica con l'ala / torna nell'angolo in basso a destra |
| `schiudi()` | L'uovo cade, si crepa ed esce il pulcino (il primo giorno) |
| `evolvi('fenice')` | Il pulcino sale in un bozzolo di fuoco e rinasce fenice |
| `cambiaPersonaggio(nome)` | `pulcino` o `fenice`; anche dal tasto destro su Kobi. La scelta resta nel browser |

**Campi:** `indica` cerca prima `[data-kobi="x"]`, poi `[name="x"]`, poi `#x`. Bastano quindi i `name` del CRM uguali ai percorsi delle regole: `righe[0].prezzo`, `dataConsegna`, `cliente`, `nuovoIban`.

**Guardiano:**

```js
const p = r.problemi.find((x) => x.gravita === 'blocco') ?? r.problemi[0];
kobi.esegui({ stato: r.statoKobi, indica: p?.campo }); // subito, decidono le regole
kobi.stato('pensa');                                   // mentre /api/spiega lavora (non serve se è già in allerta)
kobi.dici(testo);                                      // quando arriva la spiegazione, dopo circa 5 s
```

## Kobi sul desktop (cartella `desktop/`)

App Electron: Kobi libero sopra Windows, sempre in primo piano.
- **Clic**: passano alle app sotto, tranne quando il mouse è su Kobi, sull'HUD o sul fumetto.
- **Finestra attiva**: `finestra-attiva.ps1` dice su quale finestra lavori (titolo, programma, posizione: niente contenuto, niente salvataggi). Kobi si siede sulla sua barra del titolo.
- **Gestionale**: si apre in una sua finestra, dall'icona a uovo nella barra delle applicazioni o dall'HUD ("Apri il gestionale"). Lì la pagina ha `window.kobi` e Kobi vola sui campi.
- **File**: "Brucialo" manda il file trascinato nel **Cestino** di Windows, da cui si recupera.

Avvio, con il gestionale acceso su 127.0.0.1:3000:

```bash
cd desktop
npm install
npm start
```

**L'uovo sul desktop:** `node crea-collegamento.cjs` (dentro `desktop/`, dopo `npm install`) disegna `kobi.ico` e crea sul desktop di Windows il collegamento «Kobi» con l'icona a uovo. Con un doppio clic l'uovo si schiude ed esce Kobi.

Per le prove: `KOBI_APRI=/ddt/nuovo?caso=CASO-03` apre il gestionale dopo la schiusa; `KOBI_PROVA=1` preme anche Conferma; `KOBI_LOG=1` scrive il log.

## Il Guardiano nel gestionale

`KobiGuardiano.jsx`, montato in `app/layout.tsx`, si attiva solo se c'è `window.kobi`.
- Intercetta la conferma di `#ddt-form` e `#iban-form`, fa decidere `regole.mjs` e manda Kobi sul campo.
- Nel fumetto:
  - **Correggi** riempie il campo con il suggerimento della regola e ricontrolla;
  - **Confermo comunque** vuole il perché nelle Note;
  - **Va bene, conferma** lascia passare gli avvisi.
- `esegui({ …, pulsanti: [{ id, etichetta, primario }] })` restituisce l'id scelto.

## HUD ed eventi

- **Scrivi a Kobi:** se c'è `onDomanda({ testo })`, l'HUD apre una casella sopra Kobi e lui intanto "pensa". Sul desktop la domanda va al gestionale (`window.kobiChiedi`) oppure a `/api/ask`.
- **Clic su Kobi:** si apre l'HUD ad arco con le voci "Ritaglia lo schermo", "Scrivi a Kobi", "Parla con Kobi" e "Cambia personaggio". Il motore manda solo l'evento: le funzioni vere le collega il gestionale.
  - Callback: `onAzione({ id })`.
  - Evento: `window` riceve `kobi:azione`, con `id` uguale a `ritaglio`, `chat` o `voce`.
- **File trascinato:**
  - Kobi lo guarda quando si avvicina e apre il becco quando è sopra di lui.
  - Se lo lasci su di lui, lo tiene sopra la testa e chiede "Analizzalo" o "Brucialo".
  - Callback: `onFile({ azione, file })`.
  - Evento: `kobi:file`, con `azione` uguale a `analizza` o `elimina` e `file` uguale al `File` del browser.
  - "Brucialo" non cancella niente dal disco, perché il browser non può: Kobi brucia la scheda e il gestionale scarta il file.

## File

| File | Che cosa contiene |
|---|---|
| `engine.js` | Il motore: canvas, umori, volo, HUD, file, schiusa, evoluzione |
| `personaggi.js` | Pulcino e fenice, con la stessa interfaccia: gatto e cane si aggiungono qui |
| `kit-viva.js` | Materiali e shader del fuoco |
| `schiusa.js` | L'uovo e le scintille |
| `hud.js` | HUD ad arco e scheda del file |
| `fumetto.js` | Il fumetto |
| `Mascotte.jsx` | Involucro React |
| `prova.html` | Pagina di prova |

**Note:**
- Il canvas chiede la GPU integrata (`powerPreference: 'low-power'`), così la VRAM della NVIDIA resta ai modelli.
- A riposo disegna 30 fotogrammi al secondo.
- Non salva niente sull'attività dell'utente: nel browser resta solo il personaggio scelto (localStorage).
