// lib/ia/kobi-client.js — il lato browser dell'IA di Kobi, per l'integrazione sopra il CRM (Davide).
// Il CRM non sa niente di Kobi: si legge tutto dagli attributi name/id che il CRM usa già.
//
//   leggiDDT(form)           → { tipo:"DDT", clienteId, dataConsegna, operatoreRuolo, righe[] }  per controlla()
//   leggiModificaIban(form)  → { tipo:"MODIFICA_IBAN", fornitoreId, email:{da,oggetto,testo}, nuovoIban, ... }
//   campiVisibili(radice)    → [{ id, etichetta, valore }]  da mandare a /api/ask
//   chiedi(domanda, opz)     → POST /api/ask     → { testo, stato, indica, fonti, ... }
//   spiegaProblemi(esito)    → POST /api/spiega  → { testo, stato, indica, fonti, ... }
//   campoDaIndicare(esito)   → il campo del primo problema "blocco" (o del primo problema): per l'allerta immediata
//   analizzaFile(file)       → POST /api/analizza (file trascinato su Kobi, solo testo)
//   trovaElemento(id)        → l'elemento da indicare: [data-kobi], poi [name], poi #id (la mascotte lo fa già da sé)
//
// Zero memoria: niente localStorage, niente log.

const NUMERICI = new Set(["qta", "prezzo", "scontoExtraPct", "prezzoListino", "prezzoAtteso"]);
const BOOLEANI = new Set(["verificaTelefonica"]);

// "9,16" e "1.234,50" (italiano) oppure "9.16" → numero
export function numero(v) {
  if (typeof v === "number") return v;
  const s = String(v ?? "").trim().replace(/\s|€/g, "");
  if (!s) return 0;
  // "1.234,50" e "9,16": la virgola è il decimale. "1.000" (senza virgola, gruppi da 3, non "0.xxx"): punto delle migliaia.
  const n = s.includes(",") ? s.replace(/\./g, "").replace(",", ".") : /^[1-9]\d{0,2}(\.\d{3})+$/.test(s) ? s.replace(/\./g, "") : s;
  const x = Number(n);
  return Number.isFinite(x) ? x : 0;
}

/** Da coppie [name, valore] a oggetto: "righe[0].prezzo" → o.righe[0].prezzo, "email.da" → o.email.da. Funzione pura. */
export function daCoppie(coppie) {
  const o = {};
  for (const [nome, valore] of coppie) {
    const parti = String(nome).match(/[^.[\]]+/g);
    if (!parti) continue;
    let cur = o;
    parti.forEach((p, i) => {
      const ultimo = i === parti.length - 1;
      const prossimoIndice = !ultimo && /^\d+$/.test(parti[i + 1]);
      if (ultimo) cur[p] = NUMERICI.has(p) ? numero(valore) : BOOLEANI.has(p) ? valore === true || valore === "true" || valore === "on" : valore;
      else cur = cur[p] ??= prossimoIndice ? [] : {};
    });
  }
  if (Array.isArray(o.righe)) o.righe = o.righe.filter((r) => r && r.codice);   // righe vuote del form: via
  return o;
}

function coppieDelForm(form) {
  const coppie = [];
  for (const el of form.querySelectorAll("[name]")) {
    if (el.disabled) continue;
    if (el.type === "checkbox") coppie.push([el.name, el.checked]);
    else if (el.type === "radio") { if (el.checked) coppie.push([el.name, el.value]); }
    else if ("value" in el) coppie.push([el.name, el.value]);
  }
  return coppie;
}

export function leggiDDT(form) {
  const d = daCoppie(coppieDelForm(form));
  return { tipo: "DDT", operatoreRuolo: "addetto_vendite_junior", righe: [], ...d };
}

export function leggiModificaIban(form) {
  const d = daCoppie(coppieDelForm(form));
  return { tipo: "MODIFICA_IBAN", verificaTelefonica: false, ...d };
}

// ── la pagina vista da Kobi ──
const visibile = (el) => !!(el.offsetParent || el.getClientRects?.().length);
function etichettaDi(el) {
  const lab = el.id && el.ownerDocument.querySelector(`label[for="${CSS.escape(el.id)}"]`);
  return (lab?.textContent || el.getAttribute("aria-label") || el.getAttribute("placeholder") || el.textContent || "")
    .replace(/\s+/g, " ").trim().slice(0, 60);
}

/** I campi e le voci di menu visibili: [data-kobi], [name], [id^="menu."]. Massimo 30, valori corti. */
export function campiVisibili(radice = document) {
  const visti = new Set(), out = [];
  for (const el of radice.querySelectorAll('[data-kobi], [name], [id^="menu."]')) {
    const id = el.getAttribute("data-kobi") || el.getAttribute("name") || el.id;
    if (!id || visti.has(id) || el.type === "hidden" || !visibile(el)) continue;
    visti.add(id);
    const valore = el.type === "checkbox" ? el.checked : "value" in el && el.tagName !== "BUTTON" ? String(el.value).slice(0, 80) : undefined;
    out.push({ id, etichetta: etichettaDi(el), ...(valore !== undefined && valore !== "" ? { valore } : {}) });
    if (out.length >= 30) break;
  }
  return out;
}

/** Il campo da indicare: quello del primo problema "blocco"; se non ce n'è, quello del primo problema. */
export function campoDaIndicare(esito) {
  const problemi = esito?.problemi ?? [];
  return (problemi.find((p) => p.gravita === "blocco") ?? problemi[0])?.campo ?? null;
}

export function trovaElemento(id, radice = document) {
  if (!id) return null;
  const e = CSS.escape(id);
  return radice.querySelector(`[data-kobi="${e}"]`) || radice.querySelector(`[name="${e}"]`) || radice.getElementById?.(id) || null;
}

// ── le chiamate alle API ──
async function post(url, corpo, timeoutMs) {
  const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(corpo), signal: AbortSignal.timeout(timeoutMs) });
  if (!r.ok) throw new Error(`${url} HTTP ${r.status}`);
  return r.json();
}

/** Chiedi a Maria. Se l'API non risponde, Kobi lo dice senza bloccare la pagina. */
export async function chiedi(domanda, { pagina = document.title, radice = document, timeoutMs = 30000 } = {}) {
  try {
    return await post("/api/ask", { domanda, pagina, campi: campiVisibili(radice) }, timeoutMs);
  } catch (e) {
    return { testo: "Adesso non riesco a leggere le procedure. Riprova tra poco, oppure chiedi a Maria.", stato: "avviso", indica: null, fonti: [], trovato: false, origine: "errore", avvisi: [String(e)] };
  }
}

/** Il Guardiano: `esito` è controlla(doc, dati). L'allerta si mostra PRIMA, con esito.statoKobi e problemi[0].campo;
 *  questa funzione porta il testo spiegato. Se l'API non risponde, restano i messaggi delle regole. */
export async function spiegaProblemi(esito, { timeoutMs = 20000 } = {}) {
  try {
    return await post("/api/spiega", esito, timeoutMs);
  } catch (e) {
    const problemi = esito?.problemi ?? [];
    return { testo: problemi.map((p) => p.messaggio).join(" ") || "Tutto in ordine: puoi confermare.", stato: esito?.statoKobi, indica: campoDaIndicare(esito),
      fonti: [], esito: esito?.esito, problemi, origine: "regola", avvisi: [String(e)] };
  }
}

// ── file trascinato su Kobi ("Analizzalo") ──
const TESTO_OK = /\.(eml|txt|md|csv|html?|json|log)$/i;

/** Per onFile({azione:"analizza", file}) della mascotte. Solo file di testo: foto e PDF sono roadmap. */
export async function analizzaFile(file, { timeoutMs = 30000 } = {}) {
  if (!file) return { genere: "vuoto", testo: "Non vedo nessun file.", stato: "parla", indica: null, fonti: [] };
  const testuale = (file.type || "").startsWith("text/") || file.type === "message/rfc822" || TESTO_OK.test(file.name || "");
  if (!testuale || file.size > 300_000)
    return { genere: "non_supportato", stato: "parla", indica: null, fonti: [], origine: "regola",
      testo: testuale ? "Questo file è troppo grande per me: per ora leggo email e documenti di testo brevi."
        : "Per ora leggo email e file di testo. Foto e PDF li imparo presto!" };
  try {
    return await post("/api/analizza", { nome: file.name, testo: (await file.text()).slice(0, 20000) }, timeoutMs);
  } catch (e) {
    return { genere: "documento", testo: "Adesso non riesco a leggere il file. Riprova tra poco, oppure chiedi a Maria.", stato: "avviso", indica: null, fonti: [], origine: "errore", avvisi: [String(e)] };
  }
}
