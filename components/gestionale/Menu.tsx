"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { VOCI_MENU, voceAttiva } from "./voci-menu";

/** Menu laterale. Senza percorso (durante il prerender) nessuna voce è accesa. */
export function ElencoMenu({ percorso, nonLette }: { percorso: string | null; nonLette: number }) {
  return (
    <nav aria-label="Menu principale" className="flex flex-col gap-5 px-3 py-4">
      {VOCI_MENU.map((g) => (
        <div key={g.gruppo}>
          <p className="px-3 pb-1 text-xs font-semibold tracking-wide text-slate-400 uppercase">{g.gruppo}</p>
          <ul className="flex flex-col gap-0.5">
            {g.voci.map((v) => {
              const attiva = voceAttiva(v.href, percorso);
              return (
                <li key={v.href}>
                  <Link
                    href={v.href}
                    id={v.id}
                    aria-current={attiva ? "page" : undefined}
                    className={`flex items-center justify-between rounded-md px-3 py-2 text-sm transition-colors ${
                      attiva ? "bg-slate-800 font-medium text-white" : "text-slate-300 hover:bg-slate-800/60 hover:text-white"
                    }`}
                  >
                    {v.etichetta}
                    {v.href === "/posta" && nonLette > 0 && (
                      <span className="rounded-full bg-amber-400 px-2 text-xs font-semibold text-slate-900">{nonLette}</span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

export function Menu({ nonLette }: { nonLette: number }) {
  const percorso = usePathname();
  return <ElencoMenu percorso={percorso} nonLette={nonLette} />;
}
