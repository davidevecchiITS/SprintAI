// Componenti grafici di base del gestionale. Server Component: niente stato, niente effetti.
import type { ReactNode } from "react";

import { euro, livelloFido, pct } from "@/lib/formato";

export function IntestazionePagina({
  titolo,
  sottotitolo,
  azioni,
  briciole,
}: {
  titolo: string;
  sottotitolo?: ReactNode;
  azioni?: ReactNode;
  briciole?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        {briciole && <p className="mb-1 text-sm text-slate-500">{briciole}</p>}
        <h1 className="text-2xl font-semibold text-slate-900">{titolo}</h1>
        {sottotitolo && <p className="mt-1 text-sm text-slate-600">{sottotitolo}</p>}
      </div>
      {azioni && <div className="flex gap-2">{azioni}</div>}
    </div>
  );
}

export function Riquadro({
  id,
  titolo,
  azioni,
  children,
  className = "",
}: {
  /** id HTML stabile, per chi si aggancia al CRM */
  id?: string;
  titolo?: ReactNode;
  azioni?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section id={id} className={`min-w-0 rounded-xl border border-slate-200 bg-white shadow-sm ${className}`}>
      {titolo && (
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3">
          <h2 className="text-sm font-semibold text-slate-800">{titolo}</h2>
          {azioni}
        </div>
      )}
      {/* Una tabella larga scorre dentro il riquadro, non sposta la pagina. */}
      <div className="overflow-x-auto p-5">{children}</div>
    </section>
  );
}

const TONI = {
  neutro: "bg-slate-100 text-slate-700",
  info: "bg-sky-50 text-sky-800 ring-1 ring-sky-200",
  ok: "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200",
  avviso: "bg-amber-50 text-amber-800 ring-1 ring-amber-200",
  rosso: "bg-red-50 text-red-700 ring-1 ring-red-200",
} as const;

export type Tono = keyof typeof TONI;

export function Bollino({ tono = "neutro", children }: { tono?: Tono; children: ReactNode }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap ${TONI[tono]}`}>
      {children}
    </span>
  );
}

/** Fido ed esposizione: barra colorata e percentuale. */
export function BarraFido({ esposizione, fido, compatta = false }: { esposizione: number; fido: number; compatta?: boolean }) {
  const { quota, livello } = livelloFido(esposizione, fido);
  const colore = { ok: "bg-emerald-500", medio: "bg-sky-500", alto: "bg-amber-500", oltre: "bg-red-600" }[livello];
  return (
    <div className={compatta ? "w-36" : "w-full"}>
      <div
        className="h-2 overflow-hidden rounded-full bg-slate-100"
        role="meter"
        aria-valuemin={0}
        aria-valuemax={fido}
        aria-valuenow={esposizione}
        aria-label={`Esposizione ${euro(esposizione)} su un fido di ${euro(fido)}`}
      >
        <div className={`h-full ${colore}`} style={{ width: `${Math.min(quota, 1) * 100}%` }} />
      </div>
      <p className="cifre mt-1 text-xs text-slate-600">{compatta ? pct(quota) : `${euro(esposizione)} su ${euro(fido)} · ${pct(quota)}`}</p>
    </div>
  );
}

export function Dato({ etichetta, children }: { etichetta: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-slate-500">{etichetta}</dt>
      <dd className="mt-0.5 text-sm text-slate-900">{children}</dd>
    </div>
  );
}

export function Numero({
  etichetta,
  valore,
  nota,
  tono,
}: {
  etichetta: string;
  valore: ReactNode;
  nota?: ReactNode;
  tono?: "rosso" | "avviso";
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <p className="text-xs font-medium text-slate-500">{etichetta}</p>
      <p
        className={`cifre mt-1 text-2xl font-semibold ${tono === "rosso" ? "text-red-700" : tono === "avviso" ? "text-amber-700" : "text-slate-900"}`}
      >
        {valore}
      </p>
      {nota && <p className="mt-1 text-xs text-slate-500">{nota}</p>}
    </div>
  );
}

export const stileTabella = {
  tabella: "w-full text-left text-sm",
  testa: "border-b border-slate-200 text-xs font-medium text-slate-500",
  th: "px-3 py-2 font-medium",
  riga: "border-b border-slate-100 last:border-0 hover:bg-slate-50",
  td: "px-3 py-2.5 align-top",
};

/** Caselle di testo, numeri e menu a tendina: grandi, leggibili, con il bordo rosso se il valore non va. */
export const stileCampo =
  "block w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-base text-slate-900 shadow-xs transition-colors " +
  "placeholder:text-slate-400 hover:border-slate-400 focus:border-sky-600 focus:ring-3 focus:ring-sky-600/20 focus:outline-none " +
  "aria-invalid:border-red-500 aria-invalid:ring-3 aria-invalid:ring-red-500/20 " +
  "read-only:border-slate-200 read-only:bg-slate-50 read-only:text-slate-600 read-only:hover:border-slate-200";

export const stileEtichetta = "mb-1 block text-sm font-medium text-slate-700";

export const stileBottone = {
  primario:
    "inline-flex items-center gap-2 rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700 disabled:opacity-40",
  secondario:
    "inline-flex items-center gap-2 rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50",
};
