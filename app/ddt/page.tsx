import type { Metadata } from "next";
import Link from "next/link";

import { Bollino, IntestazionePagina, stileBottone, stileTabella as t } from "@/components/ui";
import { ddtStorico } from "@/lib/dati";
import { data, euro } from "@/lib/formato";

export const metadata: Metadata = { title: "Documenti di trasporto" };

export default function ElencoDdt() {
  const elenco = [...ddtStorico].sort((a, b) => b.numero.localeCompare(a.numero));

  return (
    <>
      <IntestazionePagina
        briciole="Documenti"
        titolo="Documenti di trasporto"
        sottotitolo={`${elenco.length} DDT recenti`}
        azioni={
          <Link href="/ddt/nuovo" className={stileBottone.primario}>
            Nuovo DDT
          </Link>
        }
      />
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
        <table className={t.tabella}>
          <thead className={t.testa}>
            <tr>
              <th className={t.th}>Numero</th>
              <th className={t.th}>Data</th>
              <th className={t.th}>Cliente</th>
              <th className={`${t.th} text-right`}>Totale IVA inclusa</th>
              <th className={t.th}>Stato</th>
            </tr>
          </thead>
          <tbody>
            {elenco.map((d) => (
              <tr key={d.numero} className={t.riga}>
                <td className={`${t.td} font-medium`}>{d.numero}</td>
                <td className={t.td}>{data(d.data)}</td>
                <td className={t.td}>
                  <Link href={`/clienti/${d.clienteId}`} className="hover:underline">
                    {d.cliente}
                  </Link>
                </td>
                <td className={`${t.td} cifre text-right`}>{euro(d.totaleIvato)}</td>
                <td className={t.td}>
                  <Bollino tono={d.stato === "consegnato" ? "ok" : "avviso"}>{d.stato}</Bollino>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
