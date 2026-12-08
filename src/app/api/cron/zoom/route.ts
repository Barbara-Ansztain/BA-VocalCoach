import { createAdminClient } from "@/lib/supabase/server";
import { sincronizarZoom } from "@/lib/zoom-bot";

// Lo llama todos los días a las 7:00 un programado de Supabase (pg_cron, migración 0020).
// Crea las reuniones de Zoom que falten y borra las de clases canceladas o presenciales.
// La clave vive en la base (Vault): no hace falta configurar nada en el hosting.
// CRON_SECRET sigue sirviendo para llamarlo a mano, si está cargado.
export async function GET(req: Request) {
  const token = req.headers.get("authorization")?.replace(/^Bearer /, "") ?? "";
  const manual = !!process.env.CRON_SECRET && token === process.env.CRON_SECRET;
  const bot = !manual && token.length > 0 && (await createAdminClient().rpc("cron_token_valido", { t: token })).data === true;
  if (!manual && !bot) return Response.json({ error: "No autorizado" }, { status: 401 });
  return Response.json(await sincronizarZoom());
}
