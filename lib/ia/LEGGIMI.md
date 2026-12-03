# lib/ia — l'IA locale di Kobi

Le route `/api/ask`, `/api/spiega`, `/api/analizza` e `/api/ia-stato` (in `app/api/`) chiamano questo modulo.
Il modello e la ricerca girano sul portatile della demo, tutti su 127.0.0.1: i documenti non escono dal computer.

| File | Che cosa fa |
|---|---|
| `ia.mjs` | lato server: `ask()`, `spiega()`, `analizza()`, `stato()`. Nessuna dipendenza |
| `kobi-client.js` | lato browser: legge il DDT dai `name` del form, raccoglie i campi visibili, chiama le API |
| `prova.mjs` | `node lib/ia/prova.mjs [spiega|ask]`: gli 11 casi del Guardiano e 15 domande, con i tempi |

## Il contratto
- `POST /api/ask` `{domanda, pagina?, campi?: [{id, etichetta?, valore?}]}` → `{testo, trovato, fonti: [{file, tipo, titolo, estratto}], stato: parla|allerta|avviso, indica: id|null, passi: [id], schermata: percorso|null, origine, avvisi, tempi_ms}`
  - `passi`: gli id/name del gestionale dalla scheda del manuale usata (per una guida passo per passo); `indica` è il primo visibile, se l'IA non ne sceglie un altro.
  - `schermata`: la pagina del gestionale della stessa scheda (`/ddt/nuovo`, `/posta`, `/clienti`, `/calendario`; `/posta/[id]` diventa `/posta`). Se il gestionale è chiuso, l'app desktop la apre prima di «Fammi vedere». È `null` se non ci sono passi.
- `POST /api/spiega` l'uscita di `controlla(doc, dati)` di `regole.mjs` → `{testo, messaggio, perche, fonti, stato: allerta|avviso|felice, indica, esito, problemi, origine, avvisi, tempi_ms}`
  - `testo` = `messaggio` della regola (con tutti i numeri) + `perche`, una frase dell'IA presa dalla procedura. Se l'IA scrive un numero che non c'è né nella regola né nella procedura, la sua frase si scarta.
  - `stato` e `indica` (il campo del primo problema "blocco") li decide il codice, non l'IA.
- `POST /api/analizza` `{nome, testo}` (un file di testo trascinato su Kobi) → come `spiega` per un'email di cambio IBAN (regola R10), altrimenti `{genere: "documento", testo, fonti, ...}`. Foto e PDF: roadmap.

## I servizi (sul portatile della demo)
| Servizio | Porta | Che cosa |
|---|---|---|
| Qdrant | 6333 | i vettori: collezioni `kobi` (procedure), `kobi_manuale`, `kobi_progetto` (STRUMENTI.txt) |
| llama-server | 8121 / 8122 / 8123 | bge-m3 (embedding) / bge-reranker-v2-m3 / Ministral 3 8B Instruct 2512 |
| kit.py servi | 8200 / 8201 / 8202 | la ricerca ibrida (vettori + BM25, RRF, reranker) su procedure / manuale / progetto |

`ask` cerca nelle tre raccolte insieme e tiene i 3 pezzi migliori per il reranker; `spiega` solo nelle procedure; `analizza` in procedure e manuale.

## Variabili d'ambiente (facoltative)
- `KOBI_MOTORE` = `locale` (default) | `finta`: stesse risposte nello stesso formato, senza modelli (per chi sviluppa su un altro PC).
- `KOBI_LLM_URL` (default `http://127.0.0.1:8123/v1`), `KOBI_KIT_URL` / `KOBI_KIT_MANUALE_URL` / `KOBI_KIT_PROGETTO_URL` (8200/8201/8202; `no` = raccolta non usata), `KOBI_OGGI` (YYYY-MM-DD).

## Numeri misurati (3 dicembre 2026, RTX 3050 6 GB)
- `spiega`: 11 casi su 11 con la frase dell'IA, circa 4-5 s; l'allerta è immediata perché la decidono le regole nel browser.
- `ask`: circa 6-9 s; risposte "non lo trovo" corrette per le domande fuori dai documenti.

## Trappole già viste
- Con `response_format` llama-server lascia al modello testo libero prima del JSON (`reasoning_content`), che a volte consuma tutti i token: serve `reasoning_format: "none"` (già nel modulo).
- Vietare le cifre con un `pattern` nello schema JSON rovina il testo: il controllo dei numeri si fa dopo, nel codice.
- Il kit unisce le righe di ogni pezzo: le intestazioni del manuale si leggono su una riga sola.
