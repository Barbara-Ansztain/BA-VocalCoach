// Bot de Zoom: todos los días a las 7:00 (hora de Argentina) le pide a la app que cree
// las reuniones que falten para las clases online de las próximas 4 semanas.
export default async function zoomDiario() {
  const sitio = process.env.URL;
  const secreto = process.env.CRON_SECRET;
  if (!sitio || !secreto) return new Response("Falta URL o CRON_SECRET", { status: 500 });
  const res = await fetch(`${sitio}/api/cron/zoom`, { headers: { authorization: `Bearer ${secreto}` } });
  return new Response(await res.text(), { status: res.status });
}

export const config = { schedule: "0 10 * * *" };
