// Ricarica in Qdrant le tre raccolte di Kobi dai file del repo, con il kit RAG (kit.py carica).
// Uso, dalla radice del repo:  node lib/ia/indicizza.mjs [procedure|manuale|progetto ...]   (senza argomenti: tutte)
// Il kit sta fuori dal repo: KOBI_KIT_DIR (default %USERPROFILE%\kit-rag\kit). Ogni "carica" crea una collezione nuova
// e sposta l'alias: kit.py servi (8200/8201/8202) usa subito quella nuova, senza riavvio. Le vecchie restano.
import { readFileSync, writeFileSync, readdirSync, mkdirSync, rmSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { homedir } from "node:os";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const REPO = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const KIT = process.env.KOBI_KIT_DIR || join(homedir(), "kit-rag", "kit");
const PYTHON = join(KIT, ".venv", process.platform === "win32" ? "Scripts\\python.exe" : "bin/python");

const config = (collezione, pezzo) => JSON.stringify({
  collezione, lingua: "italian", qdrant: "http://127.0.0.1:6333", embedding: "http://127.0.0.1:8121", reranker: "http://127.0.0.1:8122",
  llm: { url: "http://127.0.0.1:8123/v1", modello: "locale", chiave_env: "", max_tokens: 700, temperatura: 0.1 },
  ...(pezzo ? { pezzo_caratteri: pezzo, sovrapposizione: 0 } : {}),
}, null, 1);

const RACCOLTE = {
  // le procedure: pezzi da 1200 caratteri (i valori di base del kit)
  procedure: { cartella: "kobi", collezione: "kobi", pezzo: null,
    file: () => readdirSync(join(REPO, "elettroforniture-lametine", "procedure")).filter((f) => f.endsWith(".md"))
      .map((f) => [f, readFileSync(join(REPO, "elettroforniture-lametine", "procedure", f), "utf8")]) },
  // il manuale: una scheda = un pezzo (l'intestazione con titolo, domande e passi finisce nell'embedding)
  manuale: { cartella: "kobi-manuale", collezione: "kobi_manuale", pezzo: 4000,
    file: () => readdirSync(join(REPO, "manuale")).filter((f) => f.endsWith(".md") && f !== "README.md")
      .map((f) => [f, readFileSync(join(REPO, "manuale", f), "utf8")]) },
  // STRUMENTI.txt: una sezione = un pezzo, tagliando sulle righe di trattini
  progetto: { cartella: "kobi-progetto", collezione: "kobi_progetto", pezzo: 1600,
    file: () => readFileSync(join(REPO, "STRUMENTI.txt"), "utf8").split(/\r?\n\s*-{5,}\s*\r?\n/).map((p) => p.trim()).filter(Boolean)
      .map((p, i) => {
        const n = Number((p.match(/^(\d+)\.\s+/m) ?? [])[1] ?? i + 1);
        // niente righe vuote dentro la sezione: per il kit resta un paragrafo solo, quindi un pezzo solo
        return [`${String(n).padStart(2, "0")}-progetto.txt`, "Kobi, informazioni sul progetto. " + p.replace(/\r?\n\s*\r?\n/g, "\n")];
      }) },
};

if (!existsSync(PYTHON)) { console.error(`Non trovo il kit RAG: ${PYTHON}. Imposta KOBI_KIT_DIR.`); process.exit(1); }
const scelte = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(RACCOLTE);
for (const nome of scelte) {
  const r = RACCOLTE[nome];
  if (!r) { console.error(`Raccolta sconosciuta: ${nome} (usa: ${Object.keys(RACCOLTE).join(", ")})`); process.exit(1); }
  const progetto = join(KIT, "progetti", r.cartella);
  const documenti = join(progetto, "documenti");
  rmSync(documenti, { recursive: true, force: true });   // solo la copia di lavoro del kit, mai i file del repo
  mkdirSync(documenti, { recursive: true });
  const file = r.file();
  for (const [f, testo] of file) writeFileSync(join(documenti, f), testo, "utf8");
  writeFileSync(join(progetto, "config.json"), config(r.collezione, r.pezzo), "utf8");
  console.log(`\n${nome}: ${file.length} file → collezione ${r.collezione}`);
  const out = spawnSync(PYTHON, ["-X", "utf8", "kit.py", "carica", join("progetti", r.cartella)], { cwd: KIT, stdio: "inherit" });
  if (out.status !== 0) process.exit(out.status ?? 1);
}
