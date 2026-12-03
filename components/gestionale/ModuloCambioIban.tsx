"use client";

import { useState } from "react";

import { stileBottone } from "@/components/ui";
import type { ModificaIban } from "@/lib/dati/tipi";

interface FornitoreBreve {
  id: string;
  ragioneSociale: string;
  iban: string;
  intestatarioConto: string;
  telefonoAnagrafica: string;
}

/**
 * Richiesta di modifica IBAN partita da un'email.
 * I name dei campi seguono il documento MODIFICA_IBAN del Guardiano
 * (fornitoreId, nuovoIban, nuovoIntestatario, verificaTelefonica): chi si aggancia al CRM li legge dal modulo.
 */
export function ModuloCambioIban({
  richiesta,
  fornitore,
  fornitori,
  approvatori,
}: {
  richiesta: ModificaIban;
  fornitore: FornitoreBreve;
  fornitori: { id: string; ragioneSociale: string }[];
  approvatori: string[];
}) {
  const [inviata, setInviata] = useState(false);

  if (inviata) {
    return (
      <section id="iban-registrata" className="h-fit rounded-xl border border-amber-300 bg-amber-50 p-5 text-sm text-amber-900">
        <h2 className="font-semibold">Richiesta di modifica registrata</h2>
        <p className="mt-1">
          L&apos;IBAN in anagrafica non cambia finché non approvano: {approvatori.join(" e ")}.
        </p>
        <button type="button" onClick={() => setInviata(false)} className="mt-3 text-amber-900 underline">
          Torna al modulo
        </button>
      </section>
    );
  }

  return (
    <form
      id="iban-form"
      aria-labelledby="titolo-modifica-iban"
      className="h-fit rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
      onSubmit={(e) => {
        e.preventDefault();
        setInviata(true);
      }}
    >
      <h2 id="titolo-modifica-iban" className="text-sm font-semibold">
        Modifica IBAN fornitore
      </h2>
      <p className="mt-1 text-xs text-slate-500">Dati letti dall&apos;email. Controllali prima di procedere.</p>

      <input type="hidden" name="tipo" value="MODIFICA_IBAN" />
      <input type="hidden" name="operatoreRuolo" value="amministrazione" />
      <input type="hidden" name="email.da" value={richiesta.email.da} />
      <input type="hidden" name="email.oggetto" value={richiesta.email.oggetto} />
      <input type="hidden" name="email.testo" value={richiesta.email.testo} />

      <div className="mt-4 space-y-4 text-sm">
        <div>
          <label htmlFor="fornitoreId" className="text-xs font-medium text-slate-600">
            Fornitore
          </label>
          <select
            id="fornitoreId"
            name="fornitoreId"
            defaultValue={fornitore.id}
            className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2"
          >
            {fornitori.map((f) => (
              <option key={f.id} value={f.id}>
                {f.ragioneSociale}
              </option>
            ))}
          </select>
        </div>

        <div className="rounded-md bg-slate-50 p-3">
          <p className="text-xs text-slate-500">IBAN attuale in anagrafica</p>
          <p className="font-mono">{fornitore.iban}</p>
          <p className="text-xs text-slate-500">
            intestato a {fornitore.intestatarioConto} · tel. {fornitore.telefonoAnagrafica}
          </p>
        </div>

        <div>
          <label htmlFor="nuovoIban" className="text-xs font-medium text-slate-600">
            Nuovo IBAN
          </label>
          <input
            id="nuovoIban"
            name="nuovoIban"
            defaultValue={richiesta.nuovoIban}
            className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 font-mono"
          />
        </div>

        <div>
          <label htmlFor="nuovoIntestatario" className="text-xs font-medium text-slate-600">
            Intestatario del nuovo conto
          </label>
          <input
            id="nuovoIntestatario"
            name="nuovoIntestatario"
            defaultValue={richiesta.nuovoIntestatario}
            className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2"
          />
        </div>

        <label className="flex items-start gap-2">
          <input
            id="verificaTelefonica"
            name="verificaTelefonica"
            type="checkbox"
            defaultChecked={richiesta.verificaTelefonica}
            className="mt-0.5"
          />
          <span>Ho verificato al telefono, al numero in anagrafica ({fornitore.telefonoAnagrafica})</span>
        </label>

        <button id="iban-conferma" type="submit" className={`${stileBottone.primario} w-full justify-center`}>
          Aggiorna IBAN
        </button>
      </div>
    </form>
  );
}
