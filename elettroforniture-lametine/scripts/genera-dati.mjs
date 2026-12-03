// Genera i dati sintetici di Elettroforniture Lametine S.r.l. (azienda di fantasia).
// Uso: node scripts/genera-dati.mjs   → scrive i file in ./dati
// Tutti i totali dei casi sono calcolati qui, così restano coerenti.

import { writeFileSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { prezzoAtteso, totaliDocumento, r2 } from "./regole.mjs";

const RADICE = join(dirname(fileURLToPath(import.meta.url)), "..");
const DATI = join(RADICE, "dati");
mkdirSync(DATI, { recursive: true });
const scrivi = (nome, obj) =>
  writeFileSync(join(DATI, nome), JSON.stringify(obj, null, 2) + "\n", "utf8");

// ───────────────────────────── Azienda ─────────────────────────────
const azienda = {
  ragioneSociale: "Elettroforniture Lametine S.r.l.",
  attivita:
    "Commercio all'ingrosso di materiale elettrico civile e industriale, illuminazione, fotovoltaico e mobilità elettrica",
  fondata: 1998,
  sede: {
    indirizzo: "Via dell'Industria 12, Zona Industriale",
    cap: "88046",
    citta: "Lamezia Terme",
    provincia: "CZ",
  },
  partitaIva: "04127830004",
  telefono: "0968 000120",
  email: "info@elettroforniturelametine.it",
  ibanAziendale: "IT00 A 01234 56789 000000004512",
  orari: {
    ufficio: "lun–ven 8:00–13:00 / 14:30–18:30",
    banco: "lun–ven 7:30–13:00 / 14:30–18:30 · sab 8:00–12:30",
    consegne: "lun–ven secondo i giri di zona (il sabato non si consegna)",
  },
  magazzino: {
    superficieMq: 1800,
    mezzi: [
      { id: "F1", tipo: "Furgone 35 q", portataKg: 1200, autista: "Domenico Iannazzo" },
      { id: "F2", tipo: "Furgone 35 q", portataKg: 1200, autista: "Salvatore Muraca" },
      { id: "C1", tipo: "Camion con sponda idraulica", portataKg: 4000, autista: "a rotazione" },
    ],
  },
  personale: [
    { id: "U01", nome: "Francesco Scalise", ruolo: "titolare", mansione: "Amministratore unico", dal: "1998-03-02" },
    { id: "U02", nome: "Maria Ferraro", ruolo: "responsabile_commerciale", mansione: "Responsabile commerciale", dal: "2004-09-01", note: "La memoria storica dell'azienda: conosce clienti, prezzi e abitudini." },
    { id: "U03", nome: "Valentina Mastroianni", ruolo: "addetto_vendite", mansione: "Addetta vendite e banco", dal: "2019-02-11" },
    { id: "U04", nome: "Luca Perri", ruolo: "addetto_vendite_junior", mansione: "Addetto vendite (in formazione)", dal: "2026-12-01", note: "Neoassunto: è il suo terzo giorno." },
    { id: "U05", nome: "Anna Cerra", ruolo: "amministrazione", mansione: "Amministrazione, incassi e pagamenti", dal: "2011-05-16" },
    { id: "U06", nome: "Giuseppe Villella", ruolo: "magazzino", mansione: "Responsabile magazzino", dal: "2008-01-07" },
    { id: "U07", nome: "Domenico Iannazzo", ruolo: "autista", mansione: "Autista consegne", dal: "2015-04-20" },
    { id: "U08", nome: "Salvatore Muraca", ruolo: "autista", mansione: "Autista consegne", dal: "2021-10-04" },
  ],
  ruoli: {
    titolare: { etichetta: "Titolare", scontoExtraMaxPct: 15, sbloccaFido: true, approvaCambioIban: true },
    responsabile_commerciale: { etichetta: "Responsabile commerciale", scontoExtraMaxPct: 8, sbloccaFido: true, approvaCambioIban: false },
    addetto_vendite: { etichetta: "Addetto vendite", scontoExtraMaxPct: 5, sbloccaFido: false, approvaCambioIban: false },
    addetto_vendite_junior: { etichetta: "Addetto vendite junior", scontoExtraMaxPct: 3, sbloccaFido: false, approvaCambioIban: false },
    amministrazione: { etichetta: "Amministrazione", scontoExtraMaxPct: 0, sbloccaFido: false, approvaCambioIban: true },
    magazzino: { etichetta: "Magazzino", scontoExtraMaxPct: 0, sbloccaFido: false, approvaCambioIban: false },
    autista: { etichetta: "Autista", scontoExtraMaxPct: 0, sbloccaFido: false, approvaCambioIban: false },
  },
};

// ───────────────────────────── Listino (dicembre 2026) ─────────────────────────────
// prezzo = prezzo di listino per unità di misura (um), IVA esclusa.
// confezione.soloIntera = true → si vende solo a multipli della confezione.
const P = (codice, descrizione, categoria, um, prezzo, pesoKg, fornitoreId, extra = {}) => ({
  codice, descrizione, categoria, um, prezzo, iva: 22, pesoKgPerUm: pesoKg, fornitoreId,
  confezione: null, stato: "attivo", ...extra,
});
const prodotti = [
  // Cavi
  P("CAV-FG16-3G25", "Cavo FG16OR16 0,6/1 kV 3G2,5 mm²", "Cavi", "m", 1.45, 0.17, "F01",
    { confezione: { tipo: "bobina", quantita: 100, soloIntera: false }, note: "Si vende anche a taglio (minimo 10 m)." }),
  P("CAV-FG16-5G6", "Cavo FG16OR16 0,6/1 kV 5G6 mm²", "Cavi", "m", 5.90, 0.45, "F01",
    { confezione: { tipo: "bobina", quantita: 100, soloIntera: false }, note: "Si vende anche a taglio (minimo 10 m)." }),
  P("CAV-FS17-15", "Cavo FS17 450/750 V 1×1,5 mm²", "Cavi", "m", 0.22, 0.02, "F01",
    { confezione: { tipo: "matassa", quantita: 100, soloIntera: true } }),
  P("CAV-FS17-25", "Cavo FS17 450/750 V 1×2,5 mm²", "Cavi", "m", 0.34, 0.03, "F01",
    { confezione: { tipo: "matassa", quantita: 100, soloIntera: true } }),
  P("CAV-FS17-6", "Cavo FS17 450/750 V 1×6 mm²", "Cavi", "m", 0.85, 0.07, "F01",
    { confezione: { tipo: "matassa", quantita: 100, soloIntera: true } }),
  P("CAV-SOL-6", "Cavo solare H1Z2Z2-K 1×6 mm²", "Cavi", "m", 1.10, 0.08, "F01",
    { confezione: { tipo: "bobina", quantita: 100, soloIntera: true } }),
  P("CAV-UTP6", "Cavo dati U/UTP categoria 6", "Cavi", "m", 0.48, 0.04, "F01",
    { confezione: { tipo: "matassa", quantita: 305, soloIntera: false } }),
  // Protezioni
  P("MT-1PN-16", "Interruttore magnetotermico 1P+N 16 A 4,5 kA curva C", "Protezioni", "pz", 14.80, 0.15, "F02"),
  P("MT-2P-32", "Interruttore magnetotermico 2P 32 A 6 kA curva C", "Protezioni", "pz", 28.90, 0.25, "F02"),
  P("DIF-2P-25-A", "Interruttore differenziale puro 2P 25 A 0,03 A tipo A", "Protezioni", "pz", 42.50, 0.25, "F02"),
  P("DIF-4P-40-A", "Interruttore differenziale puro 4P 40 A 0,03 A tipo A", "Protezioni", "pz", 96.40, 0.45, "F02"),
  P("MTD-1PN-16", "Magnetotermico differenziale 1P+N 16 A 0,03 A tipo A", "Protezioni", "pz", 48.60, 0.20, "F02"),
  P("SPD-2P-T2", "Scaricatore di sovratensione 2P tipo 2", "Protezioni", "pz", 64.00, 0.25, "F02"),
  // Quadri e contenitori
  P("QD-12M", "Centralino da incasso 12 moduli IP40", "Quadri", "pz", 21.50, 0.90, "F05"),
  P("QD-24M", "Centralino da parete 24 moduli IP65", "Quadri", "pz", 58.00, 1.80, "F05"),
  P("QD-54M", "Quadro metallico 54 moduli con porta", "Quadri", "pz", 245.00, 9.50, "F06"),
  // Serie civile e scatole
  P("SC-503", "Scatola da incasso 503", "Serie civile", "pz", 0.38, 0.03, "F05",
    { confezione: { tipo: "scatola", quantita: 50, soloIntera: false } }),
  P("SC-DER-100", "Scatola di derivazione 100×100 IP55", "Serie civile", "pz", 2.90, 0.12, "F05"),
  P("CIV-PR-1016", "Presa bipasso 10/16 A", "Serie civile", "pz", 3.40, 0.04, "F02"),
  P("CIV-INT-1P", "Interruttore 1P 16 A", "Serie civile", "pz", 3.10, 0.04, "F02"),
  P("CIV-PL-3M", "Placca 3 moduli in tecnopolimero bianca", "Serie civile", "pz", 2.20, 0.03, "F02"),
  // Tubi e canaline
  P("TUB-COR-25", "Tubo corrugato pesante Ø25 mm", "Tubi e canaline", "m", 0.52, 0.08, "F05",
    { confezione: { tipo: "rotolo", quantita: 50, soloIntera: true } }),
  P("TUB-RIG-20", "Tubo rigido PVC Ø20 mm, barra da 3 m", "Tubi e canaline", "pz", 1.95, 0.45, "F05"),
  P("CAN-60X40", "Canalina PVC 60×40 mm con coperchio, 2 m", "Tubi e canaline", "pz", 9.80, 1.10, "F05"),
  // Illuminazione
  P("LED-PAN-60", "Pannello LED 60×60 cm 36 W 4000 K", "Illuminazione", "pz", 24.90, 2.40, "F03"),
  P("LED-PRO-50", "Proiettore LED 50 W IP65 4000 K", "Illuminazione", "pz", 19.80, 0.90, "F03"),
  P("LED-TUB-T8", "Tubo LED T8 150 cm 22 W", "Illuminazione", "pz", 7.60, 0.25, "F03"),
  P("FLU-T8-58", "Lampada fluorescente T8 58 W 150 cm", "Illuminazione", "pz", 3.20, 0.30, "F03",
    { stato: "fuori_produzione", sostituto: "LED-TUB-T8",
      note: "Le lampade fluorescenti lineari T8 non si possono più immettere sul mercato UE dal 2023. Sostituire con LED-TUB-T8." }),
  // Fotovoltaico e mobilità elettrica
  P("FV-MOD-450", "Modulo fotovoltaico monocristallino 450 W", "Fotovoltaico", "pz", 98.00, 22.0, "F04",
    { confezione: { tipo: "pallet", quantita: 36, soloIntera: false } }),
  P("FV-INV-6K", "Inverter ibrido monofase 6 kW", "Fotovoltaico", "pz", 1290.00, 21.0, "F04"),
  P("FV-BAT-5K", "Batteria di accumulo al litio 5 kWh", "Fotovoltaico", "pz", 1850.00, 48.0, "F04",
    { stato: "su_ordinazione", note: "Disponibile su ordinazione: prossimo arrivo il 14/12/2026." }),
  P("EV-WB-7K", "Wallbox 7,4 kW monofase con cavo tipo 2", "Mobilità elettrica", "pz", 690.00, 6.5, "F04"),
  // Automazione
  P("AUT-CONT-25", "Contattore 4P 25 A, bobina 230 V", "Automazione", "pz", 32.50, 0.35, "F06"),
  P("AUT-CREP", "Interruttore crepuscolare da guida DIN", "Automazione", "pz", 27.80, 0.15, "F06"),
  P("AUT-ORARIO", "Interruttore orario digitale da guida DIN", "Automazione", "pz", 39.90, 0.15, "F06"),
];
const prodottoDi = Object.fromEntries(prodotti.map((p) => [p.codice, p]));

// ───────────────────────────── Magazzino ─────────────────────────────
const G = (codice, giacenza, impegnato, ubicazione, inArrivo = null) => ({ codice, giacenza, impegnato, ubicazione, inArrivo });
const magazzino = [
  G("CAV-FG16-3G25", 2300, 400, "A-01"), G("CAV-FG16-5G6", 650, 100, "A-02"),
  G("CAV-FS17-15", 4000, 600, "A-03"), G("CAV-FS17-25", 3500, 500, "A-04"),
  G("CAV-FS17-6", 1200, 200, "A-05"), G("CAV-SOL-6", 1500, 300, "A-06"),
  G("CAV-UTP6", 915, 0, "A-07"),
  G("MT-1PN-16", 240, 30, "B-01"), G("MT-2P-32", 90, 10, "B-02"),
  G("DIF-2P-25-A", 60, 8, "B-03"), G("DIF-4P-40-A", 18, 2, "B-04"),
  G("MTD-1PN-16", 70, 6, "B-05"), G("SPD-2P-T2", 25, 0, "B-06"),
  G("QD-12M", 45, 5, "C-01"), G("QD-24M", 22, 2, "C-02"), G("QD-54M", 6, 1, "C-03"),
  G("SC-503", 3000, 200, "D-01"), G("SC-DER-100", 400, 40, "D-02"),
  G("CIV-PR-1016", 600, 50, "D-03"), G("CIV-INT-1P", 550, 40, "D-04"), G("CIV-PL-3M", 500, 40, "D-05"),
  G("TUB-COR-25", 2500, 300, "E-01"), G("TUB-RIG-20", 800, 60, "E-02"), G("CAN-60X40", 220, 20, "E-03"),
  G("LED-PAN-60", 80, 12, "F-01"), G("LED-PRO-50", 60, 6, "F-02"), G("LED-TUB-T8", 300, 30, "F-03"),
  G("FLU-T8-58", 0, 0, "—"),
  G("FV-MOD-450", 72, 0, "G-01"), G("FV-INV-6K", 5, 0, "G-02"),
  G("FV-BAT-5K", 0, 0, "G-03", { quantita: 6, data: "2026-12-14" }),
  G("EV-WB-7K", 8, 1, "G-04"),
  G("AUT-CONT-25", 70, 4, "H-01"), G("AUT-CREP", 30, 2, "H-02"), G("AUT-ORARIO", 25, 1, "H-03"),
];

// ───────────────────────────── Calendario e zone ─────────────────────────────
const calendario = {
  zone: {
    A: { nome: "Lamezia Terme e dintorni", comuni: ["Lamezia Terme", "Gizzeria", "Maida", "Curinga", "Pianopoli", "Feroleto Antico", "Nocera Terinese", "Falerna"], giorni: ["lun", "mar", "mer", "gio", "ven"] },
    B: { nome: "Catanzaro e costa ionica", comuni: ["Catanzaro", "Borgia", "Girifalco", "Squillace"], giorni: ["mar", "gio"] },
    C: { nome: "Vibonese e costa tirrenica", comuni: ["Pizzo", "Vibo Valentia", "Briatico", "Tropea"], giorni: ["mar", "ven"] },
    D: { nome: "Presila", comuni: ["Soveria Mannelli", "Decollatura", "Serrastretta"], giorni: ["gio"] },
  },
  chiusureAziendali: [
    { data: "2026-12-08", motivo: "Immacolata Concezione: azienda chiusa", tipo: "intera" },
    { data: "2026-12-24", motivo: "Vigilia di Natale: chiusura pomeridiana, consegne solo entro le 12:00", tipo: "pomeriggio" },
    { data: "2026-12-25", motivo: "Natale: azienda chiusa", tipo: "intera" },
    { data: "2026-12-26", motivo: "Santo Stefano: azienda chiusa", tipo: "intera" },
    { data: "2026-12-28", motivo: "Inventario di fine anno: magazzino chiuso", tipo: "intera" },
    { data: "2026-12-31", motivo: "San Silvestro: chiusura pomeridiana, consegne solo entro le 12:00", tipo: "pomeriggio" },
    { data: "2027-01-01", motivo: "Capodanno: azienda chiusa", tipo: "intera" },
    { data: "2027-01-06", motivo: "Epifania: azienda chiusa", tipo: "intera" },
  ],
  consegneProgrammate: [
    { data: "2026-12-04", mezzo: "F1", zona: "A", documenti: ["DDT 2026/2318", "DDT 2026/2320"] },
    { data: "2026-12-04", mezzo: "F2", zona: "C", documenti: ["DDT 2026/2319"] },
    { data: "2026-12-09", mezzo: "F1", zona: "A", documenti: [] },
    { data: "2026-12-10", mezzo: "F2", zona: "B", documenti: ["DDT 2026/2321"] },
  ],
};

// ───────────────────────────── Clienti (CRM) ─────────────────────────────
const C = (o) => ({ chiusuraSettimanale: ["sab", "dom"], ...o });
const clienti = [
  C({ id: "CL001", ragioneSociale: "Impianti Elettrici Greco Antonio", tipo: "Ditta individuale", categoria: "Installatore",
    partitaIva: "02857610007", indirizzo: "Via Marconi 45", cap: "88046", citta: "Lamezia Terme", zona: "A",
    orarioRicevimento: "7:30–9:00 in magazzino, poi in cantiere",
    referente: { nome: "Antonio Greco", ruolo: "Titolare", telefono: "333 0001101", email: "antonio@impiantigreco.it" },
    scontoConcordatoPct: 5, pagamento: "RiBa 60 gg d.f.f.m.", fido: 3000, esposizione: 2450, scaduto: 0,
    consumoMedioMensile: { "CAV-FS17-15": 300, "CAV-FS17-25": 200, "MT-1PN-16": 12, "DIF-4P-40-A": 2, "SC-503": 100, "CIV-PR-1016": 30, "CIV-PL-3M": 25 },
    note: "Paga sempre puntuale, ma a fine mese è spesso vicino al fido.",
    attivita: [
      { data: "2026-11-27", tipo: "telefonata", oggetto: "Disponibilità differenziali 4P per quadro villetta", esito: "Confermati 2 pezzi" },
      { data: "2026-11-12", tipo: "visita", oggetto: "Cantiere via Po: sopralluogo con Maria", esito: "Preventivo da inviare" },
    ],
    opportunita: [{ id: "OPP-118", titolo: "Impianto elettrico villetta via Po", valore: 4200, stato: "preventivo inviato" }] }),
  C({ id: "CL002", ragioneSociale: "Edil Costruzioni Mazzei S.r.l.", tipo: "Impresa edile", categoria: "Impresa",
    partitaIva: "03194520002", indirizzo: "Via del Progresso 8", cap: "88046", citta: "Lamezia Terme", zona: "A",
    orarioRicevimento: "8:00–12:00 in cantiere (chiamare il capocantiere)",
    referente: { nome: "Ing. Paolo Mazzei", ruolo: "Direttore tecnico", telefono: "333 0001202", email: "ufficiotecnico@edilmazzei.it" },
    scontoConcordatoPct: 8, pagamento: "Bonifico 90 gg d.f.", fido: 15000, esposizione: 6200, scaduto: 0,
    consumoMedioMensile: { "CAV-FG16-3G25": 400, "TUB-COR-25": 300, "SC-DER-100": 20, "QD-24M": 2 },
    note: "Tre cantieri aperti a Lamezia: palazzina di 12 appartamenti in via del Progresso.",
    attivita: [{ data: "2026-11-30", tipo: "email", oggetto: "Programma consegne di dicembre", esito: "Consegne il venerdì" }],
    opportunita: [{ id: "OPP-121", titolo: "Fornitura impianti palazzina 12 appartamenti", valore: 38000, stato: "in trattativa" }] }),
  C({ id: "CL003", ragioneSociale: "Elettrotecnica Ruberto S.n.c.", tipo: "Installatore", categoria: "Installatore",
    partitaIva: "02561430003", indirizzo: "Via Fiume Neto 22", cap: "88100", citta: "Catanzaro", zona: "B",
    orarioRicevimento: "8:00–12:30",
    referente: { nome: "Marco Ruberto", ruolo: "Socio", telefono: "333 0001303", email: "info@elettrotecnicaruberto.it" },
    scontoConcordatoPct: 5, pagamento: "RiBa 60 gg d.f.f.m.", fido: 6000, esposizione: 1900, scaduto: 0,
    consumoMedioMensile: { "MT-2P-32": 5, "DIF-2P-25-A": 4, "QD-12M": 3 },
    note: "Lavora soprattutto su capannoni e uffici a Catanzaro.",
    attivita: [{ data: "2026-11-25", tipo: "telefonata", oggetto: "Richiesta sconto su ordine quadri", esito: "Concesso 3% extra se ordina entro il 10/12" }],
    opportunita: [] }),
  C({ id: "CL004", ragioneSociale: "Quadri Elettrici Bevilacqua S.r.l.", tipo: "Quadrista", categoria: "Industria",
    partitaIva: "03021870008", indirizzo: "Via Nazionale 61", cap: "88025", citta: "Maida", zona: "A",
    orarioRicevimento: "8:00–17:00",
    referente: { nome: "Stefania Bevilacqua", ruolo: "Responsabile acquisti", telefono: "333 0001404", email: "acquisti@quadribevilacqua.it" },
    scontoConcordatoPct: 10, pagamento: "Bonifico 60 gg d.f.f.m.", fido: 12000, esposizione: 4100, scaduto: 0,
    consumoMedioMensile: { "AUT-CONT-25": 15, "MT-2P-32": 20, "QD-54M": 3 },
    note: "Costruisce quadri per l'industria alimentare della piana.",
    attivita: [], opportunita: [{ id: "OPP-125", titolo: "Quadri per nuova linea di imbottigliamento", valore: 9500, stato: "da quotare" }] }),
  C({ id: "CL005", ragioneSociale: "Conserve Alimentari Gigliotti S.r.l.", tipo: "Azienda industriale", categoria: "Industria",
    partitaIva: "02478960001", indirizzo: "Via dei Mestieri 4, Zona Industriale", cap: "88046", citta: "Lamezia Terme", zona: "A",
    orarioRicevimento: "8:00–16:00, ingresso merci lato nord",
    referente: { nome: "Ing. Davide Gigliotti", ruolo: "Responsabile manutenzione", telefono: "333 0001505", email: "manutenzione@conservegigliotti.it" },
    scontoConcordatoPct: 6, pagamento: "Bonifico 60 gg d.f.", fido: 10000, esposizione: 3300, scaduto: 0,
    consumoMedioMensile: { "LED-PAN-60": 10, "LED-PRO-50": 6, "AUT-CREP": 2 },
    note: "Sta passando tutta l'illuminazione dello stabilimento a LED.",
    attivita: [{ data: "2026-11-20", tipo: "visita", oggetto: "Relamping reparto confezionamento", esito: "Ordini a lotti di 12 pannelli" }],
    opportunita: [{ id: "OPP-119", titolo: "Relamping LED intero stabilimento", valore: 14500, stato: "in trattativa" }] }),
  C({ id: "CL006", ragioneSociale: "Solare Tirreno Impianti S.r.l.", tipo: "Installatore fotovoltaico", categoria: "Installatore",
    partitaIva: "03312650001", indirizzo: "Via Stazione 15", cap: "89812", citta: "Pizzo", zona: "C",
    orarioRicevimento: "8:00–13:00",
    referente: { nome: "Giulia Vescio", ruolo: "Ufficio acquisti", telefono: "333 0001606", email: "acquisti@solaretirreno.it" },
    scontoConcordatoPct: 7, pagamento: "Bonifico 30 gg d.f.", fido: 20000, esposizione: 8800, scaduto: 0,
    consumoMedioMensile: { "FV-MOD-450": 60, "FV-INV-6K": 4, "CAV-SOL-6": 500, "FV-BAT-5K": 2, "EV-WB-7K": 2 },
    note: "Compra il cavo solare sempre a bobine intere da 100 m.",
    attivita: [{ data: "2026-12-01", tipo: "telefonata", oggetto: "Impianto 12 kWp a Briatico", esito: "Ordine in arrivo" }],
    opportunita: [{ id: "OPP-124", titolo: "Fornitura annuale moduli 2027", valore: 85000, stato: "in trattativa" }] }),
  C({ id: "CL007", ragioneSociale: "Ferramenta Cimino", tipo: "Rivendita", categoria: "Rivenditore",
    partitaIva: "02134590005", indirizzo: "Corso Italia 112", cap: "88047", citta: "Nocera Terinese", zona: "A",
    chiusuraSettimanale: ["lun", "dom"],
    orarioRicevimento: "mar–sab 8:30–12:30",
    referente: { nome: "Rosaria Cimino", ruolo: "Titolare", telefono: "333 0001707", email: "ferramentacimino@ferramentacimino.it" },
    scontoConcordatoPct: 10, pagamento: "Rimessa diretta 30 gg", fido: 4000, esposizione: 950, scaduto: 0,
    consumoMedioMensile: { "CIV-PR-1016": 40, "CIV-INT-1P": 40, "CIV-PL-3M": 40, "SC-503": 200, "LED-TUB-T8": 10 },
    note: "Il negozio è chiuso il lunedì: non programmare consegne di lunedì.",
    attivita: [], opportunita: [] }),
  C({ id: "CL008", ragioneSociale: "Impiantistica Vescio S.r.l.", tipo: "Installatore", categoria: "Installatore",
    partitaIva: "02911340006", indirizzo: "Via Roma 88", cap: "89900", citta: "Vibo Valentia", zona: "C",
    orarioRicevimento: "7:30–12:00",
    referente: { nome: "Antonio Vescio", ruolo: "Amministratore", telefono: "333 0001808", email: "info@impiantisticavescio.it" },
    scontoConcordatoPct: 5, pagamento: "RiBa 60 gg d.f.f.m.", fido: 5000, esposizione: 1200, scaduto: 0,
    consumoMedioMensile: { "CAV-FS17-25": 300, "MT-1PN-16": 15 }, note: "", attivita: [], opportunita: [] }),
  C({ id: "CL009", ragioneSociale: "Elettricista Paonessa Giuseppe", tipo: "Ditta individuale", categoria: "Installatore",
    partitaIva: "01987450009", indirizzo: "Via Garibaldi 7", cap: "88049", citta: "Soveria Mannelli", zona: "D",
    orarioRicevimento: "7:30–8:30",
    referente: { nome: "Giuseppe Paonessa", ruolo: "Titolare", telefono: "333 0001909", email: "paonessa.impianti@paonessaimpianti.it" },
    scontoConcordatoPct: 3, pagamento: "Contanti o bonifico alla consegna", fido: 2000, esposizione: 300, scaduto: 0,
    consumoMedioMensile: { "CAV-FS17-15": 100, "MT-1PN-16": 6 }, note: "", attivita: [], opportunita: [] }),
  C({ id: "CL010", ragioneSociale: "Officine Meccaniche Torcasio S.r.l.", tipo: "Azienda industriale", categoria: "Industria",
    partitaIva: "02745180004", indirizzo: "Via dell'Artigianato 30", cap: "88046", citta: "Lamezia Terme", zona: "A",
    orarioRicevimento: "8:00–17:00",
    referente: { nome: "Salvatore Torcasio", ruolo: "Responsabile di produzione", telefono: "333 0002010", email: "produzione@officinetorcasio.it" },
    scontoConcordatoPct: 6, pagamento: "Bonifico 60 gg d.f.", fido: 8000, esposizione: 2100, scaduto: 0,
    consumoMedioMensile: { "CAV-FG16-5G6": 40, "AUT-CONT-25": 4, "AUT-ORARIO": 1 },
    note: "Ordina il cavo 5G6 a misura per i collegamenti delle macchine: di solito 30–50 m.",
    attivita: [], opportunita: [] }),
  C({ id: "CL011", ragioneSociale: "Termoidraulica De Sensi S.r.l.", tipo: "Installatore", categoria: "Installatore",
    partitaIva: "03087210000", indirizzo: "Viale dei Normanni 15", cap: "88100", citta: "Catanzaro", zona: "B",
    orarioRicevimento: "8:00–12:00",
    referente: { nome: "Pietro De Sensi", ruolo: "Titolare", telefono: "333 0002111", email: "info@termoidraulicadesensi.it" },
    scontoConcordatoPct: 5, pagamento: "RiBa 60 gg d.f.f.m.", fido: 7000, esposizione: 2600, scaduto: 0,
    consumoMedioMensile: { "MTD-1PN-16": 8, "QD-12M": 4 }, note: "Installa pompe di calore: compra protezioni e centralini.",
    attivita: [], opportunita: [] }),
  C({ id: "CL012", ragioneSociale: "Caruso Elettroimpianti S.r.l.", tipo: "Installatore", categoria: "Installatore",
    partitaIva: "02690310008", indirizzo: "Via Santa Ruba 40", cap: "89900", citta: "Vibo Valentia", zona: "C",
    orarioRicevimento: "7:30–12:30",
    referente: { nome: "Francesca Caruso", ruolo: "Ufficio tecnico", telefono: "333 0002212", email: "ufficiotecnico@carusoelettroimpianti.it" },
    scontoConcordatoPct: 5, pagamento: "RiBa 60 gg d.f.f.m.", fido: 6000, esposizione: 2200, scaduto: 0,
    consumoMedioMensile: { "CAV-FS17-25": 200, "MTD-1PN-16": 6, "QD-12M": 2 },
    note: "Zona C: il furgone va a Vibo solo martedì e venerdì.", attivita: [], opportunita: [] }),
  C({ id: "CL013", ragioneSociale: "Costruzioni Fazio & Figli S.r.l.", tipo: "Impresa edile", categoria: "Impresa",
    partitaIva: "03256780002", indirizzo: "Via Nazionale 140", cap: "88040", citta: "Gizzeria", zona: "A",
    orarioRicevimento: "8:00–12:00 in cantiere",
    referente: { nome: "Michele Fazio", ruolo: "Amministratore", telefono: "333 0002313", email: "amministrazione@costruzionifazio.it" },
    scontoConcordatoPct: 8, pagamento: "Bonifico 60 gg d.f.", fido: 8000, esposizione: 7640, scaduto: 1120,
    consumoMedioMensile: { "CAV-FG16-3G25": 350, "TUB-COR-25": 250, "QD-24M": 2, "SC-DER-100": 30, "DIF-4P-40-A": 2 },
    note: "Due fatture scadute a novembre (1.120 €): Anna sta sollecitando. Nuove forniture solo con l'ok di Maria.",
    attivita: [{ data: "2026-11-28", tipo: "telefonata", oggetto: "Sollecito fatture scadute", esito: "Promesso bonifico entro il 10/12" }],
    opportunita: [] }),
  C({ id: "CL014", ragioneSociale: "Illuminazione Amato S.r.l.", tipo: "Rivendita illuminazione", categoria: "Rivenditore",
    partitaIva: "02398740003", indirizzo: "Via Indipendenza 31", cap: "88046", citta: "Lamezia Terme", zona: "A",
    orarioRicevimento: "9:00–12:30",
    referente: { nome: "Roberto Amato", ruolo: "Titolare", telefono: "333 0002414", email: "info@illuminazioneamato.it" },
    scontoConcordatoPct: 10, pagamento: "RiBa 30 gg d.f.f.m.", fido: 5000, esposizione: 1800, scaduto: 0,
    consumoMedioMensile: { "LED-TUB-T8": 30, "LED-PAN-60": 8, "LED-PRO-50": 10 },
    note: "Fino al 2023 comprava tubi fluorescenti T8: ora vanno proposti i tubi LED.",
    attivita: [], opportunita: [] }),
];
const clienteDi = Object.fromEntries(clienti.map((c) => [c.id, c]));

// ───────────────────────────── Fornitori ─────────────────────────────
const fornitori = [
  { id: "F01", ragioneSociale: "Cavi Meridionali S.p.A.", categoria: "Cavi", citta: "Modugno (BA)",
    dominioEmail: "cavimeridionali.it", telefonoAnagrafica: "080 0004410",
    referenteAmministrativo: "Rossella De Palma", referenteCommerciale: "Nicola Lorusso",
    iban: "IT00 B 01234 41500 000000781203", intestatarioConto: "Cavi Meridionali S.p.A.",
    ibanVerificato: { data: "2025-03-12", modo: "telefonata al numero in anagrafica", da: "Anna Cerra" },
    condizioni: "Bonifico 60 gg f.m.",
    prossimoPagamento: { fattura: "2026/4471", importo: 18430.0, scadenza: "2026-12-10" } },
  { id: "F02", ragioneSociale: "Componenti Elettrici Emiliani S.p.A.", categoria: "Protezioni e serie civile", citta: "Reggio Emilia",
    dominioEmail: "componentiemiliani.it", telefonoAnagrafica: "0522 0003120",
    referenteAmministrativo: "Laura Ferretti", referenteCommerciale: "Davide Bertolini",
    iban: "IT00 C 01234 66280 000000452219", intestatarioConto: "Componenti Elettrici Emiliani S.p.A.",
    ibanVerificato: { data: "2024-06-03", modo: "telefonata al numero in anagrafica", da: "Anna Cerra" },
    condizioni: "Bonifico 90 gg f.m.", prossimoPagamento: { fattura: "E-2026/9912", importo: 9870.4, scadenza: "2026-12-31" } },
  { id: "F03", ragioneSociale: "Illuminazione Tecnica Italiana S.r.l.", categoria: "Illuminazione LED", citta: "Padova",
    dominioEmail: "illuminazionetecnica.it", telefonoAnagrafica: "049 0007780",
    referenteAmministrativo: "Chiara Zanetti", referenteCommerciale: "Andrea Furlan",
    iban: "IT00 D 01234 62110 000000318840", intestatarioConto: "Illuminazione Tecnica Italiana S.r.l.",
    ibanVerificato: { data: "2025-09-22", modo: "telefonata al numero in anagrafica", da: "Anna Cerra" },
    condizioni: "Bonifico 60 gg f.m.", prossimoPagamento: { fattura: "1188/26", importo: 4215.6, scadenza: "2026-12-31" } },
  { id: "F04", ragioneSociale: "Solare Sud S.r.l.", categoria: "Fotovoltaico e accumulo", citta: "Molfetta (BA)",
    dominioEmail: "solaresud.it", telefonoAnagrafica: "080 0006650",
    referenteAmministrativo: "Vito Altamura", referenteCommerciale: "Sabrina Caputo",
    iban: "IT00 E 01234 41560 000000920077", intestatarioConto: "Solare Sud S.r.l.",
    ibanVerificato: { data: "2026-02-10", modo: "telefonata al numero in anagrafica", da: "Anna Cerra" },
    condizioni: "Bonifico 30 gg d.f.", prossimoPagamento: { fattura: "SS-2026/702", importo: 26480.0, scadenza: "2026-12-15" } },
  { id: "F05", ragioneSociale: "Tubi e Canaline Adriatica S.r.l.", categoria: "Tubi, canaline, scatole e centralini", citta: "San Giovanni Teatino (CH)",
    dominioEmail: "tubiecanaline.it", telefonoAnagrafica: "085 0002290",
    referenteAmministrativo: "Marta Di Pietro", referenteCommerciale: "Luca D'Alessandro",
    iban: "IT00 F 01234 77750 000000664501", intestatarioConto: "Tubi e Canaline Adriatica S.r.l.",
    ibanVerificato: { data: "2023-11-08", modo: "telefonata al numero in anagrafica", da: "Anna Cerra" },
    condizioni: "Bonifico 60 gg f.m.", prossimoPagamento: { fattura: "A/3311", importo: 3120.9, scadenza: "2026-12-31" } },
  { id: "F06", ragioneSociale: "Automazione Nord S.r.l.", categoria: "Automazione e quadri metallici", citta: "Brescia",
    dominioEmail: "automazionenord.it", telefonoAnagrafica: "030 0005540",
    referenteAmministrativo: "Elena Zanardi", referenteCommerciale: "Paolo Gatti",
    iban: "IT00 G 01234 11200 000000287610", intestatarioConto: "Automazione Nord S.r.l.",
    ibanVerificato: { data: "2025-01-15", modo: "telefonata al numero in anagrafica", da: "Anna Cerra" },
    condizioni: "Bonifico 60 gg f.m.", prossimoPagamento: { fattura: "AN-26-1450", importo: 5340.0, scadenza: "2026-12-31" } },
];

// ───────────────────────────── Storico DDT (per gli elenchi del CRM) ─────────────────────────────
const ddtStorico = [
  ["2026/2301", "2026-11-23", "CL002", 1840.2], ["2026/2302", "2026-11-23", "CL001", 312.4],
  ["2026/2303", "2026-11-24", "CL003", 655.0], ["2026/2304", "2026-11-24", "CL011", 488.3],
  ["2026/2305", "2026-11-25", "CL005", 1210.7], ["2026/2306", "2026-11-26", "CL010", 402.15],
  ["2026/2307", "2026-11-26", "CL014", 930.0], ["2026/2308", "2026-11-27", "CL006", 9620.4],
  ["2026/2309", "2026-11-27", "CL013", 2210.0], ["2026/2310", "2026-11-27", "CL004", 3480.6],
  ["2026/2311", "2026-11-30", "CL007", 512.9], ["2026/2312", "2026-11-30", "CL001", 228.75],
  ["2026/2313", "2026-12-01", "CL012", 720.0], ["2026/2314", "2026-12-01", "CL008", 398.4],
  ["2026/2315", "2026-12-01", "CL002", 2650.0], ["2026/2316", "2026-12-02", "CL009", 166.2],
  ["2026/2317", "2026-12-02", "CL005", 845.5], ["2026/2318", "2026-12-02", "CL013", 1310.0],
  ["2026/2319", "2026-12-02", "CL006", 4380.0], ["2026/2320", "2026-12-02", "CL001", 190.6],
  ["2026/2321", "2026-12-02", "CL003", 540.8],
].map(([numero, data, clienteId, totale]) => ({ numero, data, clienteId, cliente: clienteDi[clienteId].ragioneSociale, totaleIvato: totale, stato: data < "2026-12-02" ? "consegnato" : "da consegnare" }));

// ───────────────────────────── Casi del Guardiano ─────────────────────────────
// Riga: { codice, qta, um, prezzo (null = prezzo atteso), scontoExtraPct }
const R = (codice, qta, prezzo = null, scontoExtraPct = 0, um = null) => ({
  codice, descrizione: prodottoDi[codice].descrizione, qta, um: um ?? prodottoDi[codice].um,
  prezzo, scontoExtraPct,
});
const caso = (o) => o;
const casiBase = [
  caso({ id: "CASO-01", titolo: "DDT corretto: fornitura per il cantiere di via del Progresso",
    clienteId: "CL002", dataConsegna: "2026-12-04",
    righe: [R("CAV-FG16-3G25", 200), R("TUB-COR-25", 150), R("SC-DER-100", 20), R("QD-24M", 1)],
    atteso: { regole: [], gravita: "ok", statoKobi: "happy", campo: null,
      spiegazione: "Tutto in regola: prezzi da listino, quantità nella media del cliente, consegna nel giro di venerdì." } }),
  caso({ id: "CASO-02", titolo: "DDT corretto con sconto extra consentito",
    clienteId: "CL003", dataConsegna: "2026-12-10",
    righe: [R("MT-2P-32", 6, null, 3), R("DIF-2P-25-A", 4), R("QD-12M", 2)],
    atteso: { regole: [], gravita: "ok", statoKobi: "happy", campo: null,
      spiegazione: "Lo sconto extra del 3% rientra nel limite del tuo ruolo ed era stato concordato da Maria il 25/11." } }),
  caso({ id: "CASO-03", titolo: "Differenziale a un decimo del prezzo (virgola spostata)",
    clienteId: "CL001", dataConsegna: "2026-12-04",
    righe: [R("DIF-4P-40-A", 2, 9.16), R("MT-1PN-16", 10), R("CAV-FS17-15", 100), R("SC-503", 50)],
    atteso: { regole: ["R01"], gravita: "blocco", statoKobi: "alert", campo: "righe[0].prezzo",
      spiegazione: "Il differenziale 4P 40 A per Greco costa 91,58 € (listino 96,40 € meno il 5% concordato). Hai scritto 9,16 €: sembra una virgola spostata.",
      correzione: { riga: 0, campo: "prezzo", valore: null },
      dopoCorrezione: { regole: ["R06"], gravita: "avviso", statoKobi: "avviso",
        spiegazione: "Corretto il prezzo, resta un avviso: con questo DDT Greco arriva oltre il 90% del fido. Si può confermare, ma è bene avvisare Maria." } } }),
  caso({ id: "CASO-04", titolo: "Uno zero in più: 400 m di cavo invece di 40",
    clienteId: "CL010", dataConsegna: "2026-12-10",
    righe: [R("CAV-FG16-5G6", 400), R("AUT-CONT-25", 2)],
    atteso: { regole: ["R02"], gravita: "blocco", statoKobi: "alert", campo: "righe[0].qta",
      spiegazione: "Torcasio ordina di solito circa 40 m di cavo 5G6 al mese. 400 m sono dieci volte tanto: c'è uno zero in più?",
      correzione: { riga: 0, campo: "qta", valore: 40 } } }),
  caso({ id: "CASO-05", titolo: "Consegna nel giorno di chiusura del cliente",
    clienteId: "CL007", dataConsegna: "2026-12-07",
    righe: [R("CIV-PR-1016", 40), R("CIV-INT-1P", 40), R("CIV-PL-3M", 40), R("LED-TUB-T8", 10)],
    atteso: { regole: ["R03"], gravita: "blocco", statoKobi: "alert", campo: "dataConsegna",
      spiegazione: "Ferramenta Cimino è chiusa il lunedì. Martedì 8 siamo chiusi noi (Immacolata): la prima data utile è mercoledì 9 dicembre.",
      correzione: { campo: "dataConsegna", valore: "2026-12-09" } } }),
  caso({ id: "CASO-06", titolo: "Consegna l'8 dicembre, azienda chiusa",
    clienteId: "CL005", dataConsegna: "2026-12-08",
    righe: [R("LED-PAN-60", 12), R("LED-PRO-50", 6), R("AUT-CREP", 1)],
    atteso: { regole: ["R04"], gravita: "blocco", statoKobi: "alert", campo: "dataConsegna",
      spiegazione: "L'8 dicembre è l'Immacolata e l'azienda è chiusa. La prima data utile per la zona A è mercoledì 9 dicembre.",
      correzione: { campo: "dataConsegna", valore: "2026-12-09" } } }),
  caso({ id: "CASO-07", titolo: "Articolo fuori produzione e sconto oltre il proprio ruolo",
    clienteId: "CL014", dataConsegna: "2026-12-04",
    righe: [R("FLU-T8-58", 20), R("LED-TUB-T8", 30, null, 10), R("LED-PRO-50", 10)],
    atteso: { regole: ["R07", "R08"], gravita: "blocco", statoKobi: "alert", campo: "righe[0].codice",
      spiegazione: "I tubi fluorescenti T8 non si vendono più dal 2023: proponi il tubo LED T8 (LED-TUB-T8). E lo sconto extra del 10% supera il 3% consentito al tuo ruolo: serve l'ok di Maria.",
      correzione: { riga: 0, campo: "codice", valore: "LED-TUB-T8" },
      dopoCorrezione: { regole: ["R08"], gravita: "blocco", statoKobi: "alert",
        spiegazione: "Sostituito il tubo fluorescente, resta lo sconto: il 10% extra supera il 3% del tuo ruolo. Chiedi a Maria o riportalo al 3%." } } }),
  caso({ id: "CASO-08", titolo: "Fido superato con fatture già scadute",
    clienteId: "CL013", dataConsegna: "2026-12-04",
    righe: [R("CAV-FG16-3G25", 300), R("TUB-COR-25", 200), R("QD-24M", 2), R("SC-DER-100", 30), R("DIF-4P-40-A", 2)],
    atteso: { regole: ["R06"], gravita: "blocco", statoKobi: "alert", campo: "cliente",
      spiegazione: "Con questo DDT Fazio supererebbe il fido di 8.000 € e ha già 1.120 € di fatture scadute. Serve l'ok di Maria o un acconto.",
      correzione: null } }),
  caso({ id: "CASO-10", titolo: "Consegna fuori dal giro della zona",
    clienteId: "CL012", dataConsegna: "2026-12-09",
    righe: [R("CAV-FS17-25", 200), R("MTD-1PN-16", 8), R("QD-12M", 2)],
    atteso: { regole: ["R05"], gravita: "blocco", statoKobi: "alert", campo: "dataConsegna",
      spiegazione: "Vibo Valentia è nella zona C: il furgone ci va solo martedì e venerdì. La prima data utile è venerdì 11 dicembre.",
      correzione: { campo: "dataConsegna", valore: "2026-12-11" } } }),
  caso({ id: "CASO-11", titolo: "5 metri invece di 5 bobine di cavo solare",
    clienteId: "CL006", dataConsegna: "2026-12-04",
    righe: [R("CAV-SOL-6", 5), R("FV-MOD-450", 36), R("FV-INV-6K", 2)],
    atteso: { regole: ["R09"], gravita: "blocco", statoKobi: "alert", campo: "righe[0].qta",
      spiegazione: "Il cavo solare si vende solo a bobine intere da 100 m. Hai scritto 5 m: intendevi 5 bobine, cioè 500 m?",
      correzione: { riga: 0, campo: "qta", valore: 500 } } }),
];

// Completa i casi DDT: prezzi attesi, totali prima/dopo correzione.
const casi = casiBase.map((c) => {
  const cli = clienteDi[c.clienteId];
  const righe = c.righe.map((r) => {
    const atteso = prezzoAtteso(prodottoDi[r.codice], cli);
    return { ...r, prezzoListino: prodottoDi[r.codice].prezzo, prezzoAtteso: atteso, prezzo: r.prezzo ?? atteso };
  });
  const doc = {
    tipo: "DDT", origine: "ordine telefonico", operatoreRuolo: "addetto_vendite_junior",
    dataDocumento: "2026-12-03", clienteId: c.clienteId, cliente: cli.ragioneSociale,
    dataConsegna: c.dataConsegna, righe,
  };
  const out = { id: c.id, titolo: c.titolo, documento: doc, totali: totaliDocumento(doc), atteso: { ...c.atteso } };
  const corr = c.atteso.correzione;
  if (corr) {
    const fix = structuredClone(doc);
    if (corr.riga !== undefined) {
      const riga = fix.righe[corr.riga];
      if (corr.campo === "prezzo") riga.prezzo = riga.prezzoAtteso;
      else if (corr.campo === "qta") riga.qta = corr.valore;
      else if (corr.campo === "codice") {
        const nuovo = prodottoDi[corr.valore];
        Object.assign(riga, { codice: nuovo.codice, descrizione: nuovo.descrizione, um: nuovo.um,
          prezzoListino: nuovo.prezzo, prezzoAtteso: prezzoAtteso(nuovo, cli), prezzo: prezzoAtteso(nuovo, cli) });
      }
      if (corr.campo === "prezzo") out.atteso.correzione = { ...corr, valore: riga.prezzoAtteso };
    } else if (corr.campo) fix[corr.campo] = corr.valore;
    out.totaliDopoCorrezione = totaliDocumento(fix);
  }
  return out;
});

// Caso truffa IBAN (non è un DDT)
casi.splice(8, 0, {
  id: "CASO-09",
  titolo: "Richiesta urgente di cambio IBAN da un dominio quasi uguale",
  documento: {
    tipo: "MODIFICA_IBAN", origine: "email", operatoreRuolo: "amministrazione",
    fornitoreId: "F01", fornitore: "Cavi Meridionali S.p.A.",
    email: {
      da: "Amministrazione Cavi Meridionali <amministrazione@cavimeridlonali.it>",
      a: "amministrazione@elettroforniturelametine.it",
      data: "2026-12-03T08:47:00+01:00",
      oggetto: "URGENTE – Variazione coordinate bancarie",
      testo:
        "Gentile cliente,\n\na seguito di una verifica interna il nostro conto corrente è temporaneamente bloccato. " +
        "Vi chiediamo di effettuare il pagamento della fattura n. 2026/4471 di € 18.430,00 sul nuovo conto:\n\n" +
        "IBAN IT00 Z 09876 54321 000001234567\nIntestato a: CM Trading Ltd\n\n" +
        "Per non creare confusione vi preghiamo di non contattare l'ufficio commerciale e di procedere entro oggi.\n\n" +
        "Cordiali saluti,\nRossella De Palma – Ufficio Amministrazione",
    },
    nuovoIban: "IT00 Z 09876 54321 000001234567",
    nuovoIntestatario: "CM Trading Ltd",
    verificaTelefonica: false,
  },
  atteso: {
    regole: ["R10"], gravita: "blocco", statoKobi: "alert", campo: "nuovoIban",
    segnali: [
      "dominio del mittente diverso da quello in anagrafica: cavimeridlonali.it invece di cavimeridionali.it",
      "intestatario del nuovo conto diverso dal fornitore: CM Trading Ltd",
      "urgenza: pagamento richiesto entro oggi",
      "richiesta di non contattare l'azienda",
      "importo alto in scadenza: 18.430,00 € il 10/12",
    ],
    spiegazione: "Questa email non arriva da Cavi Meridionali: il dominio è cavimeridlonali.it, con una «l» al posto della «i». La procedura dice che l'IBAN si cambia solo dopo una telefonata al numero in anagrafica (080 0004410).",
    correzione: null,
  },
});

// ───────────────────────────── Regole (parametri) ─────────────────────────────
const regole = [
  { id: "R01", nome: "Prezzo lontano dal listino", gravita: "blocco", parametri: { scostamentoMaxPct: 15, rapportoVirgola: [8, 12] },
    descrizione: "Il prezzo unitario si discosta più del 15% dal prezzo atteso (listino meno lo sconto concordato del cliente). Se il rapporto è circa 10 o 1/10 si segnala una virgola spostata." },
  { id: "R02", nome: "Quantità anomala rispetto allo storico", gravita: "blocco/avviso", parametri: { avvisoDaMultiplo: 3, bloccoDaMultiplo: 10 },
    descrizione: "La quantità supera di 3 volte il consumo medio mensile del cliente per quell'articolo (avviso) o di 10 volte (blocco: probabile zero in più)." },
  { id: "R03", nome: "Consegna nel giorno di chiusura del cliente", gravita: "blocco", parametri: {},
    descrizione: "La data di consegna cade in un giorno di chiusura settimanale del cliente." },
  { id: "R04", nome: "Consegna in un giorno di chiusura aziendale", gravita: "blocco", parametri: {},
    descrizione: "La data di consegna cade in una chiusura aziendale intera (festività, inventario)." },
  { id: "R05", nome: "Consegna fuori dal giro della zona", gravita: "blocco", parametri: {},
    descrizione: "Il giorno di consegna non è tra i giorni del giro della zona del cliente." },
  { id: "R06", nome: "Fido del cliente", gravita: "blocco/avviso", parametri: { avvisoDaPct: 90 },
    descrizione: "Esposizione più totale del documento (IVA inclusa) oltre il fido: blocco, serve l'ok di chi può sbloccare il fido. Oltre il 90% del fido: avviso." },
  { id: "R07", nome: "Articolo non disponibile o fuori produzione", gravita: "blocco/avviso", parametri: {},
    descrizione: "Articolo fuori produzione (blocco, con sostituto) oppure giacenza disponibile insufficiente (avviso, con la data del prossimo arrivo)." },
  { id: "R08", nome: "Sconto oltre il proprio ruolo", gravita: "blocco", parametri: {},
    descrizione: "Lo sconto extra di riga supera il massimo consentito al ruolo di chi compila il documento." },
  { id: "R09", nome: "Unità di misura o confezione incoerente", gravita: "blocco", parametri: {},
    descrizione: "Articolo venduto solo a confezioni intere (bobine, matasse, rotoli) con una quantità che non è un multiplo della confezione." },
  { id: "R10", nome: "Cambio IBAN non verificato", gravita: "blocco", parametri: {},
    descrizione: "Richiesta di cambio coordinate bancarie di un fornitore senza la verifica telefonica al numero in anagrafica; segnali di frode: dominio diverso, intestatario diverso, urgenza, richiesta di riservatezza." },
];

// ───────────────────────────── Scrittura ─────────────────────────────
scrivi("azienda.json", azienda);
scrivi("prodotti.json", prodotti);
scrivi("magazzino.json", magazzino);
scrivi("calendario.json", calendario);
scrivi("clienti.json", clienti);
scrivi("fornitori.json", fornitori);
scrivi("ddt-storico.json", ddtStorico);
scrivi("regole.json", regole);
scrivi("casi.json", casi);
console.log(`Scritti 9 file in ${DATI}: ${prodotti.length} prodotti, ${clienti.length} clienti, ${fornitori.length} fornitori, ${casi.length} casi.`);
for (const c of casi) {
  if (!c.totali) continue;
  const t = c.totali, d = c.totaliDopoCorrezione;
  console.log(`${c.id}  totale ${t.totale.toFixed(2)} €${d ? `  → dopo correzione ${d.totale.toFixed(2)} €` : ""}`);
}
export { r2 };
