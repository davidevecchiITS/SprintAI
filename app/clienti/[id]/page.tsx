import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { BarraFido, Bollino, Dato, IntestazionePagina, Riquadro, stileBottone, stileTabella as t } from "@/components/ui";
import { calendario, cliente, clienti, ddtDelCliente, prodotto } from "@/lib/dati";
import { data, euro, giorni, num } from "@/lib/formato";

export function generateStaticParams() {
  return clienti.map((c) => ({ id: c.id }));
}

export async function generateMetadata({ params }: PageProps<"/clienti/[id]">): Promise<Metadata> {
  const { id } = await params;
  return { title: cliente(id)?.ragioneSociale ?? "Cliente" };
}

export default async function SchedaCliente({ params }: PageProps<"/clienti/[id]">) {
  const { id } = await params;
  const c = cliente(id);
  if (!c) notFound();

  const zona = calendario.zone[c.zona];
  const ddt = ddtDelCliente(c.id);
  const consumi = Object.entries(c.consumoMedioMensile).map(([codice, qta]) => ({ codice, qta, p: prodotto(codice) }));

  return (
    <>
      <IntestazionePagina
        briciole={
          <Link href="/clienti" className="hover:underline">
            Clienti
          </Link>
        }
        titolo={c.ragioneSociale}
        sottotitolo={`${c.tipo} · ${c.citta} · codice ${c.id}`}
        azioni={
          <Link id="scheda.nuovo-ddt" href={`/ddt/nuovo?cliente=${c.id}`} className={stileBottone.primario}>
            Nuovo DDT per questo cliente
          </Link>
        }
      />

      {c.scaduto > 0 && (
        <div id="scheda.fatture-scadute" role="alert" className="mb-6 flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 px-5 py-3 text-sm text-red-800">
          <span className="size-3 shrink-0 rounded-full bg-red-600" aria-hidden />
          <p>
            <strong>Fatture scadute: {euro(c.scaduto)}.</strong> Prima di aprire nuove forniture senti la responsabile commerciale.
          </p>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <Riquadro id="scheda.fido" titolo="Fido ed esposizione">
          <BarraFido esposizione={c.esposizione} fido={c.fido} />
          <dl className="mt-4 grid grid-cols-2 gap-4">
            <Dato etichetta="Fido">{euro(c.fido)}</Dato>
            <Dato etichetta="Esposizione">{euro(c.esposizione)}</Dato>
            <Dato etichetta="Disponibile">{euro(Math.max(c.fido - c.esposizione, 0))}</Dato>
            <Dato etichetta="Scaduto">{c.scaduto > 0 ? <span className="font-medium text-red-700">{euro(c.scaduto)}</span> : "nessuno"}</Dato>
          </dl>
        </Riquadro>

        <Riquadro id="scheda.consegna" titolo="Consegna">
          <dl className="grid grid-cols-2 gap-4">
            <Dato etichetta="Zona">
              {c.zona} · {zona.nome}
            </Dato>
            <Dato etichetta="Giorni di giro">{giorni(zona.giorni)}</Dato>
            <Dato etichetta="Chiusura settimanale">{giorni(c.chiusuraSettimanale)}</Dato>
            <Dato etichetta="Orario di ricevimento">{c.orarioRicevimento}</Dato>
            <div className="col-span-2">
              <Dato etichetta="Indirizzo">
                {c.indirizzo}, {c.cap} {c.citta}
              </Dato>
            </div>
          </dl>
        </Riquadro>

        <Riquadro id="scheda.condizioni" titolo="Condizioni e referente">
          <dl className="grid grid-cols-2 gap-4">
            <Dato etichetta="Sconto concordato">{c.scontoConcordatoPct}%</Dato>
            <Dato etichetta="Pagamento">{c.pagamento}</Dato>
            <Dato etichetta="Categoria">{c.categoria}</Dato>
            <Dato etichetta="Partita IVA">{c.partitaIva}</Dato>
            <Dato etichetta="Referente">
              {c.referente.nome}
              <span className="block text-xs text-slate-500">{c.referente.ruolo}</span>
            </Dato>
            <Dato etichetta="Contatti">
              {c.referente.telefono}
              <span className="block text-xs break-all text-slate-500">{c.referente.email}</span>
            </Dato>
          </dl>
          {c.note && <p className="mt-4 rounded-md bg-slate-50 p-3 text-sm text-slate-700">{c.note}</p>}
        </Riquadro>

        <Riquadro id="scheda.consumi" titolo="Consumo medio mensile" className="lg:col-span-2">
          {consumi.length === 0 ? (
            <p className="text-sm text-slate-500">Nessuno storico.</p>
          ) : (
            <table className={t.tabella}>
              <thead className={t.testa}>
                <tr>
                  <th className={t.th}>Codice</th>
                  <th className={t.th}>Articolo</th>
                  <th className={`${t.th} text-right`}>Al mese</th>
                </tr>
              </thead>
              <tbody>
                {consumi.map(({ codice, qta, p }) => (
                  <tr key={codice} className={t.riga}>
                    <td className={`${t.td} font-mono text-xs`}>{codice}</td>
                    <td className={t.td}>{p?.descrizione ?? "—"}</td>
                    <td className={`${t.td} cifre text-right`}>
                      {num(qta)} {p?.um}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Riquadro>

        <Riquadro id="scheda.opportunita" titolo="Opportunità">
          {c.opportunita.length === 0 ? (
            <p className="text-sm text-slate-500">Nessuna opportunità aperta.</p>
          ) : (
            <ul className="space-y-3">
              {c.opportunita.map((o) => (
                <li key={o.id} className="rounded-lg border border-slate-200 p-3 text-sm">
                  <p className="font-medium">{o.titolo}</p>
                  <div className="mt-1 flex items-center justify-between">
                    <span className="cifre">{euro(o.valore)}</span>
                    <Bollino tono="info">{o.stato}</Bollino>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Riquadro>

        <Riquadro id="scheda.attivita" titolo="Attività" className="lg:col-span-2">
          {c.attivita.length === 0 ? (
            <p className="text-sm text-slate-500">Nessuna attività registrata.</p>
          ) : (
            <ol className="space-y-4 border-l border-slate-200 pl-5">
              {c.attivita.map((a) => (
                <li key={`${a.data}-${a.oggetto}`} className="relative text-sm">
                  <span className="absolute top-1.5 -left-[1.6rem] size-2.5 rounded-full bg-slate-400" aria-hidden />
                  <p className="text-xs text-slate-500">
                    {data(a.data)} · {a.tipo}
                  </p>
                  <p className="font-medium">{a.oggetto}</p>
                  <p className="text-slate-600">{a.esito}</p>
                </li>
              ))}
            </ol>
          )}
        </Riquadro>

        <Riquadro id="scheda.ddt" titolo="DDT recenti">
          {ddt.length === 0 ? (
            <p className="text-sm text-slate-500">Nessun DDT recente.</p>
          ) : (
            <ul className="divide-y divide-slate-100 text-sm">
              {ddt.map((d) => (
                <li key={d.numero} className="flex items-center justify-between py-2">
                  <div>
                    <p className="font-medium">{d.numero}</p>
                    <p className="text-xs text-slate-500">{data(d.data)}</p>
                  </div>
                  <div className="text-right">
                    <p className="cifre">{euro(d.totaleIvato)}</p>
                    <Bollino tono={d.stato === "consegnato" ? "ok" : "avviso"}>{d.stato}</Bollino>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Riquadro>
      </div>
    </>
  );
}
