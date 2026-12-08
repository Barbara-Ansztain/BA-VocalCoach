import { createAdminClient } from "@/lib/supabase/server";

// Calendario de clases para suscribirse desde Google Calendar ("Agregar desde URL").
// El link es privado: lleva un código propio de cada profe que se puede regenerar en Configuración.

const fechaIcs = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
const texto = (s: string) => s.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/[,;]/g, (m) => `\\${m}`);
/** Las líneas de un .ics no pueden pasar de 75 caracteres: se cortan y siguen con un espacio. */
const plegar = (l: string) => l.match(/.{1,60}/gu)!.join("\r\n ");

export async function GET(_: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const codigo = token.replace(/\.ics$/, "");
  if (!/^[0-9a-f-]{36}$/i.test(codigo)) return new Response("No encontrado", { status: 404 });
  const db = createAdminClient();
  const { data: profe } = await db.from("profiles").select("id, full_name").eq("calendario_token", codigo).eq("role", "admin").maybeSingle();
  if (!profe) return new Response("No encontrado", { status: 404 });

  const desde = new Date(Date.now() - 30 * 86_400_000).toISOString();
  const hasta = new Date(Date.now() + 120 * 86_400_000).toISOString();
  const { data: clases } = await db.from("lessons")
    .select("id, starts_at, duration_min, modality, status, zoom_join_url, nota, profiles!lessons_student_id_fkey(full_name, phone)")
    .eq("profe_id", profe.id).in("status", ["reservada", "asistio"]).gte("starts_at", desde).lte("starts_at", hasta).order("starts_at");

  const ahora = fechaIcs(new Date());
  const eventos = (clases ?? []).map((c) => {
    const alumno = (c.profiles as unknown as { full_name: string; phone: string | null } | null);
    const inicio = new Date(c.starts_at);
    const fin = new Date(inicio.getTime() + c.duration_min * 60_000);
    const online = c.modality === "online";
    const detalle = [online ? "Clase online" : "Clase presencial", c.zoom_join_url ? `Zoom: ${c.zoom_join_url}` : "", alumno?.phone ? `WhatsApp: ${alumno.phone}` : "", c.nota ?? ""].filter(Boolean).join("\n");
    return [
      "BEGIN:VEVENT",
      `UID:${c.id}@bavocalcoach`,
      `DTSTAMP:${ahora}`,
      `DTSTART:${fechaIcs(inicio)}`,
      `DTEND:${fechaIcs(fin)}`,
      `SUMMARY:${texto(`🎤 ${alumno?.full_name ?? "Clase"}${online ? " (online)" : ""}`)}`,
      `DESCRIPTION:${texto(detalle)}`,
      `LOCATION:${texto(c.zoom_join_url ?? (online ? "Online" : "Presencial"))}`,
      ...(c.zoom_join_url ? [`URL:${c.zoom_join_url}`] : []),
      "END:VEVENT",
    ].map(plegar).join("\r\n");
  });

  const ics = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//BA Vocal Coach//Clases//ES", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
    `X-WR-CALNAME:${texto(`Clases · ${profe.full_name}`)}`, "X-WR-TIMEZONE:America/Argentina/Buenos_Aires", "REFRESH-INTERVAL;VALUE=DURATION:PT1H",
    ...eventos, "END:VCALENDAR",
  ].join("\r\n");
  return new Response(ics, { headers: { "Content-Type": "text/calendar; charset=utf-8", "Cache-Control": "no-store" } });
}
