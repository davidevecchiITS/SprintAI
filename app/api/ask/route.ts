// POST /api/ask — formato di richiesta e risposta in lib/ia/ia.mjs (e lib/ia/LEGGIMI.md).
import { ask } from "@/lib/ia/ia.mjs";

export async function POST(req: Request) {
  const corpo = await req.json().catch(() => ({}));
  return Response.json(await ask(corpo));
}
