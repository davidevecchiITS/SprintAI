import type { Metadata } from "next";

import { Bollino, IntestazionePagina, stileTabella as t } from "@/components/ui";
import { fornitore, giacenza, prodotti } from "@/lib/dati";
import { data, euro, num } from "@/lib/formato";

export const metadata: Metadata = { title: "Listino e giacenze" };

export default function ListinoGiacenze() {
  const categorie = [...new Set(prodotti.map((p) => p.categoria))];

  return (
    <>
      <IntestazionePagina
        briciole="Magazzino"
        titolo="Listino e giacenze"
        sottotitolo="Listino dicembre 2026 · prezzi IVA esclusa · IVA 22%"
      />
      <div className="space-y-6">
        {categorie.map((cat) => (
          <section key={cat} className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
            <h2 className="border-b border-slate-100 px-5 py-3 text-sm font-semibold">{cat}</h2>
            <table className={t.tabella}>
              <thead className={t.testa}>
                <tr>
                  <th className={t.th}>Codice</th>
                  <th className={t.th}>Articolo</th>
                  <th className={`${t.th} text-right`}>Listino</th>
                  <th className={t.th}>Confezione</th>
                  <th className={`${t.th} text-right`}>Disponibile</th>
                  <th className={t.th}>Ubicazione</th>
                  <th className={t.th}>Stato</th>
                </tr>
              </thead>
              <tbody>
                {prodotti
                  .filter((p) => p.categoria === cat)
                  .map((p) => {
                    const g = giacenza(p.codice);
                    const disponibile = g ? g.giacenza - g.impegnato : 0;
                    return (
                      <tr key={p.codice} className={t.riga}>
                        <td className={`${t.td} font-mono text-xs`}>{p.codice}</td>
                        <td className={t.td}>
                          {p.descrizione}
                          <p className="text-xs text-slate-500">{fornitore(p.fornitoreId)?.ragioneSociale}</p>
                        </td>
                        <td className={`${t.td} cifre text-right whitespace-nowrap`}>
                          {euro(p.prezzo)}/{p.um}
                        </td>
                        <td className={t.td}>
                          {p.confezione ? (
                            <>
                              {p.confezione.tipo} da {num(p.confezione.quantita)} {p.um}
                              {p.confezione.soloIntera && <p className="text-xs font-medium text-amber-700">solo confezioni intere</p>}
                            </>
                          ) : (
                            "—"
                          )}
                        </td>
                        <td className={`${t.td} cifre text-right whitespace-nowrap`}>
                          {num(disponibile)} {p.um}
                          {g?.inArrivo && (
                            <p className="text-xs text-slate-500">
                              +{num(g.inArrivo.quantita)} il {data(g.inArrivo.data)}
                            </p>
                          )}
                        </td>
                        <td className={t.td}>{g?.ubicazione ?? "—"}</td>
                        <td className={t.td}>
                          {p.stato === "attivo" ? (
                            <Bollino tono="ok">attivo</Bollino>
                          ) : p.stato === "fuori_produzione" ? (
                            <Bollino tono="rosso">fuori produzione</Bollino>
                          ) : (
                            <Bollino tono="avviso">su ordinazione</Bollino>
                          )}
                          {p.sostituto && <p className="mt-1 text-xs text-slate-500">sostituto: {p.sostituto}</p>}
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </section>
        ))}
      </div>
    </>
  );
}
