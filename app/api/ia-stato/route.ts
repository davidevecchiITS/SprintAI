// GET /api/ia-stato — { motore, kit, llm, pronto }: i servizi dell'IA rispondono?
import { connection } from "next/server";
import { stato } from "@/lib/ia/ia.mjs";

export async function GET() {
  await connection();   // sempre al momento della richiesta, mai prerenderizzata
  return Response.json(await stato());
}
