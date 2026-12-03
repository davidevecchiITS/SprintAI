import type { Metadata } from "next";

import { Dato, IntestazionePagina, Riquadro } from "@/components/ui";
import { fornitori } from "@/lib/dati";
import { data, euro } from "@/lib/formato";

export const metadata: Metadata = { title: "Fornitori" };

export default function Fornitori() {
  return (
    <>
      <IntestazionePagina
        briciole="Amministrazione"
        titolo="Fornitori"
        sottotitolo="L'IBAN di un fornitore si cambia solo dopo una telefonata al numero in anagrafica: vedi la procedura «Sicurezza dei pagamenti»."
      />
      <div id="fornitori.elenco" className="grid gap-6 lg:grid-cols-2">
        {fornitori.map((f) => (
          <Riquadro key={f.id} id={`fornitore.${f.id}`} titolo={f.ragioneSociale} azioni={<span className="text-xs text-slate-500">{f.id}</span>}>
            <dl className="grid grid-cols-2 gap-4">
              <Dato etichetta="Categoria">{f.categoria}</Dato>
              <Dato etichetta="Sede">{f.citta}</Dato>
              <Dato etichetta="Telefono in anagrafica">{f.telefonoAnagrafica}</Dato>
              <Dato etichetta="Dominio email">{f.dominioEmail}</Dato>
              <Dato etichetta="Referente amministrativo">{f.referenteAmministrativo}</Dato>
              <Dato etichetta="Referente commerciale">{f.referenteCommerciale}</Dato>
              <div className="col-span-2">
                <Dato etichetta="IBAN">
                  <span className="font-mono">{f.iban}</span>
                  <span className="block text-xs text-slate-500">
                    intestato a {f.intestatarioConto} · verificato il {data(f.ibanVerificato.data)} ({f.ibanVerificato.modo},{" "}
                    {f.ibanVerificato.da})
                  </span>
                </Dato>
              </div>
              <Dato etichetta="Condizioni">{f.condizioni}</Dato>
              <Dato etichetta="Prossimo pagamento">
                {f.prossimoPagamento ? (
                  <>
                    {euro(f.prossimoPagamento.importo)}
                    <span className="block text-xs text-slate-500">
                      fattura {f.prossimoPagamento.fattura}, scade il {data(f.prossimoPagamento.scadenza)}
                    </span>
                  </>
                ) : (
                  "—"
                )}
              </Dato>
            </dl>
          </Riquadro>
        ))}
      </div>
    </>
  );
}
