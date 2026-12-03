import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { ModuloDdtDaUrl, type DatiModuloDdt } from "@/components/gestionale/ModuloDdt";
import { IntestazionePagina } from "@/components/ui";
import { azienda, calendario, casi, clienti, giacenza, OGGI, OPERATORE_RUOLO, prodotti, prossimoNumeroDdt } from "@/lib/dati";
import type { Ddt } from "@/lib/dati/tipi";

export const metadata: Metadata = { title: "Nuovo DDT" };

export default function NuovoDdt() {
  // Solo quello che serve al modulo, già pronto: il resto dei dati resta sul server.
  const dati: DatiModuloDdt = {
    numero: prossimoNumeroDdt(),
    oggi: OGGI,
    operatoreRuolo: OPERATORE_RUOLO,
    etichettaRuolo: azienda.ruoli[OPERATORE_RUOLO].etichetta,
    clienti: clienti.map((c) => ({
      id: c.id,
      ragioneSociale: c.ragioneSociale,
      partitaIva: c.partitaIva,
      citta: c.citta,
      zona: c.zona,
      nomeZona: calendario.zone[c.zona].nome,
      giorniGiro: calendario.zone[c.zona].giorni,
      chiusuraSettimanale: c.chiusuraSettimanale,
      scontoConcordatoPct: c.scontoConcordatoPct,
      pagamento: c.pagamento,
      fido: c.fido,
      esposizione: c.esposizione,
      scaduto: c.scaduto,
    })),
    prodotti: prodotti.map((p) => {
      const g = giacenza(p.codice);
      return {
        codice: p.codice,
        descrizione: p.descrizione,
        categoria: p.categoria,
        um: p.um,
        prezzo: p.prezzo,
        confezione: p.confezione,
        stato: p.stato,
        disponibile: g ? g.giacenza - g.impegnato : 0,
      };
    }),
    // Casi di prova (dati/casi.json): caricano un DDT già compilato, per le prove e la demo.
    casi: casi
      .filter((c) => c.documento.tipo === "DDT")
      .map((c) => ({ id: c.id, titolo: c.titolo, documento: c.documento as Ddt })),
  };

  return (
    <>
      <IntestazionePagina
        briciole={
          <Link href="/ddt" className="hover:underline">
            Documenti
          </Link>
        }
        titolo="Nuovo DDT"
        sottotitolo={`Documento di trasporto ${dati.numero} · serie 2026`}
      />
      {/* ?cliente=CL001 e ?caso=CASO-03 arrivano dall'URL: il modulo si carica dentro Suspense. */}
      <Suspense fallback={<p className="text-sm text-slate-500">Caricamento del modulo…</p>}>
        <ModuloDdtDaUrl dati={dati} />
      </Suspense>
    </>
  );
}
