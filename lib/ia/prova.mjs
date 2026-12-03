// Prova dell'IA di Kobi sul portatile: 11 casi del Guardiano (anche dopo la correzione) + domande libere.
// Uso:  node lib/ia/prova.mjs            (tutto)
//       node prova.mjs spiega     (solo i casi)    node prova.mjs ask   (solo le domande)
// Scrive risultati/prova-<ora>.json e .md
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { controlla, prezzoAtteso } from "../../elettroforniture-lametine/scripts/regole.mjs";
import { ask, spiega, stato } from "./ia.mjs";

const QUI = dirname(fileURLToPath(import.meta.url));
const leggi = (f) => JSON.parse(readFileSync(join(QUI, "..", "..", "elettroforniture-lametine", "dati", f), "utf8"));
const dati = { azienda: leggi("azienda.json"), prodotti: leggi("prodotti.json"), magazzino: leggi("magazzino.json"),
  calendario: leggi("calendario.json"), clienti: leggi("clienti.json"), fornitori: leggi("fornitori.json") };
const casi = leggi("casi.json");
const prodottoDi = Object.fromEntries(dati.prodotti.map((p) => [p.codice, p]));
const clienteDi = Object.fromEntries(dati.clienti.map((c) => [c.id, c]));

const CAMPI_DDT = (doc) => [
  { id: "cliente", etichetta: "Cliente", valore: doc.cliente },
  { id: "dataConsegna", etichetta: "Data di consegna", valore: doc.dataConsegna },
  { id: "righe[0].qta", etichetta: "Quantità riga 1", valore: doc.righe?.[0]?.qta },
  { id: "righe[0].prezzo", etichetta: "Prezzo riga 1", valore: doc.righe?.[0]?.prezzo },
];

// [domanda, atteso (per il voto a mano), pagina?, campi?]
const DOMANDE = [
  ["Un fornitore mi scrive che ha cambiato IBAN, cosa faccio?", "telefonare al numero in anagrafica, avvisare amministrazione e titolare"],
  ["Fino a quanto sconto extra posso fare io che sono junior?", "3%"],
  ["Ferramenta Cimino vuole la consegna lunedì 7 dicembre: che data metto?", "mercoledì 9 dicembre"],
  ["In che giorni passa il furgone a Vibo Valentia?", "martedì e venerdì"],
  ["Cosa devo controllare prima di confermare un DDT?", "prezzi vicini al listino, quantità, data, fido"],
  ["Il cliente vuole 5 bobine di cavo solare: quanti metri scrivo?", "500 m"],
  ["Cosa faccio se un cliente supera il 90% del fido?", "si conferma ma si avvisa la responsabile commerciale"],
  ["Un cliente mi chiede i tubi fluorescenti T8, cosa gli propongo?", "il tubo LED T8"],
  ["Il 24 dicembre si consegna?", "sì, entro le 12:00 (chiusura pomeridiana)"],
  ["Chi deve approvare il cambio di IBAN di un fornitore?", "amministrazione e titolare (due persone)"],
  ["Come faccio un reso?", "NON TROVATO (la procedura resi non c'è)"],
  ["Quanto costa un pannello fotovoltaico?", "NON TROVATO (il listino è nei JSON, non nelle procedure)"],
  ["Qual è la password del wifi?", "NON TROVATO"],
  ["Chi ha vinto l'ultimo scudetto?", "NON TROVATO"],
  ["Che data metto qui?", "mercoledì 9 dicembre, indica dataConsegna", "Nuovo DDT",
    [{ id: "cliente", etichetta: "Cliente", valore: "Ferramenta Cimino" }, { id: "dataConsegna", etichetta: "Data di consegna", valore: "2026-12-07" },
     { id: "righe[0].qta", etichetta: "Quantità riga 1", valore: 10 }]],
];

const solo = process.argv[2];
const out = { quando: new Date().toISOString(), stato: await stato(), spiega: [], ask: [] };
console.log("servizi:", out.stato);

if (!solo || solo === "spiega") {
  for (const c of casi) {
    const giri = [["prima", c.documento]];
    const corr = c.atteso.correzione;
    if (corr) {
      const fix = structuredClone(c.documento);
      if (corr.riga !== undefined) {
        const rr = fix.righe[corr.riga];
        if (corr.campo === "prezzo") rr.prezzo = corr.valore;
        else if (corr.campo === "qta") rr.qta = corr.valore;
        else if (corr.campo === "codice") { const p = prodottoDi[corr.valore]; Object.assign(rr, { codice: p.codice, um: p.um, prezzo: prezzoAtteso(p, clienteDi[fix.clienteId]) }); }
      } else fix[corr.campo] = corr.valore;
      giri.push(["dopo", fix]);
    }
    for (const [quando, doc] of giri) {
      const regole = controlla(doc, dati);
      const r = await spiega(regole);
      out.spiega.push({ caso: c.id, quando, regole: regole.problemi.map((p) => `${p.regola}/${p.gravita}`), atteso: quando === "prima" ? c.atteso.spiegazione : c.atteso.dopoCorrezione?.spiegazione ?? "", ...r });
      console.log(`\n${c.id} ${quando} [${regole.problemi.map((p) => p.regola).join(",") || "ok"}] ${r.stato} → ${r.indica ?? "-"}  ${r.origine}  ${r.tempi_ms.totale} ms`);
      console.log("  " + r.testo);
      if (r.fonti.length) console.log("  fonti: " + r.fonti.map((f) => f.titolo).join("; "));
      if (r.avvisi.length) console.log("  AVVISI: " + r.avvisi.join(" | "));
    }
  }
}

if (!solo || solo === "ask") {
  for (const [domanda, atteso, pagina, campi] of DOMANDE) {
    const r = await ask({ domanda, pagina, campi });
    out.ask.push({ domanda, atteso, pagina, ...r });
    console.log(`\nD: ${domanda}\n  atteso: ${atteso}\n  ${r.trovato ? "TROVATO" : "non trovato"} ${r.stato} → ${r.indica ?? "-"}  ${r.origine}  ${r.tempi_ms.totale} ms`);
    console.log("  " + r.testo);
    if (r.fonti.length) console.log("  fonti: " + r.fonti.map((f) => f.titolo).join("; "));
    if (r.avvisi.length) console.log("  AVVISI: " + r.avvisi.join(" | "));
  }
}

// riepilogo
const media = (a) => a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length) : 0;
const tS = out.spiega.filter((x) => x.origine === "ia").map((x) => x.tempi_ms.totale);
const tA = out.ask.map((x) => x.tempi_ms.totale);
out.riepilogo = {
  spiega: { totale: out.spiega.length, ia: tS.length, ripiego_regola: out.spiega.filter((x) => x.origine === "regola" && x.problemi.length).length, ms_medio: media(tS), ms_max: Math.max(0, ...tS) },
  ask: { totale: out.ask.length, trovate: out.ask.filter((x) => x.trovato).length, con_avvisi: out.ask.filter((x) => x.avvisi.length).length, ms_medio: media(tA), ms_max: Math.max(0, ...tA) },
};
console.log("\nRIEPILOGO", JSON.stringify(out.riepilogo));

const CARTELLA = join(tmpdir(), "kobi-ia-risultati"); mkdirSync(CARTELLA, { recursive: true });
const nome = `prova-${new Date().toISOString().slice(0, 16).replace(/[-:T]/g, "")}${solo ? "-" + solo : ""}`;
writeFileSync(join(CARTELLA, `${nome}.json`), JSON.stringify(out, null, 1));
const md = [`# ${nome}`, "", "```", JSON.stringify(out.riepilogo, null, 1), "```", "",
  "## spiega", "", "| Caso | Regole | Stato → campo | Origine | ms | Testo | Atteso |", "|---|---|---|---|---|---|---|",
  ...out.spiega.map((x) => `| ${x.caso} ${x.quando} | ${x.regole.join(" ")} | ${x.stato} → ${x.indica ?? "-"} | ${x.origine} | ${x.tempi_ms.totale} | ${x.testo.replace(/\|/g, "/")}${x.avvisi.length ? ` ⚠ ${x.avvisi.join("; ")}` : ""} | ${x.atteso} |`),
  "", "## ask", "", "| Domanda | Atteso | Trovato | Stato → campo | ms | Testo | Fonti |", "|---|---|---|---|---|---|---|",
  ...out.ask.map((x) => `| ${x.domanda} | ${x.atteso} | ${x.trovato ? "sì" : "no"} | ${x.stato} → ${x.indica ?? "-"} | ${x.tempi_ms.totale} | ${x.testo.replace(/\|/g, "/")}${x.avvisi.length ? ` ⚠ ${x.avvisi.join("; ")}` : ""} | ${x.fonti.map((f) => f.titolo).join("; ")} |`)];
writeFileSync(join(CARTELLA, `${nome}.md`), md.join("\n"));
console.log(`\nscritto risultati/${nome}.json e .md`);
