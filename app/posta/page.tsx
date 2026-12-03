import type { Metadata } from "next";
import Link from "next/link";

import { IntestazionePagina } from "@/components/ui";
import { posta } from "@/lib/dati";
import { data, ora } from "@/lib/formato";

export const metadata: Metadata = { title: "Posta" };

export default function Posta() {
  const elenco = [...posta].sort((a, b) => b.data.localeCompare(a.data));

  return (
    <>
      <IntestazionePagina briciole="Amministrazione" titolo="Posta" sottotitolo={`${elenco.filter((e) => !e.letta).length} da leggere`} />
      <ul id="posta.elenco" className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white shadow-sm">
        {elenco.map((e) => (
          <li key={e.id}>
            <Link id={`posta.${e.id}`} href={`/posta/${e.id}`} className="flex items-start gap-4 px-5 py-4 hover:bg-slate-50">
              <span className={`mt-1.5 size-2.5 shrink-0 rounded-full ${e.letta ? "bg-transparent" : "bg-sky-600"}`} aria-hidden />
              <div className="min-w-0 flex-1">
                <div className="flex justify-between gap-4">
                  <p className={`truncate text-sm ${e.letta ? "text-slate-700" : "font-semibold text-slate-900"}`}>
                    {e.da.replace(/<.*>/, "").trim()}
                  </p>
                  <p className="shrink-0 text-xs text-slate-500">
                    {data(e.data)} {ora(e.data)}
                  </p>
                </div>
                <p className={`truncate text-sm ${e.letta ? "text-slate-600" : "font-medium text-slate-900"}`}>{e.oggetto}</p>
                <p className="truncate text-sm text-slate-500">{e.testo.replace(/\s+/g, " ")}</p>
              </div>
              {!e.letta && <span className="sr-only">da leggere</span>}
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
