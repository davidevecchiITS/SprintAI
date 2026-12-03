import type { Metadata } from "next";

import { TabellaClienti } from "@/components/gestionale/TabellaClienti";
import { IntestazionePagina } from "@/components/ui";
import { calendario, clienti } from "@/lib/dati";

export const metadata: Metadata = { title: "Clienti" };

export default function PaginaClienti() {
  const righe = clienti.map((c) => ({
    id: c.id,
    ragioneSociale: c.ragioneSociale,
    partitaIva: c.partitaIva,
    categoria: c.categoria,
    citta: c.citta,
    zona: c.zona,
    nomeZona: calendario.zone[c.zona].nome,
    referente: c.referente.nome,
    telefono: c.referente.telefono,
    fido: c.fido,
    esposizione: c.esposizione,
    scaduto: c.scaduto,
  }));

  return (
    <>
      <IntestazionePagina titolo="Clienti" sottotitolo={`${clienti.length} clienti in anagrafica`} />
      <TabellaClienti righe={righe} />
    </>
  );
}
