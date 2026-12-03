// Calcoli del gestionale: prezzo proposto e totali del DDT. Funzioni pure, server e client.
// Seguono la procedura «Listino, sconti e fido»: listino del mese meno lo sconto concordato, IVA 22%.
import type { Cliente, Prodotto, RigaDdt, Totali } from "@/lib/dati/tipi";

export const r2 = (x: number) => Math.round((x + Number.EPSILON) * 100) / 100;

export const ALIQUOTA_IVA = 22;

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
