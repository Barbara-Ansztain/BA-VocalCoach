import { createAdminClient } from "./supabase/server";
import { actualizarReunionZoom, borrarReunionZoom, crearReunionZoom } from "./zoom";

type ClaseZoom = { id: string; starts_at: string; duration_min: number; zoom_meeting_id: string | null; zoom_join_url: string | null; profiles?: { full_name: string } | null };

const tema = (c: ClaseZoom) => `Clase de canto · ${c.profiles?.full_name ?? ""}`.trim();

/**
 * Deja la reunión de Zoom de una clase online en su horario: si ya tiene, la mueve (mismo link);
 * si no tiene o la reunión ya no existe, crea una. Devuelve el link o null si Zoom no está conectado.
 */
export async function asegurarReunion(c: ClaseZoom) {
  const inicio = new Date(c.starts_at);
  if (c.zoom_meeting_id) {
    const ok = await actualizarReunionZoom(c.zoom_meeting_id, { inicio, duracionMin: c.duration_min }).catch(() => false);
    if (ok) return { id: c.zoom_meeting_id, joinUrl: c.zoom_join_url ?? "" };
  }
  return crearReunionZoom({ tema: tema(c), inicio, duracionMin: c.duration_min }).catch((e) => { console.error("[zoom]", e); return null; });
}

/**
 * El bot de Zoom: crea la reunión a toda clase online de las próximas semanas que no tenga link,
 * y borra las reuniones de clases que se cancelaron o pasaron a presencial.
 * Si se pasa profe, solo trabaja con sus clases.
 */
export async function sincronizarZoom({ profe, dias = 28 }: { profe?: string; dias?: number } = {}) {
  const db = createAdminClient();
  const ahora = new Date().toISOString();
  const hasta = new Date(Date.now() + dias * 86_400_000).toISOString();
  let qFaltan = db.from("lessons").select("id, starts_at, duration_min, zoom_meeting_id, zoom_join_url, profiles(full_name)");
  if (profe) qFaltan = qFaltan.eq("profe_id", profe);
  const { data: faltan } = await qFaltan
    .eq("modality", "online").eq("status", "reservada").is("zoom_meeting_id", null).gte("starts_at", ahora).lte("starts_at", hasta);
  let creadas = 0;
  for (const c of (faltan ?? []) as unknown as ClaseZoom[]) {
    const z = await asegurarReunion(c);
    if (!z) break; // Zoom no está conectado: no tiene sentido seguir
    await db.from("lessons").update({ zoom_join_url: z.joinUrl, zoom_meeting_id: z.id }).eq("id", c.id);
    creadas++;
  }

  // Las reuniones que ya existen se acomodan al horario de la clase (corrige las que quedaron corridas)
  let qExisten = db.from("lessons").select("id, starts_at, duration_min, zoom_meeting_id, zoom_join_url");
  if (profe) qExisten = qExisten.eq("profe_id", profe);
  const { data: existen } = await qExisten
    .eq("modality", "online").eq("status", "reservada").not("zoom_meeting_id", "is", null).gte("starts_at", ahora).lte("starts_at", hasta);
  let actualizadas = 0;
  for (const c of (existen ?? []) as ClaseZoom[]) {
    const ok = await actualizarReunionZoom(c.zoom_meeting_id!, { inicio: new Date(c.starts_at), duracionMin: c.duration_min }).catch(() => false);
    if (ok) actualizadas++;
    else await db.from("lessons").update({ zoom_meeting_id: null, zoom_join_url: null }).eq("id", c.id); // ya no existe: el próximo pase la recrea
  }

  let qSobran = db.from("lessons").select("id, zoom_meeting_id");
  if (profe) qSobran = qSobran.eq("profe_id", profe);
  const { data: sobran } = await qSobran
    .not("zoom_meeting_id", "is", null).gte("starts_at", ahora).or("modality.eq.presencial,status.in.(cancelada,reprogramada)");
  let borradas = 0;
  for (const c of sobran ?? []) {
    await borrarReunionZoom(c.zoom_meeting_id!).catch(() => {});
    await db.from("lessons").update({ zoom_join_url: null, zoom_meeting_id: null }).eq("id", c.id);
    borradas++;
  }
  return { creadas, actualizadas, borradas };
}
