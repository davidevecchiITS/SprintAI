// Regole del Guardiano (R01–R10) per Elettroforniture Lametine S.r.l.
// Funzioni pure: nessun log, nessun salvataggio ("zero memoria").
// Le regole DECIDONO; il modello linguistico potrà solo riformulare la spiegazione.

export const r2 = (x) => Math.round((x + Number.EPSILON) * 100) / 100;
const fmtEuro = new Intl.NumberFormat("it-IT", { style: "currency", currency: "EUR", useGrouping: "always" });
const fmtNum = new Intl.NumberFormat("it-IT", { useGrouping: "always", maximumFractionDigits: 2 });
const euro = (x) => fmtEuro.format(x);
const num = (x) => fmtNum.format(x);
// "l'8 dicembre", "il 9 dicembre"
const ilGiorno = (iso) => { const d = new Date(`${iso}T12:00:00`); const g = d.getDate(); return `${[8, 11].includes(g) ? "l'" : "il "}${g} ${d.toLocaleString("it-IT", { month: "long" })}`; };
const GIORNI = ["dom", "lun", "mar", "mer", "gio", "ven", "sab"];
const GIORNI_ESTESI = { dom: "domenica", lun: "lunedì", mar: "martedì", mer: "mercoledì", gio: "giovedì", ven: "venerdì", sab: "sabato" };
const giornoDi = (iso) => GIORNI[new Date(`${iso}T12:00:00`).getDay()];
const dataEstesa = (iso) => {
  const d = new Date(`${iso}T12:00:00`);
  return `${GIORNI_ESTESI[GIORNI[d.getDay()]]} ${d.getDate()} ${d.toLocaleString("it-IT", { month: "long" })}`;
};
const aggiungiGiorni = (iso, n) => {
  const d = new Date(`${iso}T12:00:00`);
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
};

/** Prezzo atteso per riga: listino meno lo sconto concordato del cliente, arrotondato al centesimo. */
export function prezzoAtteso(prodotto, cliente) {
  return r2(prodotto.prezzo * (1 - (cliente.scontoConcordatoPct ?? 0) / 100));
}

/** Totali del documento: imponibile, IVA 22%, totale. */
export function totaliDocumento(doc) {
  const righe = (doc.righe ?? []).map((r) => r2(r.qta * r.prezzo * (1 - (r.scontoExtraPct ?? 0) / 100)));
  const imponibile = r2(righe.reduce((a, b) => a + b, 0));
  const iva = r2(imponibile * 0.22);
  return { righe, imponibile, iva, totale: r2(imponibile + iva) };
}

function chiusuraAziendale(cal, iso) {
  return cal.chiusureAziendali.find((c) => c.data === iso && c.tipo === "intera");
}

/** Prima data utile per consegnare a un cliente, a partire dal giorno dopo `daIso`. */
export function prossimaDataUtile(cliente, cal, daIso) {
  const giri = cal.zone[cliente.zona].giorni;
  for (let i = 1; i <= 21; i++) {
    const d = aggiungiGiorni(daIso, i);
    const g = giornoDi(d);
    if (giri.includes(g) && !cliente.chiusuraSettimanale.includes(g) && !chiusuraAziendale(cal, d)) return d;
  }
  return null;
}

function similiDomini(a, b) {
  // distanza di Levenshtein semplice: ≤ 2 caratteri di differenza = dominio "quasi uguale"
  const m = a.length, n = b.length;
  const dp = Array.from({ length: m + 1 }, (_, i) => [i, ...Array(n).fill(0)]);
  for (let j = 1; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++)
    for (let j = 1; j <= n; j++)
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return dp[m][n];
}

/**
 * Controlla un documento.
 * @param doc   DDT ({tipo:"DDT", clienteId, dataConsegna, operatoreRuolo, righe[]}) oppure
 *              modifica IBAN ({tipo:"MODIFICA_IBAN", fornitoreId, email, nuovoIban, nuovoIntestatario, verificaTelefonica})
 * @param dati  { azienda, prodotti, magazzino, calendario, clienti, fornitori }
 * @returns { esito: "ok"|"avviso"|"blocco", statoKobi, problemi[], totali? }
 */
export function controlla(doc, dati) {
  const problemi = [];
  const add = (p) => problemi.push(p);

  if (doc.tipo === "MODIFICA_IBAN") {
    const f = dati.fornitori.find((x) => x.id === doc.fornitoreId);
    const mittente = (doc.email?.da.match(/@([^>\s]+)/) ?? [])[1] ?? "";
    const testo = `${doc.email?.oggetto ?? ""} ${doc.email?.testo ?? ""}`.toLowerCase();
    const segnali = [];
    if (mittente && mittente !== f.dominioEmail) {
      const dist = similiDomini(mittente, f.dominioEmail);
      segnali.push(dist <= 2
        ? `dominio quasi uguale a quello vero: ${mittente} invece di ${f.dominioEmail}`
        : `dominio diverso da quello in anagrafica: ${mittente} invece di ${f.dominioEmail}`);
    }
    if (doc.nuovoIntestatario && doc.nuovoIntestatario !== f.intestatarioConto)
      segnali.push(`il nuovo conto è intestato a ${doc.nuovoIntestatario}, non a ${f.intestatarioConto}`);
    if (/urgent|entro oggi|immediat/.test(testo)) segnali.push("urgenza: pagamento richiesto subito");
    if (/non contattare|riservat|non chiamare/.test(testo)) segnali.push("chiede di non contattare l'azienda");
    if (f.prossimoPagamento) segnali.push(`importo alto in scadenza: ${euro(f.prossimoPagamento.importo)} il ${f.prossimoPagamento.scadenza.split("-").reverse().join("/")}`);
    if (!doc.verificaTelefonica || segnali.length > 1) {
      add({ regola: "R10", gravita: "blocco", campo: "nuovoIban", dati: { segnali, telefono: f.telefonoAnagrafica },
        messaggio: `Non cambiare l'IBAN di ${f.ragioneSociale} da questa email. ${segnali[0] ? segnali[0][0].toUpperCase() + segnali[0].slice(1) + "." : ""} La procedura vuole una telefonata al numero in anagrafica (${f.telefonoAnagrafica}) prima di qualsiasi modifica.`,
        suggerimento: null });
    }
    return chiudi(problemi);
  }

  // ── DDT ──
  const cli = dati.clienti.find((c) => c.id === doc.clienteId);
  const cal = dati.calendario;
  const prodottoDi = Object.fromEntries(dati.prodotti.map((p) => [p.codice, p]));
  const magDi = Object.fromEntries(dati.magazzino.map((m) => [m.codice, m]));
  const ruolo = dati.azienda.ruoli[doc.operatoreRuolo] ?? { scontoExtraMaxPct: 0 };

  doc.righe.forEach((r, i) => {
    const p = prodottoDi[r.codice];
    if (!p) {
      add({ regola: "R07", gravita: "blocco", campo: `righe[${i}].codice`, dati: { codice: r.codice },
        messaggio: `L'articolo ${r.codice} non è a listino. Controlla il codice.`, suggerimento: null });
      return;
    }
    // R07 – fuori produzione / disponibilità
    if (p.stato === "fuori_produzione") {
      const s = prodottoDi[p.sostituto];
      add({ regola: "R07", gravita: "blocco", campo: `righe[${i}].codice`, dati: { codice: p.codice, sostituto: p.sostituto },
        messaggio: `${p.descrizione}: articolo fuori produzione, non si vende più.${s ? ` Proponi ${s.descrizione} (${s.codice}).` : ""}`,
        suggerimento: p.sostituto ?? null });
    } else {
      const m = magDi[p.codice];
      const disponibile = m ? m.giacenza - m.impegnato : 0;
      if (r.qta > disponibile) {
        add({ regola: "R07", gravita: "avviso", campo: `righe[${i}].qta`, dati: { disponibile, inArrivo: m?.inArrivo },
          messaggio: `${p.descrizione}: disponibili ${num(disponibile)} ${p.um}, richiesti ${num(r.qta)}.${m?.inArrivo ? ` Prossimo arrivo: ${num(m.inArrivo.quantita)} ${p.um} il ${m.inArrivo.data.split("-").reverse().join("/")}.` : ""}`,
          suggerimento: null });
      }
      // R01 – prezzo
      const atteso = prezzoAtteso(p, cli);
      const scost = Math.abs(r.prezzo - atteso) / atteso;
      if (scost > 0.15) {
        const rapp = atteso / r.prezzo;
        const virgola = (rapp >= 8 && rapp <= 12) || (rapp >= 1 / 12 && rapp <= 1 / 8);
        add({ regola: "R01", gravita: "blocco", campo: `righe[${i}].prezzo`, dati: { atteso, inserito: r.prezzo, listino: p.prezzo, sconto: cli.scontoConcordatoPct },
          messaggio: `${p.descrizione}: per ${cli.ragioneSociale} costa ${euro(atteso)} (listino ${euro(p.prezzo)} meno il ${cli.scontoConcordatoPct}% concordato). Hai scritto ${euro(r.prezzo)}${virgola ? ": sembra una virgola spostata" : ""}.`,
          suggerimento: atteso });
      }
    }
    // R02 – quantità rispetto allo storico
    const media = cli.consumoMedioMensile?.[r.codice];
    if (media) {
      const molt = r.qta / media;
      if (molt >= 10)
        add({ regola: "R02", gravita: "blocco", campo: `righe[${i}].qta`, dati: { media, inserito: r.qta },
          messaggio: `${cli.ragioneSociale} prende di solito circa ${num(media)} ${p.um} di ${p.descrizione} al mese. ${num(r.qta)} ${p.um} sono ${Math.round(molt)} volte tanto: c'è uno zero in più?`,
          suggerimento: Math.round(r.qta / 10) });
      else if (molt > 3)
        add({ regola: "R02", gravita: "avviso", campo: `righe[${i}].qta`, dati: { media, inserito: r.qta },
          messaggio: `${num(r.qta)} ${p.um} sono più del triplo della media mensile di ${cli.ragioneSociale} (${num(media)} ${p.um}). Va bene così?`,
          suggerimento: null });
    }
    // R08 – sconto oltre il ruolo
    if ((r.scontoExtraPct ?? 0) > ruolo.scontoExtraMaxPct)
      add({ regola: "R08", gravita: "blocco", campo: `righe[${i}].scontoExtraPct`, dati: { inserito: r.scontoExtraPct, max: ruolo.scontoExtraMaxPct },
        messaggio: `Sconto extra del ${r.scontoExtraPct}% su ${p.descrizione}: il tuo ruolo può concedere al massimo il ${ruolo.scontoExtraMaxPct}%. Serve l'ok della responsabile commerciale.`,
        suggerimento: ruolo.scontoExtraMaxPct });
    // R09 – unità di misura / confezione
    if (r.um && r.um !== p.um)
      add({ regola: "R09", gravita: "blocco", campo: `righe[${i}].um`, dati: { inserito: r.um, corretto: p.um },
        messaggio: `${p.descrizione} si registra in ${p.um}, non in ${r.um}.`, suggerimento: p.um });
    else if (p.confezione?.soloIntera && r.qta % p.confezione.quantita !== 0) {
      const sugg = r.qta < p.confezione.quantita ? r.qta * p.confezione.quantita : Math.ceil(r.qta / p.confezione.quantita) * p.confezione.quantita;
      add({ regola: "R09", gravita: "blocco", campo: `righe[${i}].qta`, dati: { confezione: p.confezione, inserito: r.qta },
        messaggio: r.qta < p.confezione.quantita
          ? `${p.descrizione} si vende solo a ${p.confezione.tipo === "bobina" ? "bobine" : p.confezione.tipo === "matassa" ? "matasse" : "rotoli"} intere da ${p.confezione.quantita} ${p.um}. Hai scritto ${num(r.qta)} ${p.um}: intendevi ${num(r.qta)} ${p.confezione.tipo === "bobina" ? "bobine" : p.confezione.tipo === "matassa" ? "matasse" : "rotoli"}, cioè ${num(sugg)} ${p.um}?`
          : `${p.descrizione} si vende a confezioni intere da ${p.confezione.quantita} ${p.um}: ${num(r.qta)} non è un multiplo. Arrotonda a ${num(sugg)} ${p.um}.`,
        suggerimento: sugg });
    }
  });

  // Date di consegna: R03, R04, R05
  const g = giornoDi(doc.dataConsegna);
  const utile = prossimaDataUtile(cli, cal, doc.dataConsegna);
  const proposta = utile ? ` La prima data utile è ${dataEstesa(utile)}.` : "";
  if (cli.chiusuraSettimanale.includes(g)) {
    const chiusaDopo = chiusuraAziendale(cal, aggiungiGiorni(doc.dataConsegna, 1));
    add({ regola: "R03", gravita: "blocco", campo: "dataConsegna", dati: { giorno: g, utile },
      messaggio: `${cli.ragioneSociale} è chiusa di ${GIORNI_ESTESI[g]}.${chiusaDopo ? ` ${dataEstesa(chiusaDopo.data)[0].toUpperCase() + dataEstesa(chiusaDopo.data).slice(1)} siamo chiusi noi (${chiusaDopo.motivo.split(":")[0]}).` : ""}${proposta}`,
      suggerimento: utile });
  }
  const ca = chiusuraAziendale(cal, doc.dataConsegna);
  if (ca)
    add({ regola: "R04", gravita: "blocco", campo: "dataConsegna", dati: { chiusura: ca, utile },
      messaggio: `${ilGiorno(doc.dataConsegna)[0].toUpperCase() + ilGiorno(doc.dataConsegna).slice(1)} siamo chiusi: ${ca.motivo.split(":")[0]}.${proposta}`,
      suggerimento: utile });
  const zona = cal.zone[cli.zona];
  if (!zona.giorni.includes(g) && !cli.chiusuraSettimanale.includes(g))
    add({ regola: "R05", gravita: "blocco", campo: "dataConsegna", dati: { zona: cli.zona, giorni: zona.giorni, utile },
      messaggio: `${cli.citta} è nella zona ${cli.zona} (${zona.nome}): il furgone ci va solo ${zona.giorni.map((x) => GIORNI_ESTESI[x]).join(" e ")}.${proposta}`,
      suggerimento: utile });

  // R06 – fido
  const tot = totaliDocumento(doc);
  const dopo = cli.esposizione + tot.totale;
  const quota = dopo / cli.fido;
  const scad = cli.scaduto ? ` e ha già ${euro(cli.scaduto)} di fatture scadute` : "";
  if (dopo > cli.fido)
    add({ regola: "R06", gravita: "blocco", campo: "cliente", dati: { fido: cli.fido, esposizione: cli.esposizione, documento: tot.totale, dopo },
      messaggio: `Con questo DDT ${cli.ragioneSociale} arriverebbe a ${euro(dopo)} su un fido di ${euro(cli.fido)}${scad}. Serve l'ok della responsabile commerciale o un acconto.`,
      suggerimento: null });
  else if (quota > 0.9)
    add({ regola: "R06", gravita: "avviso", campo: "cliente", dati: { fido: cli.fido, esposizione: cli.esposizione, documento: tot.totale, dopo },
      messaggio: `Con questo DDT ${cli.ragioneSociale} arriva al ${Math.round(quota * 100)}% del fido (${euro(dopo)} su ${euro(cli.fido)}). Si può confermare, ma avvisa la responsabile commerciale.`,
      suggerimento: null });

  return chiudi(problemi, tot);
}

function chiudi(problemi, totali) {
  const esito = problemi.some((p) => p.gravita === "blocco") ? "blocco" : problemi.length ? "avviso" : "ok";
  const statoKobi = esito === "blocco" ? "alert" : esito === "avviso" ? "avviso" : "happy";
  return { esito, statoKobi, problemi, ...(totali ? { totali } : {}) };
}
