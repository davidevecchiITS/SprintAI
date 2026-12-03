"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";

import { BarraFido, Bollino, stileBottone } from "@/components/ui";
import { prezzoProposto, totaliDocumento } from "@/lib/calcoli";
import type { Causale, Confezione, Ddt, Giorno, RigaDdt, RuoloId, StatoProdotto } from "@/lib/dati/tipi";
import { data, euro, giorni, num } from "@/lib/formato";

// ── Dati che il server passa al modulo ──

export interface ClienteModulo {
  id: string;
  ragioneSociale: string;
  partitaIva: string;
  citta: string;
  zona: string;
  nomeZona: string;
  giorniGiro: Giorno[];
  chiusuraSettimanale: Giorno[];
  scontoConcordatoPct: number;
  pagamento: string;
  fido: number;
  esposizione: number;
  scaduto: number;
}

export interface ProdottoModulo {
  codice: string;
  descrizione: string;
  categoria: string;
  um: string;
  prezzo: number;
  confezione: Confezione | null;
  stato: StatoProdotto;
  disponibile: number;
}

export interface DatiModuloDdt {
  numero: string;
  oggi: string;
  operatoreRuolo: RuoloId;
  etichettaRuolo: string;
  clienti: ClienteModulo[];
  prodotti: ProdottoModulo[];
  casi: { id: string; titolo: string; documento: Ddt }[];
}

// ── Stato del modulo: i campi restano testo finché si scrive, i numeri si calcolano ──

interface RigaModulo {
  chiave: number;
  codice: string;
  qta: string;
  um: string;
  prezzo: string;
  scontoExtraPct: string;
}

interface StatoModulo {
  cliente: string;
  causale: Causale;
  dataConsegna: string;
  note: string;
  righe: RigaModulo[];
}

const CAUSALI: { valore: Causale; etichetta: string }[] = [
  { valore: "vendita", etichetta: "Vendita" },
  { valore: "reso", etichetta: "Reso da cliente" },
  { valore: "conto_visione", etichetta: "Conto visione" },
];

let prossimaChiave = 1;
const rigaVuota = (): RigaModulo => ({ chiave: prossimaChiave++, codice: "", qta: "", um: "", prezzo: "", scontoExtraPct: "0" });

const numero = (s: string) => {
  const x = Number(s.replace(",", "."));
  return Number.isFinite(x) ? x : 0;
};

const domani = (iso: string) => {
  const d = new Date(`${iso}T12:00:00`);
  d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10);
};

/** Il DDT nel formato dei casi e del Guardiano: { tipo, clienteId, dataConsegna, operatoreRuolo, righe[] }. */
function documentoDa(s: StatoModulo, dati: DatiModuloDdt): Ddt {
  return {
    tipo: "DDT",
    numero: dati.numero,
    causale: s.causale,
    operatoreRuolo: dati.operatoreRuolo,
    dataDocumento: dati.oggi,
    clienteId: s.cliente,
    dataConsegna: s.dataConsegna,
    righe: s.righe
      .filter((r) => r.codice)
      .map((r) => ({
        codice: r.codice,
        descrizione: dati.prodotti.find((p) => p.codice === r.codice)?.descrizione,
        qta: numero(r.qta),
        um: r.um,
        prezzo: numero(r.prezzo),
        scontoExtraPct: numero(r.scontoExtraPct),
      })),
  };
}

/** Valori iniziali presi dall'URL: ?cliente=CL001, ?caso=CASO-03, ?data=2026-12-09 */
export interface ParametriModulo {
  clienteId: string | null;
  casoId: string | null;
  data: string | null;
}

const NESSUN_PARAMETRO: ParametriModulo = { clienteId: null, casoId: null, data: null };

function statoIniziale(dati: DatiModuloDdt, { clienteId, casoId, data: dataConsegna }: ParametriModulo): StatoModulo {
  const caso = casoId ? dati.casi.find((c) => c.id === casoId) : undefined;
  if (caso) {
    const d = caso.documento;
    return {
      cliente: d.clienteId,
      causale: "vendita",
      dataConsegna: d.dataConsegna,
      note: "",
      righe: d.righe.map((r: RigaDdt) => ({
        chiave: prossimaChiave++,
        codice: r.codice,
        qta: String(r.qta),
        um: r.um ?? dati.prodotti.find((p) => p.codice === r.codice)?.um ?? "",
        prezzo: String(r.prezzo),
        scontoExtraPct: String(r.scontoExtraPct ?? 0),
      })),
    };
  }
  return {
    cliente: clienteId && dati.clienti.some((c) => c.id === clienteId) ? clienteId : "",
    causale: "vendita",
    dataConsegna: dataConsegna && /^d{4}-d{2}-d{2}$/.test(dataConsegna) && dataConsegna >= dati.oggi ? dataConsegna : domani(dati.oggi),
    note: "",
    righe: [rigaVuota()],
  };
}

/** Legge ?cliente=, ?caso= e ?data= dall'URL. Va dentro <Suspense>. */
export function ModuloDdtDaUrl({ dati }: { dati: DatiModuloDdt }) {
  const q = useSearchParams();
  const parametri: ParametriModulo = { clienteId: q.get("cliente"), casoId: q.get("caso"), data: q.get("data") };
  // Cambiano i parametri → il modulo riparte da capo.
  return <ModuloDdt key={q.toString()} dati={dati} parametri={parametri} />;
}

export function ModuloDdt({ dati, parametri = NESSUN_PARAMETRO }: { dati: DatiModuloDdt; parametri?: ParametriModulo }) {
  const router = useRouter();
  const [s, setS] = useState<StatoModulo>(() => statoIniziale(dati, parametri));
  const [confermato, setConfermato] = useState<Ddt | null>(null);

  const cliente = dati.clienti.find((c) => c.id === s.cliente);
  const prodottoDi = (codice: string) => dati.prodotti.find((p) => p.codice === codice);
  const doc = documentoDa(s, dati);
  const totali = totaliDocumento(doc.righe);
  const esposizioneDopo = cliente ? cliente.esposizione + totali.totale : 0;
  const categorie = [...new Set(dati.prodotti.map((p) => p.categoria))];

  const aggiornaRiga = (chiave: number, modifica: Partial<RigaModulo>) =>
    setS((x) => ({ ...x, righe: x.righe.map((r) => (r.chiave === chiave ? { ...r, ...modifica } : r)) }));

  const scegliArticolo = (chiave: number, codice: string) => {
    const p = prodottoDi(codice);
    aggiornaRiga(chiave, {
      codice,
      um: p?.um ?? "",
      prezzo: p ? String(prezzoProposto(p, cliente)) : "",
    });
  };

  const scegliCliente = (id: string) => {
    const nuovo = dati.clienti.find((c) => c.id === id);
    // Il prezzo proposto dipende dallo sconto concordato del cliente: si ricalcola.
    setS((x) => ({
      ...x,
      cliente: id,
      righe: x.righe.map((r) => {
        const p = prodottoDi(r.codice);
        return p ? { ...r, prezzo: String(prezzoProposto(p, nuovo)) } : r;
      }),
    }));
  };

  if (confermato) {
    return (
      <section id="ddt-confermato" className="max-w-2xl rounded-xl border border-emerald-200 bg-emerald-50 p-6">
        <h2 className="text-lg font-semibold text-emerald-900">DDT {confermato.numero} confermato</h2>
        <p className="mt-1 text-sm text-emerald-900">
          {cliente?.ragioneSociale} · consegna {data(confermato.dataConsegna)} · totale {euro(totali.totale)} IVA inclusa.
          Il documento è in coda al magazzino per la preparazione.
        </p>
        <div className="mt-4 flex gap-2">
          <button
            type="button"
            className={stileBottone.primario}
            onClick={() => {
              setConfermato(null);
              setS(statoIniziale(dati, NESSUN_PARAMETRO));
              router.replace("/ddt/nuovo");
            }}
          >
            Nuovo DDT
          </button>
          <Link href="/ddt" className={stileBottone.secondario}>
            Elenco DDT
          </Link>
        </div>
      </section>
    );
  }

  return (
    <form
      id="ddt-form"
      aria-label="Nuovo DDT"
      className="grid gap-6 xl:grid-cols-3"
      onSubmit={(e) => {
        e.preventDefault();
        setConfermato(doc);
      }}
    >
      {/* Campi del documento che non si vedono ma fanno parte del DDT */}
      <input type="hidden" name="tipo" value="DDT" />
      <input type="hidden" name="clienteId" value={s.cliente} />
      <input type="hidden" name="numero" value={dati.numero} />
      <input type="hidden" name="operatoreRuolo" value={dati.operatoreRuolo} />
      <input type="hidden" name="dataDocumento" value={dati.oggi} />

      <div className="min-w-0 space-y-6 xl:col-span-2">
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="sm:col-span-3">
              <label htmlFor="cliente" className="text-xs font-medium text-slate-600">
                Cliente
              </label>
              <select
                id="cliente"
                name="cliente"
                required
                value={s.cliente}
                onChange={(e) => scegliCliente(e.target.value)}
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="">Scegli il cliente…</option>
                {dati.clienti.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.ragioneSociale} · P. IVA {c.partitaIva}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="causale" className="text-xs font-medium text-slate-600">
                Causale
              </label>
              <select
                id="causale"
                name="causale"
                value={s.causale}
                onChange={(e) => setS((x) => ({ ...x, causale: e.target.value as Causale }))}
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              >
                {CAUSALI.map((c) => (
                  <option key={c.valore} value={c.valore}>
                    {c.etichetta}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="dataConsegna" className="text-xs font-medium text-slate-600">
                Data di consegna
              </label>
              <input
                id="dataConsegna"
                name="dataConsegna"
                type="date"
                required
                min={dati.oggi}
                value={s.dataConsegna}
                onChange={(e) => setS((x) => ({ ...x, dataConsegna: e.target.value }))}
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-600">Data documento</p>
              <p className="mt-1 px-1 py-2 text-sm">{data(dati.oggi)}</p>
            </div>
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3">
            <h2 className="text-sm font-semibold">Righe</h2>
            <button id="ddt-aggiungi-riga" type="button" onClick={() => setS((x) => ({ ...x, righe: [...x.righe, rigaVuota()] }))} className="text-sm text-sky-700 hover:underline">
              + Aggiungi riga
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-slate-200 text-left text-xs text-slate-500">
                <tr>
                  <th className="px-3 py-2 font-medium">Articolo</th>
                  <th className="w-28 px-3 py-2 font-medium">Quantità</th>
                  <th className="w-16 px-3 py-2 font-medium">U.M.</th>
                  <th className="w-28 px-3 py-2 font-medium">Prezzo €</th>
                  <th className="w-24 px-3 py-2 font-medium">Sconto extra %</th>
                  <th className="w-28 px-3 py-2 text-right font-medium">Importo</th>
                  <th className="w-10" />
                </tr>
              </thead>
              <tbody>
                {s.righe.map((r, i) => {
                  const p = prodottoDi(r.codice);
                  const atteso = p ? prezzoProposto(p, cliente) : null;
                  const base = `righe[${i}]`;
                  const idCampo = (nome: string) => `${base}.${nome}`;
                  return (
                    <tr key={r.chiave} className="border-b border-slate-100 align-top last:border-0">
                      <td className="px-3 py-2">
                        <label htmlFor={idCampo("codice")} className="sr-only">
                          Articolo della riga {i + 1}
                        </label>
                        <select
                          id={idCampo("codice")}
                          name={idCampo("codice")}
                          required={i === 0}
                          value={r.codice}
                          onChange={(e) => scegliArticolo(r.chiave, e.target.value)}
                          className="w-full min-w-64 rounded-md border border-slate-300 px-2 py-1.5"
                        >
                          <option value="">Scegli l&apos;articolo…</option>
                          {categorie.map((cat) => (
                            <optgroup key={cat} label={cat}>
                              {dati.prodotti
                                .filter((x) => x.categoria === cat)
                                .map((x) => (
                                  <option key={x.codice} value={x.codice}>
                                    {x.codice} · {x.descrizione}
                                    {x.stato === "fuori_produzione" ? " (fuori produzione)" : x.stato === "su_ordinazione" ? " (su ordinazione)" : ""}
                                  </option>
                                ))}
                            </optgroup>
                          ))}
                        </select>
                        {p && (
                          <p className="mt-1 text-xs text-slate-500">
                            Listino {euro(p.prezzo)}/{p.um}
                            {cliente ? ` · per il cliente ${euro(atteso!)}` : ""}
                            {p.confezione ? ` · ${p.confezione.tipo} da ${num(p.confezione.quantita)} ${p.um}${p.confezione.soloIntera ? ", solo intere" : ""}` : ""}
                          </p>
                        )}
                      </td>
                      <td className="px-3 py-2">
                        <label htmlFor={idCampo("qta")} className="sr-only">
                          Quantità della riga {i + 1}
                        </label>
                        <input
                          id={idCampo("qta")}
                          name={idCampo("qta")}
                          type="number"
                          inputMode="decimal"
                          min={0}
                          step="any"
                          required={Boolean(r.codice)}
                          value={r.qta}
                          onChange={(e) => aggiornaRiga(r.chiave, { qta: e.target.value })}
                          className="cifre w-full rounded-md border border-slate-300 px-2 py-1.5 text-right"
                        />
                        {p && (
                          <p className="mt-1 text-xs text-slate-500">
                            disp. {num(p.disponibile)} {p.um}
                          </p>
                        )}
                      </td>
                      <td className="px-3 py-2">
                        <label htmlFor={idCampo("um")} className="sr-only">
                          Unità di misura della riga {i + 1}
                        </label>
                        <input
                          id={idCampo("um")}
                          name={idCampo("um")}
                          readOnly
                          value={r.um}
                          className="w-full rounded-md border border-transparent bg-slate-50 px-2 py-1.5 text-slate-600"
                        />
                      </td>
                      <td className="px-3 py-2">
                        <label htmlFor={idCampo("prezzo")} className="sr-only">
                          Prezzo della riga {i + 1}
                        </label>
                        <input
                          id={idCampo("prezzo")}
                          name={idCampo("prezzo")}
                          type="number"
                          inputMode="decimal"
                          min={0}
                          step="0.01"
                          required={Boolean(r.codice)}
                          value={r.prezzo}
                          onChange={(e) => aggiornaRiga(r.chiave, { prezzo: e.target.value })}
                          className="cifre w-full rounded-md border border-slate-300 px-2 py-1.5 text-right"
                        />
                      </td>
                      <td className="px-3 py-2">
                        <label htmlFor={idCampo("scontoExtraPct")} className="sr-only">
                          Sconto extra della riga {i + 1}
                        </label>
                        <input
                          id={idCampo("scontoExtraPct")}
                          name={idCampo("scontoExtraPct")}
                          type="number"
                          inputMode="decimal"
                          min={0}
                          max={100}
                          step="0.5"
                          value={r.scontoExtraPct}
                          onChange={(e) => aggiornaRiga(r.chiave, { scontoExtraPct: e.target.value })}
                          className="cifre w-full rounded-md border border-slate-300 px-2 py-1.5 text-right"
                        />
                      </td>
                      <td className="cifre px-3 py-3.5 text-right">{r.codice ? euro(totali.righe[indiceTraCompilate(s.righe, i)] ?? 0) : "—"}</td>
                      <td className="px-1 py-2 text-right">
                        {s.righe.length > 1 && (
                          <button
                            type="button"
                            onClick={() => setS((x) => ({ ...x, righe: x.righe.filter((y) => y.chiave !== r.chiave) }))}
                            className="rounded px-2 py-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                            aria-label={`Togli la riga ${i + 1}`}
                          >
                            ×
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <label htmlFor="note" className="text-xs font-medium text-slate-600">
            Note
          </label>
          <textarea
            id="note"
            name="note"
            rows={2}
            value={s.note}
            onChange={(e) => setS((x) => ({ ...x, note: e.target.value }))}
            className="mt-1 w-full rounded-md border border-slate-300 p-2 text-sm"
          />
        </section>
      </div>

      <aside className="min-w-0 space-y-6">
        <section id="ddt-scheda-cliente" className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm" aria-label="Scheda del cliente">
          {cliente ? (
            <>
              <div className="flex items-start justify-between gap-2">
                <Link href={`/clienti/${cliente.id}`} className="font-semibold hover:underline">
                  {cliente.ragioneSociale}
                </Link>
                {cliente.scaduto > 0 && <Bollino tono="rosso">fatture scadute</Bollino>}
              </div>
              <dl className="mt-3 space-y-2 text-sm">
                <div className="flex justify-between gap-4">
                  <dt className="text-slate-500">Zona</dt>
                  <dd className="text-right">
                    {cliente.zona} · {cliente.nomeZona}
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-slate-500">Giorni di giro</dt>
                  <dd className="text-right">{giorni(cliente.giorniGiro)}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-slate-500">Chiuso</dt>
                  <dd className="text-right">{giorni(cliente.chiusuraSettimanale)}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-slate-500">Sconto concordato</dt>
                  <dd>{cliente.scontoConcordatoPct}%</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-slate-500">Pagamento</dt>
                  <dd className="text-right">{cliente.pagamento}</dd>
                </div>
              </dl>
              <div className="mt-4">
                <p className="mb-1 text-xs font-medium text-slate-600">Fido ed esposizione con questo DDT</p>
                <BarraFido esposizione={esposizioneDopo} fido={cliente.fido} />
                {cliente.scaduto > 0 && <p className="mt-2 text-xs text-red-700">Scaduto: {euro(cliente.scaduto)}</p>}
              </div>
            </>
          ) : (
            <p className="text-sm text-slate-500">Scegli il cliente per vedere zona, chiusure, fido ed esposizione.</p>
          )}
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm" aria-label="Totali">
          <dl className="cifre space-y-1 text-sm">
            <div className="flex justify-between">
              <dt className="text-slate-500">Imponibile</dt>
              <dd>{euro(totali.imponibile)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">IVA 22%</dt>
              <dd>{euro(totali.iva)}</dd>
            </div>
            <div className="flex justify-between border-t border-slate-100 pt-2 text-base font-semibold">
              <dt>Totale</dt>
              <dd id="totale">{euro(totali.totale)}</dd>
            </div>
          </dl>
          <button id="ddt-conferma" type="submit" className={`${stileBottone.primario} mt-4 w-full justify-center`}>
            Conferma e stampa
          </button>
          <p className="mt-2 text-center text-xs text-slate-500">Operatore: {dati.etichettaRuolo}</p>
        </section>

        {dati.casi.length > 0 && (
          <details className="rounded-xl border border-dashed border-slate-300 p-4 text-sm text-slate-600">
            <summary className="cursor-pointer font-medium">Casi di prova</summary>
            <ul className="mt-2 space-y-1">
              {dati.casi.map((c) => (
                <li key={c.id}>
                  <Link href={`/ddt/nuovo?caso=${c.id}`} className="hover:underline">
                    <span className="font-mono text-xs">{c.id}</span> · {c.titolo}
                  </Link>
                </li>
              ))}
            </ul>
          </details>
        )}
      </aside>
    </form>
  );
}

/** Posizione della riga i tra le righe con un articolo scelto (le righe vuote non vanno nel documento). */
function indiceTraCompilate(righe: RigaModulo[], i: number) {
  return righe.slice(0, i).filter((r) => r.codice).length;
}
