// Tipi dei dati fittizi di Elettroforniture Lametine (cartella elettroforniture-lametine/dati).
// Solo tipi: si possono importare anche dai Client Component.

export type Giorno = "lun" | "mar" | "mer" | "gio" | "ven" | "sab" | "dom";
export type ZonaId = "A" | "B" | "C" | "D";
export type RuoloId =
  | "titolare"
  | "responsabile_commerciale"
  | "addetto_vendite"
  | "addetto_vendite_junior"
  | "amministrazione"
  | "magazzino"
  | "autista";

export interface Ruolo {
  etichetta: string;
  scontoExtraMaxPct: number;
  sbloccaFido: boolean;
  approvaCambioIban: boolean;
}

export interface Persona {
  id: string;
  nome: string;
  ruolo: RuoloId;
  mansione: string;
  dal: string;
  note?: string;
}

export interface Azienda {
  ragioneSociale: string;
  attivita: string;
  fondata: number;
  sede: { indirizzo: string; cap: string; citta: string; provincia: string };
  partitaIva: string;
  telefono: string;
  email: string;
  ibanAziendale: string;
  orari: { ufficio: string; banco: string; consegne: string };
  magazzino: {
    superficieMq: number;
    mezzi: { id: string; tipo: string; portataKg: number; autista: string }[];
  };
  personale: Persona[];
  ruoli: Record<RuoloId, Ruolo>;
}

export interface Attivita {
  data: string;
  tipo: string;
  oggetto: string;
  esito: string;
}

export interface Opportunita {
  id: string;
  titolo: string;
  valore: number;
  stato: string;
}

export interface Cliente {
  id: string;
  ragioneSociale: string;
  tipo: string;
  categoria: string;
  partitaIva: string;
  indirizzo: string;
  cap: string;
  citta: string;
  zona: ZonaId;
  orarioRicevimento: string;
  chiusuraSettimanale: Giorno[];
  referente: { nome: string; ruolo: string; telefono: string; email: string };
  scontoConcordatoPct: number;
  pagamento: string;
  fido: number;
  esposizione: number;
  scaduto: number;
  consumoMedioMensile: Record<string, number>;
  note: string;
  attivita: Attivita[];
  opportunita: Opportunita[];
}

export interface Confezione {
  tipo: string;
  quantita: number;
  soloIntera: boolean;
}

export type StatoProdotto = "attivo" | "fuori_produzione" | "su_ordinazione";

export interface Prodotto {
  codice: string;
  descrizione: string;
  categoria: string;
  um: "m" | "pz";
  prezzo: number;
  iva: number;
  pesoKgPerUm: number;
  fornitoreId: string;
  confezione: Confezione | null;
  stato: StatoProdotto;
  sostituto?: string;
  note: string;
}

export interface Giacenza {
  codice: string;
  giacenza: number;
  impegnato: number;
  ubicazione: string;
  inArrivo: { quantita: number; data: string } | null;
}

export interface Calendario {
  zone: Record<ZonaId, { nome: string; comuni: string[]; giorni: Giorno[] }>;
  chiusureAziendali: { data: string; motivo: string; tipo: string }[];
  consegneProgrammate: { data: string; mezzo: string; zona: ZonaId; documenti: string[] }[];
}

export interface Fornitore {
  id: string;
  ragioneSociale: string;
  categoria: string;
  citta: string;
  dominioEmail: string;
  telefonoAnagrafica: string;
  referenteAmministrativo: string;
  referenteCommerciale: string;
  iban: string;
  intestatarioConto: string;
  ibanVerificato: { data: string; modo: string; da: string };
  condizioni: string;
  prossimoPagamento: { fattura: string; importo: number; scadenza: string } | null;
}

export interface DdtStorico {
  numero: string;
  data: string;
  clienteId: string;
  cliente: string;
  totaleIvato: number;
  stato: string;
}

export interface Regola {
  id: string;
  nome: string;
  gravita: string;
  descrizione: string;
}

// ── Documenti controllati dal Guardiano ──

export interface RigaDdt {
  codice: string;
  descrizione?: string;
  qta: number;
  um?: string;
  prezzo: number;
  scontoExtraPct?: number;
}

export type Causale = "vendita" | "reso" | "conto_visione";

export interface Ddt {
  tipo: "DDT";
  numero?: string;
  causale?: Causale;
  operatoreRuolo: RuoloId;
  dataDocumento: string;
  clienteId: string;
  dataConsegna: string;
  righe: RigaDdt[];
}

export interface Email {
  id: string;
  da: string;
  a: string;
  data: string;
  oggetto: string;
  testo: string;
  letta?: boolean;
}

export interface ModificaIban {
  tipo: "MODIFICA_IBAN";
  operatoreRuolo: RuoloId;
  fornitoreId: string;
  email: Email;
  nuovoIban: string;
  nuovoIntestatario: string;
  verificaTelefonica: boolean;
}

export interface Caso {
  id: string;
  titolo: string;
  documento: (Ddt & { cliente: string; origine: string }) | (ModificaIban & { fornitore: string; origine: string });
  atteso: {
    regole: string[];
    gravita: string;
    statoKobi: string;
    campo: string | null;
    spiegazione: string;
  };
}

// ── Risposta del Guardiano (POST /api/check) ──

export type Esito = "ok" | "avviso" | "blocco";
export type StatoKobi = "happy" | "avviso" | "alert";

export interface Problema {
  regola: string;
  gravita: "avviso" | "blocco";
  /** Percorso nel documento, per esempio "righe[0].prezzo", "dataConsegna", "cliente", "nuovoIban". */
  campo: string;
  messaggio: string;
  /** Valore proposto da "Correggi", se la regola ne ha uno. */
  suggerimento: string | number | null;
  dati?: Record<string, unknown>;
}

export interface Totali {
  righe: number[];
  imponibile: number;
  iva: number;
  totale: number;
}

export interface RispostaCheck {
  esito: Esito;
  /** Contratto delle 10:15: { id, campo, messaggio } per ogni regola scattata. */
  regole: { id: string; campo: string; messaggio: string; gravita: "avviso" | "blocco" }[];
  stato: StatoKobi;
  /** Dettaglio completo, con il suggerimento per "Correggi". */
  problemi: Problema[];
  totali?: Totali;
}
