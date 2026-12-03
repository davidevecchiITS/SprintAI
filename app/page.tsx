import Link from "next/link";

import { Bollino, IntestazionePagina, Numero, Riquadro, stileBottone } from "@/components/ui";
import { calendario, clienti, ddtStorico, OGGI, posta } from "@/lib/dati";
import { data, dataEstesa, euro, livelloFido, ora, pct } from "@/lib/formato";

export default function Scrivania() {
  const esposizioneTotale = clienti.reduce((a, c) => a + c.esposizione, 0);
  const conScaduto = clienti.filter((c) => c.scaduto > 0);
  const scadutoTotale = conScaduto.reduce((a, c) => a + c.scaduto, 0);
  const daConsegnare = ddtStorico.filter((d) => d.stato === "da consegnare");
  const daTenereDOcchio = clienti
    .map((c) => ({ c, ...livelloFido(c.esposizione, c.fido) }))
    .filter((x) => x.quota > 0.8 || x.c.scaduto > 0)
    .sort((a, b) => b.quota - a.quota);
  const opportunita = clienti.flatMap((c) => c.opportunita.map((o) => ({ ...o, cliente: c })));
  const consegne = calendario.consegneProgrammate.filter((x) => x.data >= OGGI);
  const chiusure = calendario.chiusureAziendali.filter((x) => x.data >= OGGI).slice(0, 4);
  const nonLette = posta.filter((e) => !e.letta);

  return (
    <>
      <IntestazionePagina
        titolo="Scrivania"
        sottotitolo="Quello che serve oggi: consegne, clienti da seguire, posta."
        azioni={
          <Link href="/ddt/nuovo" className={stileBottone.primario}>
            Nuovo DDT
          </Link>
        }
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Numero etichetta="Clienti" valore={clienti.length} nota={`${opportunita.length} opportunità aperte`} />
        <Numero etichetta="Esposizione clienti" valore={euro(esposizioneTotale)} nota="fatture aperte e DDT non fatturati" />
        <Numero
          etichetta="Fatture scadute"
          valore={euro(scadutoTotale)}
          nota={`${conScaduto.length} ${conScaduto.length === 1 ? "cliente" : "clienti"}`}
          tono={scadutoTotale > 0 ? "rosso" : undefined}
        />
        <Numero etichetta="DDT da consegnare" valore={daConsegnare.length} nota={euro(daConsegnare.reduce((a, d) => a + d.totaleIvato, 0))} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Riquadro titolo="Consegne programmate" className="lg:col-span-2">
          <ul className="divide-y divide-slate-100">
            {consegne.map((x) => (
              <li key={`${x.data}-${x.mezzo}`} className="flex items-center justify-between gap-4 py-2.5 text-sm">
                <div>
                  <p className="font-medium first-letter:uppercase">{dataEstesa(x.data)}</p>
                  <p className="text-slate-500">
                    Zona {x.zona} · {calendario.zone[x.zona].nome} · mezzo {x.mezzo}
                  </p>
                </div>
                <p className="text-right text-slate-600">{x.documenti.join(", ")}</p>
              </li>
            ))}
          </ul>
        </Riquadro>

        <Riquadro titolo="Posta da leggere" azioni={<Link href="/posta" className="text-sm text-sky-700 hover:underline">Apri la posta</Link>}>
          {nonLette.length === 0 ? (
            <p className="text-sm text-slate-500">Nessuna email da leggere.</p>
          ) : (
            <ul className="space-y-3">
              {nonLette.map((e) => (
                <li key={e.id}>
                  <Link href={`/posta/${e.id}`} className="block rounded-md p-2 text-sm hover:bg-slate-50">
                    <p className="truncate font-medium">{e.oggetto}</p>
                    <p className="truncate text-slate-500">
                      {e.da.replace(/<.*>/, "").trim()} · {ora(e.data)}
                    </p>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Riquadro>

        <Riquadro titolo="Clienti da seguire" className="lg:col-span-2">
          <ul className="divide-y divide-slate-100">
            {daTenereDOcchio.map(({ c, quota }) => (
              <li key={c.id} className="flex items-center justify-between gap-4 py-2.5 text-sm">
                <Link href={`/clienti/${c.id}`} className="font-medium text-slate-900 hover:underline">
                  {c.ragioneSociale}
                </Link>
                <div className="flex items-center gap-2">
                  {c.scaduto > 0 && <Bollino tono="rosso">fatture scadute {euro(c.scaduto)}</Bollino>}
                  <Bollino tono={quota > 1 ? "rosso" : quota > 0.9 ? "avviso" : "info"}>fido al {pct(quota)}</Bollino>
                </div>
              </li>
            ))}
          </ul>
        </Riquadro>

        <Riquadro titolo="Prossime chiusure aziendali">
          <ul className="space-y-2 text-sm">
            {chiusure.map((x) => (
              <li key={x.data}>
                <p className="font-medium">{data(x.data)}</p>
                <p className="text-slate-500">{x.motivo}</p>
              </li>
            ))}
          </ul>
        </Riquadro>

        <Riquadro titolo="Opportunità aperte" className="lg:col-span-3">
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {opportunita.map((o) => (
              <li key={o.id} className="rounded-lg border border-slate-200 p-3 text-sm">
                <p className="font-medium">{o.titolo}</p>
                <Link href={`/clienti/${o.cliente.id}`} className="text-slate-500 hover:underline">
                  {o.cliente.ragioneSociale}
                </Link>
                <div className="mt-2 flex items-center justify-between">
                  <span className="cifre font-medium">{euro(o.valore)}</span>
                  <Bollino tono="info">{o.stato}</Bollino>
                </div>
              </li>
            ))}
          </ul>
        </Riquadro>
      </div>
    </>
  );
}
