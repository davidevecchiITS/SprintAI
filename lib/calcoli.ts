// Calcoli del gestionale: prezzo proposto e totali del DDT. Funzioni pure, server e client.
// Seguono la procedura «Listino, sconti e fido»: listino del mese meno lo sconto concordato, IVA 22%.
import type { Cliente, Prodotto, RigaDdt, Totali } from "@/lib/dati/tipi";

export const r2 = (x: number) => Math.round((x + Number.EPSILON) * 100) / 100;

export const ALIQUOTA_IVA = 22;

/** Parte intera con il punto delle migliaia a gruppi di tre: "1.000", "12.500", "1.000.000". */
const MIGLIAIA = /^[1-9]\d{0,2}(\.\d{3})+$/;

/**
 * Legge un numero scritto all'italiana, come vuole il gestionale:
 * - la virgola separa i decimali: "9,16", ",5";
 * - il punto separa solo le migliaia, a gruppi di tre: "1.000" è mille, "1.234,50" è milleduecentotrentaquattro e cinquanta;
 * - il punto messo altrove ("9.16", "1.5", "0.500") non è un numero: chi lo scrive vede l'errore e mette la virgola.
 * Restituisce null se il testo non è un numero. È la regola unica: il Guardiano legge le caselle con questa stessa funzione.
 */
export function leggiNumero(testo: string): number | null {
  const t = testo.replace(/\s/g, "");
  if (t === "") return null;
  const [intera, decimali = "", ...altro] = t.split(",");
  if (altro.length > 0) return null;
  const cifre = MIGLIAIA.test(intera) ? intera.replace(/\./g, "") : intera;
  if (!/^\d*$/.test(cifre) || !/^\d*$/.test(decimali) || (cifre === "" && decimali === "")) return null;
  return Number(`${cifre || "0"}.${decimali || "0"}`);
}

/** C'è un punto dove andrebbe la virgola ("9.16"): serve per dire alla persona cosa correggere. */
export const puntoAlPostoDellaVirgola = (testo: string) => testo.includes(".") && leggiNumero(testo) === null;

const formatiCasella = new Map<number | undefined, Intl.NumberFormat>();

/**
 * Scrive un numero in una casella all'italiana, come leggiNumero lo rilegge:
 * 90 → "90,00" (con 2 decimali), 1500 → "1.500", 1234.5 → "1.234,50", 2.5 → "2,5".
 */
export function scriviNumero(n: number, decimali?: number): string {
  let f = formatiCasella.get(decimali);
  if (!f) {
    f = new Intl.NumberFormat("it-IT", {
      useGrouping: "always",
      minimumFractionDigits: decimali ?? 0,
      maximumFractionDigits: decimali ?? 10,
    });
    formatiCasella.set(decimali, f);
  }
  return f.format(n);
}

/** Prezzo proposto per riga: listino meno lo sconto concordato del cliente. */
export const prezzoProposto = (p: Pick<Prodotto, "prezzo">, c: Pick<Cliente, "scontoConcordatoPct"> | undefined) =>
  r2(p.prezzo * (1 - (c?.scontoConcordatoPct ?? 0) / 100));

export const importoRiga = (r: Pick<RigaDdt, "qta" | "prezzo" | "scontoExtraPct">) =>
  r2((r.qta || 0) * (r.prezzo || 0) * (1 - (r.scontoExtraPct ?? 0) / 100));

export function totaliDocumento(righe: RigaDdt[]): Totali {
  const importi = righe.map(importoRiga);
  const imponibile = r2(importi.reduce((a, b) => a + b, 0));
  const iva = r2((imponibile * ALIQUOTA_IVA) / 100);
  return { righe: importi, imponibile, iva, totale: r2(imponibile + iva) };
}
