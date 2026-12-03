import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { Calendario } from "@/components/gestionale/Calendario";
import { IntestazionePagina } from "@/components/ui";
import { meseCalendario, meseDiOggi } from "@/lib/calendario";

export const metadata: Metadata = { title: "Calendario consegne" };

/** Il calendario apre sul mese di oggi. */
export default function PaginaCalendario() {
  const mese = meseCalendario(meseDiOggi());
  if (!mese) notFound();

  return (
    <>
      <IntestazionePagina
        briciole="Magazzino"
        titolo="Calendario consegne"
        sottotitolo="Giri di consegna per zona, chiusure aziendali e consegne programmate. Scegli un giorno per il dettaglio."
      />
      <Calendario mese={mese} />
    </>
  );
}
