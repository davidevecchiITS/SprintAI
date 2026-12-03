export interface VoceMenu {
  href: string;
  etichetta: string;
  /** id HTML stabile, per esempio "menu.ddt-nuovo": serve a chi si aggancia al CRM. */
  id: string;
}

// Le etichette seguono le procedure aziendali (per esempio «Documenti › Nuovo DDT»).
export const VOCI_MENU: { gruppo: string; voci: VoceMenu[] }[] = [
  {
    gruppo: "Vendite",
    voci: [
      { href: "/", id: "menu.scrivania", etichetta: "Scrivania" },
      { href: "/clienti", id: "menu.clienti", etichetta: "Clienti" },
    ],
  },
  {
    gruppo: "Documenti",
    voci: [
      { href: "/ddt", id: "menu.ddt", etichetta: "Elenco DDT" },
      { href: "/ddt/nuovo", id: "menu.ddt-nuovo", etichetta: "Nuovo DDT" },
    ],
  },
  {
    gruppo: "Magazzino",
    voci: [
      { href: "/prodotti", id: "menu.prodotti", etichetta: "Listino e giacenze" },
      { href: "/calendario", id: "menu.calendario", etichetta: "Calendario" },
    ],
  },
  {
    gruppo: "Amministrazione",
    voci: [
      { href: "/fornitori", id: "menu.fornitori", etichetta: "Fornitori" },
      { href: "/posta", id: "menu.posta", etichetta: "Posta" },
    ],
  },
];

export function voceAttiva(href: string, percorso: string | null) {
  if (percorso === null) return false;
  if (href === "/") return percorso === "/";
  if (href === "/ddt") return percorso === "/ddt"; // non si accende su /ddt/nuovo
  return percorso === href || percorso.startsWith(`${href}/`);
}
