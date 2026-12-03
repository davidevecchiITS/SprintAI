"use client";

import Link from "next/link";
import { useDeferredValue, useState } from "react";

import { BarraFido, Bollino, stileTabella as t } from "@/components/ui";
import { euro } from "@/lib/formato";

export interface RigaCliente {
  id: string;
  ragioneSociale: string;
  partitaIva: string;
  categoria: string;
  citta: string;
  zona: string;
  nomeZona: string;
  referente: string;
  telefono: string;
  fido: number;
  esposizione: number;
  scaduto: number;
}

const normalizza = (s: string) =>
  s
    .toLocaleLowerCase("it")
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "");

/** Elenco clienti con ricerca per ragione sociale, partita IVA o città, e filtro per categoria. */
export function TabellaClienti({ righe }: { righe: RigaCliente[] }) {
  const [cerca, setCerca] = useState("");
  const [categoria, setCategoria] = useState("");
  const testo = normalizza(useDeferredValue(cerca));
  const categorie = [...new Set(righe.map((r) => r.categoria))].sort();

  const visibili = righe.filter(
    (r) =>
      (!categoria || r.categoria === categoria) &&
      (!testo || normalizza(`${r.ragioneSociale} ${r.partitaIva} ${r.citta} ${r.referente}`).includes(testo)),
  );

  return (
    <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-wrap gap-3 border-b border-slate-100 p-4">
        <label className="sr-only" htmlFor="cerca-cliente">
          Cerca cliente
        </label>
        <input
          id="cerca-cliente"
          name="cerca"
          type="search"
          value={cerca}
          onChange={(e) => setCerca(e.target.value)}
          placeholder="Cerca per ragione sociale, partita IVA, città…"
          className="w-80 rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
        />
        <label className="sr-only" htmlFor="categoria-cliente">
          Categoria
        </label>
        <select
          id="categoria-cliente"
          name="categoria"
          value={categoria}
          onChange={(e) => setCategoria(e.target.value)}
          className="rounded-md border border-slate-300 px-3 py-2 text-sm"
        >
          <option value="">Tutte le categorie</option>
          {categorie.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <p className="ml-auto self-center text-sm text-slate-500">{visibili.length} clienti</p>
      </div>

      <div id="clienti.elenco" className="overflow-x-auto">
        <table className={t.tabella}>
          <thead className={t.testa}>
            <tr>
              <th className={t.th}>Cliente</th>
              <th className={t.th}>Categoria</th>
              <th className={t.th}>Città · zona</th>
              <th className={t.th}>Referente</th>
              <th className={t.th}>Fido</th>
              <th className={t.th}></th>
            </tr>
          </thead>
          <tbody>
            {visibili.map((r) => (
              <tr key={r.id} className={t.riga}>
                <td className={t.td}>
                  <Link href={`/clienti/${r.id}`} className="font-medium text-slate-900 hover:underline">
                    {r.ragioneSociale}
                  </Link>
                  <p className="text-xs text-slate-500">P. IVA {r.partitaIva}</p>
                </td>
                <td className={t.td}>{r.categoria}</td>
                <td className={t.td}>
                  {r.citta}
                  <p className="text-xs text-slate-500">
                    Zona {r.zona} · {r.nomeZona}
                  </p>
                </td>
                <td className={t.td}>
                  {r.referente}
                  <p className="text-xs text-slate-500">{r.telefono}</p>
                </td>
                <td className={t.td}>
                  <BarraFido esposizione={r.esposizione} fido={r.fido} compatta />
                </td>
                <td className={`${t.td} text-right`}>
                  {r.scaduto > 0 && <Bollino tono="rosso">fatture scadute {euro(r.scaduto)}</Bollino>}
                </td>
              </tr>
            ))}
            {visibili.length === 0 && (
              <tr>
                <td colSpan={6} className="px-3 py-8 text-center text-sm text-slate-500">
                  Nessun cliente trovato.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
