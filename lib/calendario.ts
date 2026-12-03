// Modello del calendario consegne: per ogni giorno del mese, chiusure, zone in giro, consegne e clienti chiusi.
// Solo lato server: al componente arriva il mese già calcolato.
import "server-only";

import { calendario, clienti, ddtStorico, OGGI } from "@/lib/dati";
import type { Giorno, ZonaId } from "@/lib/dati/tipi";

const GIORNI: Giorno[] = ["dom", "lun", "mar", "mer", "gio", "ven", "sab"];

const isoDi = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export interface ConsegnaGiorno {
  mezzo: string;
  zona: ZonaId;
  ddt: { numero: string; clienteId?: string; cliente?: string; totaleIvato?: number }[];
}

export interface GiornoCalendario {
  iso: string;
  numero: number;
  giorno: Giorno;
  nelMese: boolean;
  oggi: boolean;
  passato: boolean;
  chiusura: { motivo: string; tipo: "intera" | "pomeriggio" } | null;
  /** Zone servite dal furgone quel giorno (vuoto se si è chiusi o nel fine settimana). */
  zone: ZonaId[];
  consegne: ConsegnaGiorno[];
  /** Clienti con chiusura settimanale in un giorno feriale (lunedì–venerdì). */
  clientiChiusi: { id: string; ragioneSociale: string }[];
}

export interface MeseCalendario {
  chiave: string; // "2026-12"
  titolo: string; // "dicembre 2026"
  precedente: string | null;
  successivo: string | null;
  settimane: GiornoCalendario[][];
  zone: { id: ZonaId; nome: string; comuni: string[]; giorni: Giorno[] }[];
}

/** I mesi coperti dal calendario aziendale: da quello di oggi all'ultima chiusura registrata. */
export function mesiDisponibili(): string[] {
  const date = [OGGI, ...calendario.chiusureAziendali.map((c) => c.data), ...calendario.consegneProgrammate.map((c) => c.data)];
  const mesi = [...new Set(date.map((d) => d.slice(0, 7)))].filter((m) => m >= OGGI.slice(0, 7));
  return mesi.sort();
}

export const meseDiOggi = () => OGGI.slice(0, 7);

function giornoDi(data: Date, meseIndice: number): GiornoCalendario {
  const iso = isoDi(data);
  const giorno = GIORNI[data.getDay()];
  const ch = calendario.chiusureAziendali.find((c) => c.data === iso);
  const chiusura = ch ? { motivo: ch.motivo, tipo: ch.tipo === "intera" ? ("intera" as const) : ("pomeriggio" as const) } : null;
  const feriale = giorno !== "sab" && giorno !== "dom";

  const zone = (Object.keys(calendario.zone) as ZonaId[]).filter(
    (z) => feriale && chiusura?.tipo !== "intera" && calendario.zone[z].giorni.includes(giorno),
  );

  const consegne = calendario.consegneProgrammate
    .filter((c) => c.data === iso)
    .map((c) => ({
      mezzo: c.mezzo,
      zona: c.zona,
      ddt: c.documenti.map((d) => {
        const numero = d.replace(/^DDT\s*/, "");
        const s = ddtStorico.find((x) => x.numero === numero);
        return { numero, clienteId: s?.clienteId, cliente: s?.cliente, totaleIvato: s?.totaleIvato };
      }),
    }));

  const clientiChiusi = feriale
    ? clienti.filter((c) => c.chiusuraSettimanale.includes(giorno)).map((c) => ({ id: c.id, ragioneSociale: c.ragioneSociale }))
    : [];

  return {
    iso,
    numero: data.getDate(),
    giorno,
    nelMese: data.getMonth() === meseIndice,
    oggi: iso === OGGI,
    passato: iso < OGGI,
    chiusura,
    zone,
    consegne,
    clientiChiusi,
  };
}

/** Il mese "AAAA-MM" in settimane da lunedì a domenica. null se il mese non è nel calendario aziendale. */
export function meseCalendario(chiave: string): MeseCalendario | null {
  const mesi = mesiDisponibili();
  const i = mesi.indexOf(chiave);
  if (i === -1) return null;

  const [anno, mese] = chiave.split("-").map(Number);
  const primo = new Date(anno, mese - 1, 1, 12);
  const ultimo = new Date(anno, mese, 0, 12);
  // dal lunedì della prima settimana alla domenica dell'ultima
  const inizio = new Date(primo);
  inizio.setDate(primo.getDate() - ((primo.getDay() + 6) % 7));
  const fine = new Date(ultimo);
  fine.setDate(ultimo.getDate() + ((7 - ultimo.getDay()) % 7));

  const settimane: GiornoCalendario[][] = [];
  for (const d = new Date(inizio); d <= fine; d.setDate(d.getDate() + 1)) {
    if ((d.getDay() + 6) % 7 === 0) settimane.push([]);
    settimane[settimane.length - 1].push(giornoDi(new Date(d), mese - 1));
  }

  return {
    chiave,
    titolo: primo.toLocaleDateString("it-IT", { month: "long", year: "numeric" }),
    precedente: mesi[i - 1] ?? null,
    successivo: mesi[i + 1] ?? null,
    settimane,
    zone: (Object.keys(calendario.zone) as ZonaId[]).map((id) => ({ id, ...calendario.zone[id] })),
  };
}
