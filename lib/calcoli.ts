// Calcoli del gestionale: prezzo proposto e totali del DDT. Funzioni pure, server e client.
// Seguono la procedura «Listino, sconti e fido»: listino del mese meno lo sconto concordato, IVA 22%.
import type { Cliente, Prodotto, RigaDdt, Totali } from "@/lib/dati/tipi";

export const r2 = (x: number) => Math.round((x + Number.EPSILON) * 100) / 100;

export const ALIQUOTA_IVA = 22;

/**
 * Legge un numero scritto da una persona: "9,16", "9.16", "1.234,50", " 90 ".
 * Con la virgola, i punti sono separatori delle migliaia; senza virgola, il punto è il decimale.
 * Restituisce null se non è un numero.
 */
export function leggiNumero(testo: string): number | null {
  const t = testo.replace(/\s/g, "");
  if (t === "") return null;
  const normale = t.includes(",") ? t.replace(/\./g, "").replace(",", ".") : t;
  if (!/^\d*\.?\d*$/.test(normale) || normale === ".") return null;
  return Number(normale);
}

/** 90 → "90,00" con due decimali; 1234.5 → "1234,50" (senza separatore delle migliaia, così si rilegge senza ambiguità). */
export const scriviNumero = (n: number, decimali: number) => n.toFixed(decimali).replace(".", ",");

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
