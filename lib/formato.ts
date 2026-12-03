// Formattazione in italiano. Funzioni pure, utilizzabili da server e client.

const fmtEuro = new Intl.NumberFormat("it-IT", { style: "currency", currency: "EUR", useGrouping: "always" });
const fmtNum = new Intl.NumberFormat("it-IT", { useGrouping: "always", maximumFractionDigits: 2 });

export const euro = (x: number) => fmtEuro.format(x);
export const num = (x: number) => fmtNum.format(x);
export const pct = (x: number) => `${Math.round(x * 100)}%`;

const aMezzogiorno = (iso: string) => new Date(`${iso.slice(0, 10)}T12:00:00`);

/** "03/12/2026" */
export const data = (iso: string) => aMezzogiorno(iso).toLocaleDateString("it-IT");

/** "giovedì 3 dicembre" */
export const dataEstesa = (iso: string) =>
  aMezzogiorno(iso).toLocaleDateString("it-IT", { weekday: "long", day: "numeric", month: "long" });

/** "08:47" */
export const ora = (isoDateTime: string) =>
  new Date(isoDateTime).toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Rome" });

export const GIORNI_ESTESI: Record<string, string> = {
  lun: "lunedì",
  mar: "martedì",
  mer: "mercoledì",
  gio: "giovedì",
  ven: "venerdì",
  sab: "sabato",
  dom: "domenica",
};

export const giorni = (g: string[]) => g.map((x) => GIORNI_ESTESI[x] ?? x).join(", ");

/** Livello di utilizzo del fido, per colori e bollini. */
export function livelloFido(esposizione: number, fido: number) {
  const quota = fido > 0 ? esposizione / fido : 0;
  return { quota, livello: quota > 1 ? "oltre" : quota > 0.9 ? "alto" : quota > 0.7 ? "medio" : "ok" } as const;
}
