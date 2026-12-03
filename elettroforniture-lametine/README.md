# Elettroforniture Lametine S.r.l. — dati sintetici per la demo di Kobi

Azienda **di fantasia** per AI Sprint (3 dicembre 2026, squadra Fenice): ingrosso di materiale elettrico civile e industriale, illuminazione, fotovoltaico e mobilità elettrica, con sede a Lamezia Terme.

> **Tutti i dati sono inventati.** Aziende, persone, indirizzi, numeri di telefono ed email sono di fantasia: ogni somiglianza con realtà esistenti è casuale.
> Le partite IVA hanno il codice ufficio `000`, che non esiste; gli IBAN hanno le cifre di controllo `00`, che non sono valide. Nessun dato può corrispondere a un conto o a un'impresa reale.

## File

| File | Contenuto |
|---|---|
| `dati/azienda.json` | anagrafica, orari, mezzi, personale (8 persone) e **ruoli con i limiti** (sconto extra, sblocco fido, approvazione IBAN) |
| `dati/prodotti.json` | listino di dicembre 2026: 35 articoli (cavi, protezioni, quadri, serie civile, tubi, LED, fotovoltaico, wallbox, automazione), confezioni, stato, sostituti |
| `dati/magazzino.json` | giacenza, impegnato, ubicazione, arrivi previsti |
| `dati/calendario.json` | 4 zone con i giorni di giro, chiusure aziendali dicembre–gennaio, consegne programmate |
| `dati/clienti.json` | 14 clienti (il "CRM"): categoria, sconto concordato, pagamento, **fido ed esposizione**, chiusure, referente, consumo medio mensile per articolo, attività, opportunità |
| `dati/fornitori.json` | 6 fornitori con IBAN, dominio email, telefono in anagrafica, prossimo pagamento |
| `dati/ddt-storico.json` | 21 DDT recenti per gli elenchi del CRM |
| `dati/regole.json` | le 10 regole del Guardiano con i parametri |
| `dati/casi.json` | **11 casi della demo** con esito atteso, stato di Kobi, spiegazione, correzione e totali prima/dopo |
| `procedure/*.md` | 6 documenti aziendali per il RAG (procedura DDT v4, listino-sconti-fido, giri e chiusure, cambio IBAN, unità di misura, consigli di Maria) |
| `scripts/regole.mjs` | le regole R01–R10 come funzioni pure (zero memoria) |
| `scripts/genera-dati.mjs` | rigenera i JSON e ricalcola i totali |
| `scripts/verifica.mjs` | applica le regole a tutti i casi e controlla esiti e totali |

```
node scripts/genera-dati.mjs   # rigenera dati/*.json
node scripts/verifica.mjs      # "Tutti i 11 casi si comportano come previsto."
```

## Le persone (per la storia della demo)

- **Maria Ferraro**, responsabile commerciale, 22 anni in azienda: la "memoria storica".
- **Luca Perri**, addetto vendite junior, assunto il 1° dicembre: oggi è il suo terzo giorno.
- **Anna Cerra**, amministrazione e pagamenti.
- Nei documenti controllati da Kobi compare solo il **ruolo** di chi compila (`addetto_vendite_junior`), mai il nome.

## I casi

Data del documento: giovedì 3 dicembre 2026. Operatore: addetto vendite junior.

| Caso | Cliente | Cosa succede | Regola | Kobi | Totale |
|---|---|---|---|---|---|
| CASO-01 | Edil Costruzioni Mazzei | DDT corretto per il cantiere | — | felice | 542,61 € |
| CASO-02 | Elettrotecnica Ruberto | Corretto, con sconto extra del 3% (consentito) | — | felice | 441,88 € |
| CASO-03 | Impianti Elettrici Greco | Differenziale a 9,16 € invece di 91,58 € (virgola) → corretto, resta un avviso: fido al 96% | R01 → R06 | allerta → avviso | 241,46 → 442,57 € |
| CASO-04 | Officine Torcasio | 400 m di cavo 5G6 invece di 40 (uno zero in più) | R02 | allerta | 2.782,94 → 345,38 € |
| CASO-05 | Ferramenta Cimino | Consegna lunedì 7: il negozio è chiuso; l'8 siamo chiusi noi → mercoledì 9 | R03 | allerta | 465,55 € |
| CASO-06 | Conserve Gigliotti | Consegna l'8 dicembre (Immacolata) → mercoledì 9 | R04 | allerta | 510,83 € |
| CASO-07 | Illuminazione Amato | Tubi fluorescenti T8 fuori produzione → tubo LED; sconto extra 10% oltre il 3% del ruolo | R07 + R08 | allerta | 512,99 € |
| CASO-08 | Costruzioni Fazio & Figli | Fido superato (8.688 € su 8.000 €) con 1.120 € di fatture scadute | R06 | allerta | 1.048,22 € |
| CASO-09 | Cavi Meridionali (fornitore) | Email "urgente" di cambio IBAN da `cavimeridlonali.it` | R10 | allerta | — |
| CASO-10 | Caruso Elettroimpianti | Consegna mercoledì a Vibo: giro solo martedì e venerdì → venerdì 11 | R05 | allerta | 578,55 € |
| CASO-11 | Solare Tirreno Impianti | 5 m di cavo solare invece di 5 bobine (500 m) | R09 | allerta | 6.936,36 → 7.552,34 € |

Per la demo principale: **CASO-03** (Guardiano, con il passaggio blocco → correzione → avviso) e **CASO-09** (truffa IBAN, ponte con la sfida Cybersicurezza).
