import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { ElencoMenu, Menu } from "@/components/gestionale/Menu";
import KobiGuardiano from "@/components/mascotte/KobiGuardiano";
import { azienda, datiGuardiano, OGGI, OPERATORE_RUOLO, posta } from "@/lib/dati";
import { dataEstesa } from "@/lib/formato";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Gestionale · Elettroforniture Lametine", template: "%s · Elettroforniture Lametine" },
  description: "CRM e documenti di trasporto di Elettroforniture Lametine S.r.l. (dati di fantasia per AI Sprint).",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  const nonLette = posta.filter((e) => !e.letta).length;
  const ruolo = azienda.ruoli[OPERATORE_RUOLO].etichetta;

  return (
    <html lang="it" className="h-full">
      <body className="h-full overflow-hidden">
        {/* Interfaccia fissa: menu e intestazione restano fermi, scorre solo il contenuto. */}
        <div className="flex h-dvh overflow-hidden">
          <aside className="flex h-full w-60 shrink-0 flex-col bg-slate-900">
            <Link href="/" className="border-b border-slate-800 px-6 py-5">
              <p className="text-base leading-tight font-semibold text-white">Elettroforniture</p>
              <p className="text-base leading-tight font-semibold text-amber-400">Lametine</p>
              <p className="mt-1 text-xs text-slate-400">Gestionale commerciale</p>
            </Link>
            <div className="flex-1 overflow-y-auto">
              {/* Il percorso arriva solo a richiesta: durante il prerender il menu si mostra senza voce accesa. */}
              <Suspense fallback={<ElencoMenu percorso={null} nonLette={nonLette} />}>
                <Menu nonLette={nonLette} />
              </Suspense>
            </div>
            <p className="border-t border-slate-800 px-6 py-3 text-xs text-slate-500">Dati di fantasia · AI Sprint 2026</p>
          </aside>

          <div className="flex h-full min-w-0 flex-1 flex-col">
            <header className="flex shrink-0 items-center justify-between border-b border-slate-200 bg-white px-8 py-3 text-sm">
              <p className="text-slate-600 first-letter:uppercase">{dataEstesa(OGGI)} 2026</p>
              <p className="text-slate-600">
                Operatore: <span className="font-medium text-slate-900">{ruolo}</span>
              </p>
            </header>
            <main id="contenuto" className="min-w-0 flex-1 overflow-x-hidden overflow-y-auto px-8 py-6">
              {children}
            </main>
          </div>
        </div>
        {/* Kobi: il Guardiano si attiva solo se c'è la mascotte (app desktop di Kobi o <Mascotte />) */}
        <KobiGuardiano dati={datiGuardiano} />
      </body>
    </html>
  );
}
