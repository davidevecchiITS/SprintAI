// Verifica i casi del Guardiano: per ogni caso applica R01–R10 e confronta con l'esito atteso.
// Uso: node scripts/verifica.mjs   (esce con codice 1 se qualcosa non torna)

import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { controlla, totaliDocumento, prezzoAtteso } from "./regole.mjs";

const DATI = join(dirname(fileURLToPath(import.meta.url)), "..", "dati");
const leggi = (f) => JSON.parse(readFileSync(join(DATI, f), "utf8"));
const dati = {
  azienda: leggi("azienda.json"), prodotti: leggi("prodotti.json"), magazzino: leggi("magazzino.json"),
  calendario: leggi("calendario.json"), clienti: leggi("clienti.json"), fornitori: leggi("fornitori.json"),
};
const casi = leggi("casi.json");
const prodottoDi = Object.fromEntries(dati.prodotti.map((p) => [p.codice, p]));
const clienteDi = Object.fromEntries(dati.clienti.map((c) => [c.id, c]));

const uguali = (a, b) => JSON.stringify([...a].sort()) === JSON.stringify([...b].sort());
let errori = 0;
const riga = (...c) => console.log(c.map((x, i) => String(x).padEnd([9, 6, 15, 8, 10, 60][i] ?? 0)).join(" "));

riga("CASO", "OK?", "REGOLE", "ESITO", "KOBI", "MESSAGGIO (prima parte)");
for (const c of casi) {
  const r = controlla(c.documento, dati);
  const trovate = [...new Set(r.problemi.map((p) => p.regola))];
  const attese = c.atteso.regole;
  let ok = uguali(trovate, attese) && r.esito === c.atteso.gravita && r.statoKobi === c.atteso.statoKobi;
  if (c.totali) {
    const t = totaliDocumento(c.documento);
    if (t.totale !== c.totali.totale) ok = false;
  }
  riga(c.id, ok ? "sì" : "NO", trovate.join(",") || "—", r.esito, r.statoKobi, (r.problemi[0]?.messaggio ?? "nessun problema").slice(0, 110));
  if (!ok) { errori++; console.log("   atteso:", attese, c.atteso.gravita, c.atteso.statoKobi, "\n   trovato:", JSON.stringify(r.problemi.map((p) => [p.regola, p.gravita]))); }

  // dopo la correzione proposta
  const corr = c.atteso.correzione;
  if (corr) {
    const fix = structuredClone(c.documento);
    if (corr.riga !== undefined) {
      const rr = fix.righe[corr.riga];
      if (corr.campo === "prezzo") rr.prezzo = corr.valore;
      else if (corr.campo === "qta") rr.qta = corr.valore;
      else if (corr.campo === "codice") {
        const p = prodottoDi[corr.valore];
        Object.assign(rr, { codice: p.codice, um: p.um, prezzo: prezzoAtteso(p, clienteDi[fix.clienteId]) });
      }
    } else fix[corr.campo] = corr.valore;
    const r2 = controlla(fix, dati);
    const dopo = c.atteso.dopoCorrezione ?? { regole: [], gravita: "ok", statoKobi: "happy" };
    const trov2 = [...new Set(r2.problemi.map((p) => p.regola))];
    const ok2 = uguali(trov2, dopo.regole) && r2.esito === dopo.gravita && r2.statoKobi === dopo.statoKobi;
    riga("  ↳ dopo", ok2 ? "sì" : "NO", trov2.join(",") || "—", r2.esito, r2.statoKobi, (r2.problemi[0]?.messaggio ?? "nessun problema").slice(0, 110));
    if (!ok2) { errori++; console.log("   atteso dopo:", dopo, "\n   trovato:", JSON.stringify(r2.problemi.map((p) => [p.regola, p.gravita]))); }
    if (c.totaliDopoCorrezione && totaliDocumento(fix).totale !== c.totaliDopoCorrezione.totale) {
      errori++; console.log("   totale dopo la correzione non coincide");
    }
  }
}
console.log(errori ? `\n${errori} controlli NON superati.` : `\nTutti i ${casi.length} casi si comportano come previsto.`);
process.exit(errori ? 1 : 0);
