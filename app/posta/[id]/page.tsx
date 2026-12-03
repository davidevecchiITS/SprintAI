import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { ModuloCambioIban } from "@/components/gestionale/ModuloCambioIban";
import { IntestazionePagina, Riquadro } from "@/components/ui";
import { azienda, email, fornitore, fornitori, posta } from "@/lib/dati";
import { data, ora } from "@/lib/formato";

export function generateStaticParams() {
  return posta.map((e) => ({ id: e.id }));
}

export async function generateMetadata({ params }: PageProps<"/posta/[id]">): Promise<Metadata> {
  const { id } = await params;
  return { title: email(id)?.oggetto ?? "Posta" };
}

export default async function DettaglioEmail({ params }: PageProps<"/posta/[id]">) {
  const { id } = await params;
  const e = email(id);
  if (!e) notFound();

  const richiesta = e.richiestaIban;
  const f = richiesta ? fornitore(richiesta.fornitoreId) : undefined;

  return (
    <>
      <IntestazionePagina
        briciole={
          <Link href="/posta" className="hover:underline">
            Posta
          </Link>
        }
        titolo={e.oggetto}
      />
      <div className="grid gap-6 lg:grid-cols-3">
        <Riquadro className="lg:col-span-2">
          <dl id="email.intestazione" className="mb-4 grid gap-1 border-b border-slate-100 pb-4 text-sm">
            <div className="flex gap-2">
              <dt className="w-10 text-slate-500">Da</dt>
              <dd className="font-medium break-all">{e.da}</dd>
            </div>
            <div className="flex gap-2">
              <dt className="w-10 text-slate-500">A</dt>
              <dd className="break-all">{e.a}</dd>
            </div>
            <div className="flex gap-2">
              <dt className="w-10 text-slate-500">Data</dt>
              <dd>
                {data(e.data)} alle {ora(e.data)}
              </dd>
            </div>
          </dl>
          <div id="email.testo" className="text-sm leading-relaxed whitespace-pre-line text-slate-800">{e.testo}</div>
        </Riquadro>

        {richiesta && f && (
          <ModuloCambioIban
            richiesta={richiesta}
            fornitore={{
              id: f.id,
              ragioneSociale: f.ragioneSociale,
              iban: f.iban,
              intestatarioConto: f.intestatarioConto,
              telefonoAnagrafica: f.telefonoAnagrafica,
            }}
            fornitori={fornitori.map((x) => ({ id: x.id, ragioneSociale: x.ragioneSociale }))}
            approvatori={Object.values(azienda.ruoli)
              .filter((r) => r.approvaCambioIban)
              .map((r) => r.etichetta)}
          />
        )}
      </div>
    </>
  );
}
