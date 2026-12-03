// Accesso ai dati fittizi di Elettroforniture Lametine.
// Solo lato server: i Client Component ricevono via props quello che serve.
// "Zero memoria": i dati si leggono e basta, niente database e niente log.
import "server-only";

import aziendaJson from "@/elettroforniture-lametine/dati/azienda.json";
import calendarioJson from "@/elettroforniture-lametine/dati/calendario.json";
import casiJson from "@/elettroforniture-lametine/dati/casi.json";
import clientiJson from "@/elettroforniture-lametine/dati/clienti.json";
import ddtStoricoJson from "@/elettroforniture-lametine/dati/ddt-storico.json";
import fornitoriJson from "@/elettroforniture-lametine/dati/fornitori.json";
import magazzinoJson from "@/elettroforniture-lametine/dati/magazzino.json";
import prodottiJson from "@/elettroforniture-lametine/dati/prodotti.json";
import regoleJson from "@/elettroforniture-lametine/dati/regole.json";

import type {
  Azienda,
  Calendario,
  Caso,
  Cliente,
  DdtStorico,
  Email,
  Fornitore,
  Giacenza,
  ModificaIban,
  Prodotto,
  Regola,
} from "./tipi";

export const azienda = aziendaJson as unknown as Azienda;
export const calendario = calendarioJson as unknown as Calendario;
export const clienti = clientiJson as unknown as Cliente[];
export const prodotti = prodottiJson as unknown as Prodotto[];
export const magazzino = magazzinoJson as unknown as Giacenza[];
export const fornitori = fornitoriJson as unknown as Fornitore[];
export const ddtStorico = ddtStoricoJson as DdtStorico[];
export const regole = regoleJson as Regola[];
export const casi = casiJson as unknown as Caso[];

/** Oggi, nella storia della demo: giovedì 3 dicembre 2026. */
export const OGGI = "2026-12-03";

/** Chi usa il gestionale nella demo: compare solo il ruolo, mai il nome. */
export const OPERATORE_RUOLO = "addetto_vendite_junior" as const;

export const cliente = (id: string) => clienti.find((c) => c.id === id);
export const prodotto = (codice: string) => prodotti.find((p) => p.codice === codice);
export const giacenza = (codice: string) => magazzino.find((m) => m.codice === codice);
export const fornitore = (id: string) => fornitori.find((f) => f.id === id);
export const ddtDelCliente = (id: string) => ddtStorico.filter((d) => d.clienteId === id);

/** Tutto quello che serve al Guardiano per controllare un documento. */
export const datiGuardiano = { azienda, prodotti, magazzino, calendario, clienti, fornitori };

/** Prossimo numero di DDT della serie 2026. */
export function prossimoNumeroDdt() {
  const ultimo = Math.max(...ddtStorico.map((d) => Number(d.numero.split("/")[1])));
  return `2026/${ultimo + 1}`;
}

// ── Posta ──
// L'email truffa viene dal CASO-09; le altre due sono email normali, fittizie anche loro.
const casoIban = casi.find((c) => c.documento.tipo === "MODIFICA_IBAN");
const richiestaIban = casoIban?.documento as ModificaIban | undefined;

export const posta: (Email & { richiestaIban?: ModificaIban })[] = [
  ...(richiestaIban
    ? [{ ...richiestaIban.email, id: "email-iban", letta: false, richiestaIban }]
    : []),
  {
    id: "email-mazzei",
    da: "Ufficio acquisti Edil Costruzioni Mazzei <acquisti@edilmazzei.it>",
    a: "vendite@elettroforniturelametine.it",
    data: "2026-12-03T08:12:00+01:00",
    oggetto: "Conferma consegna cantiere via dei Mille",
    testo:
      "Buongiorno,\n\nvi confermiamo che domani, venerdì 4 dicembre, il cantiere di via dei Mille è aperto dalle 7:30. Il materiale si scarica al cancello principale.\n\nGrazie,\nUfficio acquisti – Edil Costruzioni Mazzei",
    letta: false,
  },
  {
    id: "email-emiliani",
    da: "Componenti Elettrici Emiliani <commerciale@componentiemiliani.it>",
    a: "acquisti@elettroforniturelametine.it",
    data: "2026-12-02T16:40:00+01:00",
    oggetto: "Listino gennaio 2027",
    testo:
      "Gentili clienti,\n\nin allegato troverete a breve il listino in vigore dal 1° gennaio 2027. Le condizioni di pagamento restano invariate.\n\nCordiali saluti,\nDavide Bertolini – Ufficio commerciale",
    letta: true,
  },
];

export const email = (id: string) => posta.find((e) => e.id === id);
