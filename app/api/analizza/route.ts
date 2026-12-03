// POST /api/analizza — un file di testo trascinato su Kobi: {nome, testo} → vedi analizza() in lib/ia/ia.mjs.
// L'email di cambio IBAN passa dalla regola R10 (controlla di regole.mjs), il resto lo legge l'IA locale.
import { analizza } from "@/lib/ia/ia.mjs";
import { controlla } from "@/elettroforniture-lametine/scripts/regole.mjs";
import { datiGuardiano } from "@/lib/dati";

export async function POST(req: Request) {
  const corpo = await req.json().catch(() => ({}));
  return Response.json(await analizza(corpo, { dati: datiGuardiano, controlla }));
}
