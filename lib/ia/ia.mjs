// lib/ia/ia.mjs — l'IA di Kobi per Elettroforniture Lametine S.r.l.
//   ask()    → POST /api/ask     "Chiedi a Maria": domande libere sulle procedure (RAG locale)
//   spiega() → POST /api/spiega  il Guardiano: le regole hanno trovato un problema, l'IA lo spiega
//   stato()  → GET  /api/stato   i servizi rispondono?
//
// Principio: le regole decidono (esito, stato della mascotte, campo, numeri), l'IA sceglie le parole e cita la
// procedura. Se l'IA scrive un numero che non c'è né nel messaggio della regola né nei passaggi, si usa il
// messaggio della regola così com'è.
//
// Nessuna dipendenza (Node 18+, fetch). Zero memoria: niente log, niente salvataggi.
// Motore scelto con KOBI_MOTORE: "locale" (llama-server + kit.py servi) oppure "finta" (risposte pronte, per chi
// sviluppa senza il portatile della demo). Stesso formato di risposta per tutti e due.

const env = (k, d) => (typeof process !== "undefined" && process.env?.[k]) || d;
const CFG = {
  motore: () => env("KOBI_MOTORE", "locale"),
  // le raccolte del RAG, un kit.py servi ciascuna (vuoto o "no" = non usata)
  raccolte: () => [
    { tipo: "procedura", url: env("KOBI_KIT_URL", "http://127.0.0.1:8200") },            // progetti\kobi
    { tipo: "manuale", url: env("KOBI_KIT_MANUALE_URL", "http://127.0.0.1:8201") },      // progetti\kobi-manuale
    { tipo: "progetto", url: env("KOBI_KIT_PROGETTO_URL", "http://127.0.0.1:8202") },    // progetti\kobi-progetto (STRUMENTI.txt)
  ].filter((r) => r.url && r.url !== "no"),
  llm: () => env("KOBI_LLM_URL", "http://127.0.0.1:8123/v1"),       // llama-server con Ministral 3 8B
  oggi: () => env("KOBI_OGGI", new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Rome" }).format(new Date())),
  sogliaRerank: -6,   // i pezzi meno pertinenti di così non arrivano all'LLM
  maxPezzi: 3,   // 3 pezzi: con le schede del manuale (circa 1.500 caratteri) 4 portavano la risposta oltre i 10 s
  timeoutMs: 40000,
};

// Stati della mascotte che il modulo restituisce (da allineare con il componente Mascotte).
export const STATI = ["parla", "felice", "allerta", "avviso"];
const DA_REGOLE = { alert: "allerta", avviso: "avviso", happy: "felice" };   // statoKobi di regole.mjs → stato

const TITOLI = {
  "01-procedura-ddt.md": "Procedura DDT (versione 4)",
  "02-listino-sconti-fido.md": "Listino, sconti e fido",
  "03-giri-consegna-e-chiusure.md": "Giri di consegna e chiusure",
  "04-sicurezza-pagamenti-cambio-iban.md": "Sicurezza dei pagamenti: cambio IBAN (versione 2)",
  "05-unita-di-misura-e-confezioni.md": "Unità di misura e confezioni",
  "06-consigli-di-maria.md": "I consigli di Maria",
};
// La procedura di riferimento di ogni regola: serve quando l'IA non è disponibile o non sceglie una fonte.
const PROCEDURA_DI = {
  R01: "02-listino-sconti-fido.md", R02: "06-consigli-di-maria.md", R03: "03-giri-consegna-e-chiusure.md",
  R04: "03-giri-consegna-e-chiusure.md", R05: "03-giri-consegna-e-chiusure.md", R06: "02-listino-sconti-fido.md",
  R07: "06-consigli-di-maria.md", R08: "02-listino-sconti-fido.md", R09: "05-unita-di-misura-e-confezioni.md",
  R10: "04-sicurezza-pagamenti-cambio-iban.md",
};
const titolo = (file) => TITOLI[file] ?? file.replace(/^\d+-|\.(md|txt)$/g, "").replace(/-/g, " ");
// Il titolo da mostrare sotto il fumetto: procedure dalla tabella, manuale dall'intestazione, progetto dalla sezione.
function titoloDi(file, tipo, testo) {
  // il kit unisce le righe di un pezzo: i campi dell'intestazione finiscono uno dopo l'altro sulla stessa riga
  if (tipo === "manuale") {
    const t = (testo.match(/titolo:\s*(.+?)\s+(?:schermata|percorso|passi|domande|funzione):/) ?? [])[1];
    if (t) return `Manuale: ${t.trim()}`;
  }
  if (tipo === "progetto") {   // "2. I MODELLI DI INTELLIGENZA ARTIFICIALE DI KOBI Tutti i modelli..." → il titolo in maiuscolo
    const t = (testo.match(/\d+\.\s+((?:[A-ZÀÈÉÌÒÙ'’]+\s+)*[A-ZÀÈÉÌÒÙ'’]+)\b/) ?? [])[1];
    if (t) return `Scheda di Kobi: ${(t.charAt(0) + t.slice(1).toLowerCase()).replace(/\bkobi\b/g, "Kobi").replace(/\bia\b/g, "IA")}`;
  }
  return titolo(file);
}
// Gli id/name del gestionale da seguire, dall'intestazione di una scheda del manuale: passi: [menu.ddt-nuovo, cliente, ...]
function passiDi(testo) {
  // gli id possono contenere parentesi quadre ("righe[0].qta"): la lista finisce con "]" seguito dal campo successivo
  const r = (String(testo).match(/passi:\s*\[(.*?)\]\s*(?=domande:|funzione:|titolo:|schermata:|percorso:|---|$)/) ?? [])[1];
  return r ? r.split(",").map((x) => x.trim().replace(/^["']|["']$/g, "")).filter(Boolean) : [];
}
// La pagina del gestionale della scheda (schermata: /ddt/nuovo): l'app desktop la apre se il gestionale è chiuso.
// "/posta/[id]" non si apre: resta l'elenco, "/posta" (il primo passo della scheda porta da lì al resto).
function schermataDi(testo) {
  const s = (String(testo).match(/schermata:\s*(\/[^\s,]*)/) ?? [])[1];
  return s ? s.replace(/\/\[[^\]]*\].*$/, "") || "/" : null;
}

// ───────────────────────── utilità ─────────────────────────
const ms = (t0) => Math.round(performance.now() - t0);

function calendario(daIso, giorni = 14) {
  const fmt = (i) => {
    const d = new Date(`${daIso}T12:00:00Z`);
    d.setUTCDate(d.getUTCDate() + i);
    return d.toLocaleDateString("it-IT", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
  };
  const anno = daIso.slice(0, 4);
  return `Oggi è ${fmt(0)} ${anno}. Prossimi giorni: ${Array.from({ length: giorni - 1 }, (_, i) => fmt(i + 1)).join(", ")}.`;
}

// Numeri scritti in un testo, normalizzati: "2.782,94" → "2782,94", "5%" → "5".
function numeri(testo) {
  return new Set((String(testo).match(/\d[\d.,]*\d|\d/g) ?? []).map((n) => n.replace(/\.(?=\d{3}(?!\d))/g, "")));
}
function numeriInventati(testo, ...fonti) {
  const ammessi = new Set();
  for (const f of fonti) for (const n of numeri(f)) ammessi.add(n);
  return [...numeri(testo)].filter((n) => !ammessi.has(n) && !ammessi.has(n.replace(/,00$/, "")));
}

// "(passaggi 1 e 2)", "secondo il passaggio 3", "(punto 1)": i riferimenti interni al prompt non vanno nel fumetto.
const senzaRiferimenti = (t) => String(t ?? "")
  .replace(/\b(?:nei|dai|tra i)\s+(?:miei\s+)?passaggi(?:\s+forniti)?\b/gi, "nelle procedure")
  .replace(/\s*\((?:vedi\s+)?(?:i\s+)?(?:passagg[io]|punt[oi])\s*[\d\s,e]+\)/gi, "")
  .replace(/,?\s*(?:come\s+)?(?:secondo|da|nel|nei|vedi)\s+(?:il\s+|i\s+|la\s+)?(?:passagg[io]|punt[oi]|procedura)\s*[\d\s,e]*\d(?:\s+e\s+consigli?o?\s*\d+)?/gi, "")
  .replace(/\s*\((?:procedura|consigli?o?)[^()]*\d[^()]*\)/gi, "");

// Al massimo n frasi, e via le frasi che parlano dei "passaggi" (riferimenti interni al prompt).
const frasi = (t, n) => {
  const out = String(t).split(/(?<=[.!?])\s+/)
    .map((f) => f.trim()).filter((f) => f && !/passagg[io]\s*\d|procedura \d/i.test(f)).slice(0, n).join(" ");
  return out.charAt(0).toUpperCase() + out.slice(1);
};

// Il fumetto è testo semplice (e si può leggere ad alta voce): via markdown e riferimenti [n].
const pulisci = (t) => String(t ?? "").replace(/\s*\[\d+(?:\s*[,;]\s*\d+)*\]/g, "").replace(/\*\*|__|`|^#+\s*/gm, "").replace(/\s{2,}/g, " ").trim();

async function postJson(url, corpo, timeoutMs = CFG.timeoutMs) {
  const r = await fetch(url, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(corpo),
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!r.ok) throw new Error(`${url} HTTP ${r.status}: ${(await r.text()).slice(0, 200)}`);
  return r.json();
}

// ───────────────────────── ricerca (kit.py) ─────────────────────────
// Cerca in tutte le raccolte insieme; vincono i pezzi più pertinenti per il reranker (stesso modello e stessa domanda:
// i punteggi si confrontano). Una raccolta che non risponde si salta; se non risponde nessuna, è un errore.
async function cerca(domanda, { tipi } = {}) {
  const raccolte = CFG.raccolte().filter((r) => !tipi || tipi.includes(r.tipo));
  const esiti = await Promise.allSettled(raccolte.map((r) =>
    postJson(`${r.url}/api/cerca`, { domanda: domanda.slice(0, 2000) }, 20000).then((j) => (j.fonti ?? []).map((f) => ({ ...f, tipo: r.tipo })))));
  const tutte = esiti.flatMap((e) => (e.status === "fulfilled" ? e.value : []));
  const errore = esiti.find((e) => e.status === "rejected");
  if (errore && esiti.every((e) => e.status === "rejected")) throw errore.reason;
  return tutte
    .filter((f) => f.rerank === undefined || f.rerank >= CFG.sogliaRerank)
    .sort((a, b) => (b.rerank ?? 0) - (a.rerank ?? 0))
    .slice(0, CFG.maxPezzi)
    .map((f, i) => ({ n: i + 1, file: f.fonte, tipo: f.tipo, titolo: titoloDi(f.fonte, f.tipo, f.testo), testo: f.testo, rerank: f.rerank, passi: passiDi(f.testo), schermata: schermataDi(f.testo) }));
}
const passaggi = (pezzi) => pezzi.map((p) => `[${p.n}] (${p.titolo})\n${p.testo}`).join("\n\n") || "(nessun passaggio)";
const fontiUsate = (pezzi, numeri) => {
  const visti = new Set();
  return (numeri ?? []).map((n) => pezzi.find((p) => p.n === n)).filter((p) => p && !visti.has(p.file) && visti.add(p.file))
    .map((p) => ({ file: p.file, tipo: p.tipo, titolo: p.titolo, estratto: p.testo.replace(/^---[\s\S]*?---\s*/, "").slice(0, 280) }));
};

// ───────────────────────── LLM locale (llama-server, API OpenAI) ─────────────────────────
async function chatLocale(sistema, utente, schema, maxTokens = 400) {
  const j = await postJson(`${CFG.llm()}/chat/completions`, {
    model: "locale", temperature: 0.1, max_tokens: maxTokens,
    // senza questo llama-server lascia al modello testo libero ("reasoning_content") prima del JSON, e a volte
    // quel testo consuma tutti i token: risposta vuota dopo 18 s (provato il 3/12 con Ministral 3 8B, build b12930)
    reasoning_format: "none",
    messages: [{ role: "system", content: sistema }, { role: "user", content: utente }],
    response_format: { type: "json_schema", json_schema: { name: "kobi", strict: true, schema } },
  });
  const testo = j.choices?.[0]?.message?.content ?? "";
  try {
    return JSON.parse(testo.replace(/^```(?:json)?\s*|\s*```$/g, ""));
  } catch {
    throw new Error(`JSON non valido dall'LLM (finish_reason ${j.choices?.[0]?.finish_reason}, ${j.usage?.completion_tokens} token): ${JSON.stringify(testo.slice(0, 160))}…${JSON.stringify(testo.slice(-80))}`);
  }
}

// ───────────────────────── ask: "Chiedi a Maria" ─────────────────────────
const SISTEMA_ASK = `Sei Kobi, la mascotte che aiuta i nuovi assunti di Elettroforniture Lametine S.r.l. (ingrosso di materiale elettrico a Lamezia Terme) a usare il gestionale.
Persone: Maria Ferraro è la responsabile commerciale; Anna Cerra è l'amministrazione (pagamenti e solleciti); Giuseppe Villella è il magazzino.
Rispondi usando SOLO i passaggi numerati: procedure aziendali, schede del manuale del gestionale e schede su Kobi stesso (se ti chiedono chi sei, che modello usi, dove vanno i dati: rispondi in prima persona come Kobi). Non usare conoscenze esterne e non inventare.
Come scrivere "testo":
- italiano semplice, dai del tu, al massimo 3 frasi brevi;
- comincia con la risposta (per esempio la data giusta o il numero), poi il motivo;
- per i campi e le voci di menu usa il loro nome tra parentesi (per esempio "Nuovo DDT"), mai il loro id;
- niente markdown, niente elenchi, niente numeri tra parentesi quadre, non nominare i passaggi;
- per le date usa il calendario fornito per sapere che giorno della settimana è. Una data di consegna va bene solo se è un giorno di giro della zona del cliente, il cliente è aperto e l'azienda è aperta.
Come compilare gli altri campi:
- "trovato": true se i passaggi contengono la risposta; in "fonti" i numeri dei passaggi che hai usato.
- Se i passaggi non contengono la risposta: "trovato" false, "fonti" vuoto, e "testo" dice che non lo trovi nelle procedure e di chiedere a Maria Ferraro, la responsabile commerciale. Non scrivere mai che non lo trovi se poi dai la risposta.
- "indica": l'id di uno dei campi o delle voci di menu della pagina aperta. Se la domanda chiede come o dove si fa qualcosa nel gestionale e c'è una voce di menu adatta (id che inizia con "menu."), indica quella voce. Se la risposta riguarda proprio un campo, indica quel campo. Altrimenti "".
- "stato": "allerta" se la domanda riguarda un rischio (truffa, errore, fido superato), altrimenti "parla".`;

function schemaAsk(idCampi, nPezzi) {
  return {
    type: "object", additionalProperties: false,
    // l'ordine conta: il modello scrive prima la risposta e le fonti, poi decide "trovato" (al contrario a volte
    // metteva false e poi rispondeva bene, e le fonti sparivano)
    properties: {
      testo: { type: "string" },
      fonti: { type: "array", items: { type: "integer", enum: nPezzi ? Array.from({ length: nPezzi }, (_, i) => i + 1) : [1] }, maxItems: 3 },
      trovato: { type: "boolean" },
      indica: { type: "string", enum: ["", ...idCampi] },
      stato: { type: "string", enum: ["parla", "allerta"] },
    },
    required: ["testo", "fonti", "trovato", "indica", "stato"],
  };
}

function descriviPagina(pagina, campi) {
  if (!pagina && !campi.length) return "Pagina aperta: nessuna informazione.";
  const c = campi.map((x) => `${x.id}${x.etichetta ? ` (${x.etichetta})` : ""} = ${JSON.stringify(x.valore ?? "")}`).join("; ");
  return `Pagina aperta: ${pagina || "sconosciuta"}.${c ? ` Campi visibili: ${c}.` : ""}`;
}

/**
 * @param {{domanda:string, pagina?:string, campi?:{id:string, etichetta?:string, valore?:any}[]}} richiesta
 * @returns {Promise<{testo:string, trovato:boolean, fonti:{file,tipo,titolo,estratto}[], stato:string, indica:string|null, passi:string[], schermata:string|null,
 *                    origine:"ia"|"finta"|"errore", avvisi:string[], tempi_ms:object}>}
 */
export async function ask(richiesta = {}) {
  const t0 = performance.now();
  const domanda = String(richiesta.domanda ?? "").trim();
  const campi = Array.isArray(richiesta.campi) ? richiesta.campi.filter((c) => c?.id).slice(0, 30) : [];
  if (!domanda) return { testo: "Scrivimi una domanda.", trovato: false, fonti: [], stato: "parla", indica: null, origine: "errore", avvisi: [], tempi_ms: { totale: 0 } };
  if (CFG.motore() === "finta") return askFinta(domanda, t0);
  try {
    const pezzi = await cerca(domanda);
    const t1 = performance.now();
    const contesto = `${calendario(CFG.oggi())}\n${descriviPagina(richiesta.pagina, campi)}`;
    const utente = `${contesto}\n\nPassaggi delle procedure:\n${passaggi(pezzi)}\n\nDomanda: ${domanda}`;
    const r = await chatLocale(SISTEMA_ASK, utente, schemaAsk(campi.map((c) => String(c.id)), pezzi.length));
    // nel fumetto il nome del campo, non il suo id ("menu.ddt-nuovo" → "Nuovo DDT")
    let grezzo = pulisci(senzaRiferimenti(r.testo));
    for (const c of campi) if (c.etichetta) grezzo = grezzo.split(String(c.id)).join(c.etichetta);
    const testo = frasi(grezzo.replace(/\(\s*([^()]+?)\s*\)\s*\(\s*\1\s*\)/g, "($1)"), 3);
    const avvisi = [];
    const inventati = numeriInventati(testo, utente);
    if (inventati.length) avvisi.push(`numeri non presenti nei passaggi: ${inventati.join(", ")}`);
    // Navigatore: la scheda del manuale usata dà i passi (id/name veri del gestionale). Se l'IA non ha scelto un campo,
    // Kobi indica il primo passo visibile nella pagina; i passi tornano tutti, per una guida passo per passo.
    // "trovato": il testo non dice "non lo trovo" e ci sono fonti (o il modello dice di sì)
    const nonTrovato = /\bnon (?:lo |la |li |le )?trov/i.test(testo.split(/(?<=[.!?])\s/)[0] ?? "");
    const trovato = !nonTrovato && (!!r.trovato || (r.fonti ?? []).length > 0);
    const usati = trovato ? (r.fonti ?? []).map((n) => pezzi.find((p) => p.n === n)).filter(Boolean) : [];
    // la scheda del manuale: quella citata dal modello, oppure la più pertinente trovata se il reranker la dà alta
    // (il modello a volte cita solo la procedura anche quando ha letto la scheda giusta)
    const scheda = usati.find((p) => p.tipo === "manuale" && p.passi.length)
      ?? (trovato ? pezzi.find((p) => p.tipo === "manuale" && p.passi.length && (p.rerank ?? -99) >= 2) : undefined);
    const passi = scheda?.passi ?? [];
    const numeriFonti = [...(r.fonti ?? []), ...(scheda && !(r.fonti ?? []).includes(scheda.n) ? [scheda.n] : [])];
    const visibili = new Set(campi.map((c) => String(c.id)));
    const indica = r.indica || passi.find((id) => visibili.has(id)) || null;
    return {
      testo, trovato, fonti: trovato ? fontiUsate(pezzi, numeriFonti) : [],
      stato: r.stato === "allerta" ? "allerta" : "parla", indica, passi, schermata: passi.length ? scheda.schermata : null,
      origine: "ia", avvisi, tempi_ms: { ricerca: Math.round(t1 - t0), llm: ms(t1), totale: ms(t0) },
    };
  } catch (e) {
    return { testo: "In questo momento non riesco a leggere le procedure. Riprova tra poco, oppure chiedi a Maria.",
      trovato: false, fonti: [], stato: "avviso", indica: null, origine: "errore", avvisi: [String(e.message ?? e).slice(0, 300)],
      tempi_ms: { totale: ms(t0) } };
  }
}

// ───────────────────────── spiega: il Guardiano ─────────────────────────
// Il fumetto = il messaggio della regola (con tutti i numeri, deciso dal codice) + UNA frase dell'IA sul perché,
// presa dalla procedura. L'IA non scrive cifre: se ne scrive una, la sua frase si scarta.
const SISTEMA_SPIEGA = `Sei Kobi, la mascotte che aiuta i nuovi assunti di Elettroforniture Lametine S.r.l. a compilare i documenti nel gestionale.
Persone: Maria Ferraro è la responsabile commerciale; Anna Cerra è l'amministrazione (pagamenti e solleciti); Giuseppe Villella è il magazzino.
Il controllo automatico ha già trovato il problema e il collega legge già il suo messaggio. Il controllo ha sempre ragione.
Il tuo compito: scrivi in "perche" UNA sola frase, al massimo 20 parole, che aggiunge il motivo secondo la procedura aziendale e che cosa fare adesso.
- Non ripetere il messaggio del controllo e non aggiungere altri problemi.
- Non fare calcoli e non scrivere numeri nuovi. Non citare i passaggi nel testo (niente "passaggio 2").
- Italiano semplice, dai del tu, tono gentile e calmo. Niente markdown.
In "fonti" metti i numeri dei passaggi delle procedure da cui prendi il motivo.
Esempi di "perche" buoni (aggiungono il motivo, non ripetono il messaggio):
- messaggio su un prezzo con la virgola spostata → "Un prezzo sbagliato nel DDT finisce dritto in fattura: correggilo prima di confermare."
- messaggio su una consegna in un giorno di chiusura → "Se il furgone trova chiuso, la merce torna indietro e il cliente resta senza materiale."
- messaggio su un'email di cambio IBAN → "Se paghiamo su un conto falso i soldi sono persi e la fattura vera resta da pagare."`;

const schemaSpiega = (nPezzi) => ({
  type: "object", additionalProperties: false,
  properties: {
    perche: { type: "string" },
    fonti: { type: "array", items: { type: "integer", enum: nPezzi ? Array.from({ length: nPezzi }, (_, i) => i + 1) : [1] }, maxItems: 2 },
  },
  required: ["perche", "fonti"],
});

const ORDINE = { blocco: 0, avviso: 1 };
const fontiDiRegola = (problemi) => [...new Set(problemi.map((p) => PROCEDURA_DI[p.regola]).filter(Boolean))]
  .map((file) => ({ file, titolo: titolo(file), estratto: "" }));

/**
 * @param {{esito?:string, statoKobi?:string, problemi:{regola,gravita,campo,messaggio,dati?,suggerimento?}[]}} richiesta
 *        cioè il risultato di controlla(doc, dati) di regole.mjs (il documento non serve)
 * @returns {Promise<{testo, messaggio, perche, fonti, stato, indica, esito, problemi, origine:"ia"|"regola"|"finta", avvisi, tempi_ms}>}
 *   testo = messaggio (della regola, con i numeri) + perche (una frase dell'IA, senza cifre)
 */
export async function spiega(richiesta = {}) {
  const t0 = performance.now();
  const problemi = [...(richiesta.problemi ?? [])].sort((a, b) => (ORDINE[a.gravita] ?? 2) - (ORDINE[b.gravita] ?? 2));
  const esito = richiesta.esito ?? (problemi.some((p) => p.gravita === "blocco") ? "blocco" : problemi.length ? "avviso" : "ok");
  const stato = DA_REGOLE[richiesta.statoKobi] ?? (esito === "blocco" ? "allerta" : esito === "avviso" ? "avviso" : "felice");
  // il campo lo sceglie il codice, non l'IA: l'id data-kobi se il Guardiano lo aggiunge (elemento), se no il campo di regole.mjs
  const indica = problemi[0] ? (problemi[0].elemento ?? problemi[0].campo ?? null) : null;
  const base = { stato, indica, esito, problemi: problemi.map(({ regola, gravita, campo, elemento, messaggio, suggerimento }) => ({ regola, gravita, campo, elemento, messaggio, suggerimento })) };
  const testoRegole = problemi.map((p) => p.messaggio).join(" ");

  if (!problemi.length)
    return { ...base, testo: "Tutto in ordine: puoi confermare.", messaggio: "Tutto in ordine: puoi confermare.", perche: "", fonti: [], origine: "regola", avvisi: [], tempi_ms: { totale: ms(t0) } };
  if (CFG.motore() === "finta")
    return { ...base, testo: testoRegole, messaggio: testoRegole, perche: "", fonti: fontiDiRegola(problemi), origine: "finta", avvisi: [], tempi_ms: { totale: ms(t0) } };

  try {
    const pezzi = await cerca(testoRegole, { tipi: ["procedura"] });
    const t1 = performance.now();
    const elenco = problemi.map((p) => `- ${p.messaggio}`).join("\n");
    const utente = `Messaggio del controllo (il collega lo sta già leggendo):\n${elenco}\n\nPassaggi delle procedure:\n${passaggi(pezzi)}`;
    const r = await chatLocale(SISTEMA_SPIEGA, utente, schemaSpiega(pezzi.length), 150);
    const perche = pulisci(senzaRiferimenti(r.perche));
    const tempi_ms = { ricerca: Math.round(t1 - t0), llm: ms(t1), totale: ms(t0) };
    // un numero che non c'è né nel messaggio della regola né nella procedura: resta solo il messaggio della regola
    const inventati = numeriInventati(perche, testoRegole, passaggi(pezzi));
    if (!perche || inventati.length)
      return { ...base, testo: testoRegole, messaggio: testoRegole, perche: "", fonti: fontiDiRegola(problemi), origine: "regola",
        avvisi: [perche ? `frase dell'IA scartata, numeri inventati ${inventati.join(", ")}: ${perche}` : "IA vuota"], tempi_ms };
    const fonti = fontiUsate(pezzi, r.fonti);
    return { ...base, testo: `${testoRegole} ${perche}`, messaggio: testoRegole, perche,
      fonti: fonti.length ? fonti : fontiDiRegola(problemi), origine: "ia", avvisi: [], tempi_ms };
  } catch (e) {
    return { ...base, testo: testoRegole, messaggio: testoRegole, perche: "", fonti: fontiDiRegola(problemi), origine: "regola",
      avvisi: [String(e.message ?? e).slice(0, 300)], tempi_ms: { totale: ms(t0) } };
  }
}

// ───────────────────────── stato dei servizi ─────────────────────────
export async function stato() {
  const prova = async (url) => {
    try { const r = await fetch(url, { signal: AbortSignal.timeout(3000) }); return r.status; } catch { return 0; }
  };
  const raccolte = CFG.raccolte();
  const [llm, ...codici] = await Promise.all([prova(`${CFG.llm()}/models`), ...raccolte.map((r) => prova(`${r.url}/`))]);
  const ricerca = Object.fromEntries(raccolte.map((r, i) => [r.tipo, codici[i]]));
  return { motore: CFG.motore(), llm, ricerca, pronto: CFG.motore() === "finta" || (llm === 200 && ricerca.procedura === 200) };
}

// ───────────────────────── motore "finta" ─────────────────────────
const FINTE = [
  [/iban|conto|bonifico/i, "L'IBAN di un fornitore non si cambia mai per email. Telefona al numero che abbiamo in anagrafica e avvisa amministrazione e titolare.", "04-sicurezza-pagamenti-cambio-iban.md", "allerta"],
  [/scont/i, "Come addetto vendite junior puoi fare uno sconto extra fino al 3%. Oltre serve l'ok della responsabile commerciale.", "02-listino-sconti-fido.md", "parla"],
  [/fido|espos/i, "Esposizione più totale del DDT deve restare entro il fido. Oltre il 90% si conferma ma si avvisa Maria; oltre il fido serve il suo ok.", "02-listino-sconti-fido.md", "parla"],
  [/consegn|data|giro|chius/i, "La data giusta è il primo giorno di giro della zona con cliente e azienda aperti. Martedì 8 dicembre siamo chiusi.", "03-giri-consegna-e-chiusure.md", "parla"],
  [/ddt|bolla|conferm/i, "Prima di confermare controlla prezzi vicini al listino, quantità in linea con il solito, data di consegna e fido.", "01-procedura-ddt.md", "parla"],
];
function askFinta(domanda, t0) {
  const f = FINTE.find(([re]) => re.test(domanda));
  if (!f) return { testo: "Non lo trovo nelle procedure. Chiedi a Maria Ferraro, la responsabile commerciale.", trovato: false, fonti: [],
    stato: "parla", indica: null, origine: "finta", avvisi: [], tempi_ms: { totale: ms(t0) } };
  return { testo: f[1], trovato: true, fonti: [{ file: f[2], titolo: titolo(f[2]), estratto: "" }], stato: f[3], indica: null,
    origine: "finta", avvisi: [], tempi_ms: { totale: ms(t0) } };
}

// ───────────────────────── analizza: un file trascinato su Kobi ─────────────────────────
// Solo testo (email .eml/.txt, .md, .csv, .html): le foto e i PDF sono roadmap.
// Email di cambio IBAN → riconoscimento deterministico, poi la regola R10 decide e spiega() spiega.
// Altri documenti → l'IA dice in due frasi che cos'è e che cosa farne secondo le procedure.

const RE_IBAN = /\bIT\s?\d{2}(?:\s?[A-Z0-9]){23}\b/i;
const RE_HEADER = /^(?:Da|From|A|To|Oggetto|Subject|Data|Date)\s*:/mi;

function leggiEmail(testo) {
  const t = String(testo).replace(/\r\n/g, "\n");
  const header = (re) => (t.match(re) ?? [])[1]?.trim() ?? "";
  const ha = RE_HEADER.test(t);
  const inizioCorpo = t.search(/\n\s*\n/);
  return {
    da: header(/^(?:Da|From)\s*:\s*(.+)$/mi),
    oggetto: header(/^(?:Oggetto|Subject)\s*:\s*(.+)$/mi),
    testo: (ha && inizioCorpo > 0 ? t.slice(inizioCorpo) : t).trim(),
  };
}

function distanza(a, b) {
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return dp[a.length][b.length];
}

// Il fornitore a cui la richiesta dice di appartenere: dominio uguale o quasi, poi nome, poi referente in firma.
function trovaFornitore(fornitori, email) {
  const dominio = (email.da.match(/@([^>\s]+)/) ?? [])[1]?.toLowerCase() ?? "";
  if (dominio) {
    const vicino = fornitori.map((f) => [f, distanza(dominio, f.dominioEmail.toLowerCase())]).sort((a, b) => a[1] - b[1])[0];
    if (vicino && vicino[1] <= 3) return vicino[0];
  }
  const tutto = `${email.da} ${email.oggetto} ${email.testo}`.toLowerCase();
  return fornitori.find((f) => tutto.includes(f.ragioneSociale.toLowerCase().replace(/\s+(s\.p\.a\.|s\.r\.l\.)$/, "")))
    ?? fornitori.find((f) => f.referenteAmministrativo && tutto.includes(f.referenteAmministrativo.toLowerCase()))
    ?? null;
}

const SISTEMA_ANALIZZA = `Sei Kobi, la mascotte che aiuta i nuovi assunti di Elettroforniture Lametine S.r.l. (ingrosso di materiale elettrico).
Persone: Maria Ferraro è la responsabile commerciale; Anna Cerra è l'amministrazione (pagamenti e solleciti); Giuseppe Villella è il magazzino.
Il collega ti ha passato un documento. Scrivi in "testo", al massimo 2 frasi brevi, dai del tu: che cos'è il documento e che cosa deve farne secondo le procedure nei passaggi.
Se le procedure non dicono niente su questo documento, di' solo che cos'è e suggerisci di chiedere a Maria Ferraro.
Usa solo il documento e i passaggi, non inventare. Niente markdown, non nominare i passaggi.
In "fonti" metti i numeri dei passaggi che hai usato.`;

/**
 * @param {{nome?:string, testo:string}} richiesta  il contenuto testuale del file (massimo ~20.000 caratteri)
 * @param {{dati:object, controlla:Function}} regole  dati dell'azienda e controlla() di regole.mjs (servono per il cambio IBAN)
 * @returns {Promise<{genere:"cambio_iban"|"documento"|"vuoto", testo, stato, indica, fonti, origine, avvisi, tempi_ms, documento?, esito?, problemi?}>}
 */
export async function analizza(richiesta = {}, { dati, controlla } = {}) {
  const t0 = performance.now();
  const testo = String(richiesta.testo ?? "").slice(0, 20000);
  if (!testo.trim())
    return { genere: "vuoto", testo: "Il file è vuoto, oppure non riesco a leggerlo: per ora leggo solo email e file di testo.", stato: "parla", indica: null, fonti: [], origine: "regola", avvisi: [], tempi_ms: { totale: ms(t0) } };

  const email = leggiEmail(testo);
  const iban = (testo.match(RE_IBAN) ?? [])[0];
  const parlaDiConto = /iban|coordinate bancarie|nuovo conto|conto corrente/i.test(testo);
  if (iban && parlaDiConto && dati?.fornitori) {
    const f = trovaFornitore(dati.fornitori, email);
    if (!f)
      return { genere: "cambio_iban", testo: "È una richiesta di cambio IBAN, ma il mittente non è tra i nostri fornitori in anagrafica. Non cambiare niente e avvisa l'amministrazione.",
        stato: "allerta", indica: null, fonti: fontiDiRegola([{ regola: "R10" }]), origine: "regola", avvisi: [], tempi_ms: { totale: ms(t0) } };
    const documento = {
      tipo: "MODIFICA_IBAN", origine: "email", operatoreRuolo: "addetto_vendite_junior", fornitoreId: f.id, fornitore: f.ragioneSociale,
      email, nuovoIban: iban.replace(/\s+/g, " ").trim(),
      nuovoIntestatario: ((testo.match(/Intestat[oa](?:\s+a)?\s*:?\s*([^\n]+)/i) ?? [])[1] ?? "").trim() || undefined,
      verificaTelefonica: false,
    };
    const esito = controlla(documento, dati);
    const r = await spiega(esito);
    return { ...r, genere: "cambio_iban", documento, tempi_ms: { ...r.tempi_ms, totale: ms(t0) } };
  }

  if (CFG.motore() === "finta")
    return { genere: "documento", testo: "È un documento di testo. Per sapere che cosa farne, chiedi a Maria Ferraro.", stato: "parla", indica: null, fonti: [], origine: "finta", avvisi: [], tempi_ms: { totale: ms(t0) } };
  try {
    const estratto = testo.slice(0, 2500);
    const pezzi = (await cerca(estratto.slice(0, 600), { tipi: ["procedura", "manuale"] })).slice(0, 3);
    const t1 = performance.now();
    const utente = `Documento${richiesta.nome ? ` (${richiesta.nome})` : ""}:\n"""\n${estratto}\n"""\n\nPassaggi delle procedure:\n${passaggi(pezzi)}`;
    const schema = { type: "object", additionalProperties: false,
      properties: { testo: { type: "string" }, fonti: schemaSpiega(pezzi.length).properties.fonti }, required: ["testo", "fonti"] };
    const r = await chatLocale(SISTEMA_ANALIZZA, utente, schema, 250);
    const out = frasi(pulisci(senzaRiferimenti(r.testo)), 2);
    const inventati = numeriInventati(out, utente);
    return { genere: "documento", testo: out, stato: "parla", indica: null, fonti: fontiUsate(pezzi, r.fonti), origine: "ia",
      avvisi: inventati.length ? [`numeri non presenti nel documento: ${inventati.join(", ")}`] : [], tempi_ms: { ricerca: Math.round(t1 - t0), llm: ms(t1), totale: ms(t0) } };
  } catch (e) {
    return { genere: "documento", testo: "Adesso non riesco a leggere il documento. Riprova tra poco, oppure chiedi a Maria.", stato: "avviso", indica: null, fonti: [],
      origine: "errore", avvisi: [String(e.message ?? e).slice(0, 300)], tempi_ms: { totale: ms(t0) } };
  }
}
