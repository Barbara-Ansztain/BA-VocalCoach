import { sincronizarZoom } from "@/lib/zoom-bot";

// Lo llama todos los días la función programada de Netlify (netlify/functions/zoom-diario.mts).
// Crea las reuniones de Zoom que falten y borra las de clases canceladas o presenciales.
export async function GET(req: Request) {
  const secreto = process.env.CRON_SECRET;
  if (!secreto || req.headers.get("authorization") !== `Bearer ${secreto}`) {
    return Response.json({ error: "No autorizado" }, { status: 401 });
  }
  const r = await sincronizarZoom();
  return Response.json(r);
}
