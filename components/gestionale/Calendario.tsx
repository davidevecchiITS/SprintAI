"use client";

import Link from "next/link";
import { useState } from "react";

import { Bollino, stileBottone } from "@/components/ui";
import type { GiornoCalendario, MeseCalendario } from "@/lib/calendario";
import { euro, giorni } from "@/lib/formato";

const COLORE_ZONA: Record<string, string> = {
  A: "bg-sky-100 text-sky-800 ring-sky-300",
  B: "bg-violet-100 text-violet-800 ring-violet-300",
  C: "bg-emerald-100 text-emerald-800 ring-emerald-300",
  D: "bg-amber-100 text-amber-800 ring-amber-300",
};

const INTESTAZIONE = ["lun", "mar", "mer", "gio", "ven", "sab", "dom"];

const dataLunga = (iso: string) =>
  new Date(`${iso}T12:00:00`).toLocaleDateString("it-IT", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

function Zona({ id, piccola = false }: { id: string; piccola?: boolean }) {
  return (
    <span
      className={`inline-flex items-center justify-center rounded font-semibold ring-1 ${COLORE_ZONA[id]} ${
        piccola ? "size-5 text-[11px]" : "size-6 text-xs"
      }`}
      title={`Zona ${id}`}
    >
      {id}
    </span>
  );
}

/**
 * Calendario consegne del mese. Id stabili (HTML normale) per chi si aggancia al CRM:
 * #calendario.mese, #calendario.mese-precedente, #calendario.mese-successivo,
 * #calendario.giorno-AAAA-MM-GG, #calendario.dettaglio, #calendario.nuovo-ddt, #calendario.zone
 */
export function Calendario({ mese }: { mese: MeseCalendario }) {
  const giorniDelMese = mese.settimane.flat().filter((g) => g.nelMese);
  const iniziale = giorniDelMese.find((g) => g.oggi) ?? giorniDelMese.find((g) => !g.passato) ?? giorniDelMese[0];
  const [scelto, setScelto] = useState(iniziale.iso);
  const giorno = giorniDelMese.find((g) => g.iso === scelto) ?? iniziale;

  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_22rem]">
      <section
        id="calendario.mese"
        aria-label={`Calendario di ${mese.titolo}`}
        className="min-w-0 rounded-xl border border-slate-200 bg-white shadow-sm"
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3">
          <h2 className="text-base font-semibold first-letter:uppercase">{mese.titolo}</h2>
          <div className="flex gap-2">
            {mese.precedente ? (
              <Link id="calendario.mese-precedente" href={`/calendario/${mese.precedente}`} className={stileBottone.secondario}>
                ‹ Mese precedente
              </Link>
            ) : (
              <span className={`${stileBottone.secondario} pointer-events-none opacity-40`}>‹ Mese precedente</span>
            )}
            {mese.successivo ? (
              <Link id="calendario.mese-successivo" href={`/calendario/${mese.successivo}`} className={stileBottone.secondario}>
                Mese successivo ›
              </Link>
            ) : (
              <span className={`${stileBottone.secondario} pointer-events-none opacity-40`}>Mese successivo ›</span>
            )}
          </div>
        </div>

        <div className="overflow-x-auto">
          <div role="grid" aria-readonly className="min-w-[40rem] p-3">
            <div role="row" className="grid grid-cols-7 gap-1 pb-1">
              {INTESTAZIONE.map((g) => (
                <div key={g} role="columnheader" className="px-2 text-xs font-medium text-slate-500 uppercase">
                  {g}
                </div>
              ))}
            </div>
            {mese.settimane.map((settimana) => (
              <div key={settimana[0].iso} role="row" className="grid grid-cols-7 gap-1">
                {settimana.map((g) => (
                  <CellaGiorno key={g.iso} g={g} scelto={g.iso === giorno.iso} onScegli={() => setScelto(g.iso)} />
                ))}
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-slate-100 px-5 py-3 text-xs text-slate-600">
          <span className="flex items-center gap-1.5">
            <span className="size-3 rounded bg-red-100 ring-1 ring-red-300" /> azienda chiusa
          </span>
          <span className="flex items-center gap-1.5">
            <span className="size-3 rounded bg-amber-50 ring-1 ring-amber-300" /> chiusura pomeridiana
          </span>
          <span className="flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-slate-800" /> consegne programmate
          </span>
          <span className="flex items-center gap-1.5">
            <Zona id="A" piccola /> zone servite dal furgone
          </span>
        </div>
      </section>

      <div className="min-w-0 space-y-6">
        <DettaglioGiorno g={giorno} zone={mese.zone} />

        <section
          id="calendario.zone"
          className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
          aria-label="Zone e giorni di giro"
        >
          <h2 className="text-sm font-semibold">Zone e giorni di giro</h2>
          <ul className="mt-3 space-y-3 text-sm">
            {mese.zone.map((z) => (
              <li key={z.id} className="flex gap-3">
                <Zona id={z.id} />
                <div>
                  <p className="font-medium">{z.nome}</p>
                  <p className="text-slate-600">{giorni(z.giorni)}</p>
                  <p className="text-xs text-slate-500">{z.comuni.join(", ")}</p>
                </div>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-slate-500">Il sabato il banco è aperto la mattina, ma non si consegna.</p>
        </section>
      </div>
    </div>
  );
}

function CellaGiorno({ g, scelto, onScegli }: { g: GiornoCalendario; scelto: boolean; onScegli: () => void }) {
  if (!g.nelMese) return <div role="gridcell" aria-hidden className="min-h-24 rounded-lg bg-slate-50/60" />;

  const fineSettimana = g.giorno === "sab" || g.giorno === "dom";
  const sfondo =
    g.chiusura?.tipo === "intera"
      ? "bg-red-50 ring-red-200"
      : g.chiusura?.tipo === "pomeriggio"
        ? "bg-amber-50 ring-amber-200"
        : fineSettimana
          ? "bg-slate-50 ring-slate-100"
          : "bg-white ring-slate-200";
  const nDdt = g.consegne.reduce((a, c) => a + c.ddt.length, 0);

  return (
    <div role="gridcell" aria-selected={scelto}>
      <button
        id={`calendario.giorno-${g.iso}`}
        type="button"
        onClick={onScegli}
        aria-pressed={scelto}
        aria-label={`${dataLunga(g.iso)}${g.chiusura ? `, ${g.chiusura.motivo}` : ""}${nDdt ? `, ${nDdt} consegne` : ""}`}
        className={`flex min-h-24 w-full flex-col rounded-lg p-1.5 text-left ring-1 transition ${sfondo} ${
          scelto ? "ring-2 ring-slate-900" : "hover:ring-slate-400"
        } ${g.passato ? "opacity-60" : ""}`}
      >
        <span className="flex items-center justify-between">
          <span
            className={`cifre flex size-6 items-center justify-center rounded-full text-sm ${
              g.oggi ? "bg-slate-900 font-semibold text-white" : "text-slate-700"
            }`}
          >
            {g.numero}
          </span>
          {nDdt > 0 && (
            <span className="flex items-center gap-1 text-[11px] font-medium text-slate-700">
              <span className="size-2 rounded-full bg-slate-800" />
              {nDdt}
            </span>
          )}
        </span>
        {g.chiusura && (
          <span
            className={`mt-1 line-clamp-2 text-[11px] leading-tight ${g.chiusura.tipo === "intera" ? "text-red-700" : "text-amber-800"}`}
          >
            {g.chiusura.motivo.split(":")[0]}
          </span>
        )}
        {g.zone.length > 0 && (
          <span className="mt-auto flex flex-wrap gap-0.5 pt-1">
            {g.zone.map((z) => (
              <Zona key={z} id={z} piccola />
            ))}
          </span>
        )}
      </button>
    </div>
  );
}

function DettaglioGiorno({ g, zone }: { g: GiornoCalendario; zone: MeseCalendario["zone"] }) {
  const fineSettimana = g.giorno === "sab" || g.giorno === "dom";
  const siConsegna = !fineSettimana && g.chiusura?.tipo !== "intera";

  return (
    <section id="calendario.dettaglio" aria-live="polite" className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <h2 className="text-base font-semibold first-letter:uppercase">{dataLunga(g.iso)}</h2>

      {g.chiusura && (
        <p
          className={`mt-2 rounded-md px-3 py-2 text-sm ${g.chiusura.tipo === "intera" ? "bg-red-50 text-red-800" : "bg-amber-50 text-amber-900"}`}
        >
          {g.chiusura.motivo}
        </p>
      )}
      {fineSettimana && !g.chiusura && <p className="mt-2 text-sm text-slate-600">Fine settimana: nessuna consegna.</p>}

      <h3 className="mt-4 text-xs font-medium text-slate-500">Zone in giro</h3>
      {g.zone.length > 0 ? (
        <ul className="mt-1 space-y-1 text-sm">
          {g.zone.map((id) => (
            <li key={id} className="flex items-center gap-2">
              <Zona id={id} piccola /> {zone.find((z) => z.id === id)?.nome}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-1 text-sm text-slate-600">Nessuna.</p>
      )}

      <h3 className="mt-4 text-xs font-medium text-slate-500">Consegne programmate</h3>
      {g.consegne.length > 0 ? (
        <ul className="mt-1 space-y-2 text-sm">
          {g.consegne.map((c) => (
            <li key={c.mezzo} className="rounded-md border border-slate-200 p-2">
              <p className="flex items-center gap-2 font-medium">
                <Zona id={c.zona} piccola /> Mezzo {c.mezzo}
              </p>
              {c.ddt.length > 0 ? (
                <ul className="mt-1 space-y-0.5">
                  {c.ddt.map((d) => (
                    <li key={d.numero} className="flex justify-between gap-2">
                      <span>
                        DDT {d.numero}
                        {d.clienteId && (
                          <>
                            {" · "}
                            <Link href={`/clienti/${d.clienteId}`} className="hover:underline">
                              {d.cliente}
                            </Link>
                          </>
                        )}
                      </span>
                      {d.totaleIvato !== undefined && <span className="cifre text-slate-600">{euro(d.totaleIvato)}</span>}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-1 text-slate-500">Giro previsto, ancora nessun DDT.</p>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-1 text-sm text-slate-600">Nessuna.</p>
      )}

      {g.clientiChiusi.length > 0 && (
        <>
          <h3 className="mt-4 text-xs font-medium text-slate-500">Clienti chiusi</h3>
          <ul className="mt-1 flex flex-wrap gap-1">
            {g.clientiChiusi.map((c) => (
              <li key={c.id}>
                <Link href={`/clienti/${c.id}`}>
                  <Bollino tono="avviso">{c.ragioneSociale}</Bollino>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}

      {siConsegna && !g.passato && (
        <Link id="calendario.nuovo-ddt" href={`/ddt/nuovo?data=${g.iso}`} className={`${stileBottone.primario} mt-5 w-full justify-center`}>
          Nuovo DDT con consegna in questo giorno
        </Link>
      )}
    </section>
  );
}
