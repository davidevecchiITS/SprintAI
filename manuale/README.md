# Manuale del gestionale (per il RAG di Kobi)

Una funzione per file, al massimo 200 parole. Le regole dell'azienda (prezzi, soglie, chiusure, nomi) non stanno qui: stanno in `elettroforniture-lametine/procedure/`.

| File | Funzione | Pagina |
|---|---|---|
| `01-reso-da-cliente.md` | Registrare un reso da cliente | `/ddt/nuovo` |
| `02-nuovo-ddt.md` | Compilare e confermare un nuovo DDT | `/ddt/nuovo` |
| `03-avvisi-di-kobi.md` | Che cosa fare quando Kobi ferma un documento | `/ddt/nuovo` |
| `04-fornitori-iban.md` | Gestire una richiesta di cambio IBAN | `/posta/[id]` |
| `05-posta.md` | Leggere un'email | `/posta` |
| `06-scheda-cliente.md` | Consultare la scheda di un cliente | `/clienti/[id]` |
| `07-calendario.md` | Scegliere il giorno di consegna dal calendario | `/calendario` |

`03-avvisi-di-kobi.md` (blocchi, avvisi, «Correggi» e «Confermo comunque») descrive la mascotte, non il gestionale: va scritto con i testi esatti di Kobi. Nel gestionale la motivazione di «Confermo comunque» può andare nel campo **Note** del DDT (`name="note"`).

## Intestazione

- `schermata`: indirizzo della pagina nel gestionale.
- `percorso`: voci di menu separate da ›, come nel gestionale.
- `passi`: per ogni passo numerato, l'`id` (o il `name`) dell'elemento nella pagina, nello stesso ordine. Sono gli id stabili elencati nel README principale. Kobi li trova con `[name="…"]` o `#…`.

Gli elementi che compaiono solo in certi casi: `scheda.fatture-scadute` solo per i clienti con fatture scadute; `calendario.mese-successivo` solo se c'è un mese dopo; `calendario.nuovo-ddt` solo nei giorni in cui si consegna.
