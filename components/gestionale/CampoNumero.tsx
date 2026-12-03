"use client";

import type { ReactNode } from "react";

import { stileCampo, stileEtichetta } from "@/components/ui";
import { leggiNumero, scriviNumero } from "@/lib/calcoli";

/**
 * Casella per numeri, pensata per chi scrive in fretta:
 * - è una casella di testo con tastierino numerico: niente frecce, niente rotellina che cambia il valore;
 * - accetta la virgola italiana ("9,16") e il punto ("9.16");
 * - al clic seleziona tutto, così si scrive sopra il valore invece di aggiungere cifre ("9" non diventa "90");
 * - con `decimali`, uscendo dalla casella riscrive il numero per intero ("90" → "90,00");
 * - se il testo non è un numero, bordo rosso e messaggio sotto.
 * `id` e `name` coincidono: chi si aggancia al CRM trova la casella con [name="…"] o #… .
 */
export function CampoNumero({
  id,
  etichetta,
  valore,
  onCambia,
  suffisso,
  aiuto,
  decimali,
  max,
  obbligatorio = false,
}: {
  id: string;
  etichetta: string;
  valore: string;
  onCambia: (valore: string) => void;
  /** Unità mostrata dentro la casella: "€", "%", "m", "pz" */
  suffisso?: string;
  /** Testo d'aiuto sotto la casella, per esempio il prezzo proposto */
  aiuto?: ReactNode;
  decimali?: number;
  max?: number;
  obbligatorio?: boolean;
}) {
  const n = leggiNumero(valore);
  const vuoto = valore.trim() === "";
  const errore =
    !vuoto && n === null
      ? "Scrivi solo un numero, per esempio 9,16"
      : n !== null && max !== undefined && n > max
        ? `Al massimo ${max}`
        : null;
  const idAiuto = `${id}-aiuto`;

  return (
    <div>
      <label htmlFor={id} className={stileEtichetta}>
        {etichetta}
      </label>
      <div className="relative">
        <input
          id={id}
          name={id}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          spellCheck={false}
          required={obbligatorio}
          value={valore}
          aria-invalid={errore ? true : undefined}
          aria-describedby={errore || aiuto ? idAiuto : undefined}
          onFocus={(e) => e.currentTarget.select()}
          onChange={(e) => onCambia(e.target.value)}
          onBlur={() => {
            if (decimali !== undefined && n !== null) {
              const riscritto = scriviNumero(n, decimali);
              if (riscritto !== valore) onCambia(riscritto);
            }
          }}
          className={`${stileCampo} cifre text-right text-lg font-semibold ${suffisso ? "pr-11" : ""}`}
        />
        {suffisso && (
          <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm font-medium text-slate-500" aria-hidden>
            {suffisso}
          </span>
        )}
      </div>
      {errore ? (
        <p id={idAiuto} className="mt-1 text-xs font-medium text-red-700">
          {errore}
        </p>
      ) : aiuto ? (
        <p id={idAiuto} className="cifre mt-1 text-xs text-slate-500">
          {aiuto}
        </p>
      ) : null}
    </div>
  );
}
