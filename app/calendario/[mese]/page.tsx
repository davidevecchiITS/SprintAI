import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { Calendario } from "@/components/gestionale/Calendario";
import { IntestazionePagina } from "@/components/ui";
import { meseCalendario, mesiDisponibili } from "@/lib/calendario";

export function generateStaticParams() {
  return mesiDisponibili().map((mese) => ({ mese }));
}

export async function generateMetadata({ params }: PageProps<"/calendario/[mese]">): Promise<Metadata> {
  const { mese } = await params;
  return { title: `Calendario · ${meseCalendario(mese)?.titolo ?? mese}` };
}

/** /calendario/2027-01: un mese del calendario aziendale. */
export default async function PaginaMese({ params }: PageProps<"/calendario/[mese]">) {
  const { mese: chiave } = await params;
  const mese = meseCalendario(chiave);
  if (!mese) notFound();

  return (
    <>
      <IntestazionePagina
        briciole={
          <Link href="/calendario" className="hover:underline">
            Calendario consegne
          </Link>
        }
        titolo={`Calendario consegne · ${mese.titolo}`}
        sottotitolo="Giri di consegna per zona, chiusure aziendali e consegne programmate. Scegli un giorno per il dettaglio."
      />
      <Calendario mese={mese} />
    </>
  );
}
