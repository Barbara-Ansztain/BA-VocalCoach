import { createAdminClient } from "./supabase/server";
import { horariosLibres } from "./agenda";
import { avisoATiempo, DURACION_CLASE_MIN } from "./reglas";
import { getConfig, getPrecios } from "./config";
import { borrarReunionZoom } from "./zoom";
import { asegurarReunion } from "./zoom-bot";
import { mailClaseAgendada } from "./email";

// Reservas y reprogramaciones. El alumno manda un pedido (solicitud) y la profe lo aprueba;
// recién al aprobar se usan estas funciones para crear la clase en la agenda.

export const CUPO_MENSUAL = { mensual_2: 2, mensual_4: 4 } as const;

export type AlumnoReserva = { id: string; full_name: string; email: string | null; modality: "presencial" | "online"; plan: string; profe_id: string | null };

export async function alumnoPorId(id: string) {
  const { data } = await createAdminClient().from("profiles").select("id, full_name, email, modality, plan, profe_id").eq("id", id).single();
  return data as AlumnoReserva | null;
}

export async function horarioLibre(inicio: string) {
  return (await horariosLibres(60)).some((l) => Date.parse(l) === Date.parse(inicio));
}

function siguienteMes(mes: string) {
  const [a, m] = mes.split("-").map(Number);
  return `${new Date(Date.UTC(a, m, 1)).toISOString().slice(0, 7)}-01T00:00:00-03:00`;
}

/** Si el alumno mensual ya usó sus clases de ese mes, devuelve el aviso; si no, null. */
export async function excedeCupo(alumno: AlumnoReserva, inicio: string) {
  if (!(alumno.plan in CUPO_MENSUAL)) return null;
  const cupo = CUPO_MENSUAL[alumno.plan as keyof typeof CUPO_MENSUAL];
  const mes = inicio.slice(0, 7);
  const { count } = await createAdminClient().from("lessons").select("id", { count: "exact", head: true })
    .eq("student_id", alumno.id).in("status", ["reservada", "asistio", "perdida"])
    .gte("starts_at", `${mes}-01T00:00:00-03:00`).lt("starts_at", siguienteMes(mes));
  return (count ?? 0) >= cupo ? `ya tiene sus ${cupo} clases de ese mes` : null;
}

async function crearClase(alumno: AlumnoReserva, inicio: string, reprogramadaDe?: string, duracion?: number, reunion?: { id: string | null; url: string | null }) {
  const db = createAdminClient();
  // Duración: la de la clase que se reprograma, o la de su horario fijo (ej. 1 h 30), o 1 hora
  const minutos = duracion ?? (await db.from("student_slots").select("duration_min").eq("student_id", alumno.id).order("duration_min", { ascending: false }).limit(1).maybeSingle()).data?.duration_min ?? DURACION_CLASE_MIN;
  let zoom: { id: string; joinUrl: string } | null = null;
  if (alumno.modality === "online") {
    // Si viene de reprogramar, se mueve la misma reunión (el link no cambia)
    zoom = await asegurarReunion({ id: "", starts_at: inicio, duration_min: minutos, zoom_meeting_id: reunion?.id ?? null, zoom_join_url: reunion?.url ?? null, profiles: { full_name: alumno.full_name } });
  }
  const { data: clase, error } = await db.from("lessons").insert({
    student_id: alumno.id, profe_id: alumno.profe_id, starts_at: inicio, modality: alumno.modality, duration_min: minutos,
    zoom_join_url: zoom?.joinUrl ?? null, zoom_meeting_id: zoom?.id ?? null, rescheduled_from: reprogramadaDe ?? null,
  }).select().single();
  if (error) {
    if (zoom && zoom.id !== reunion?.id) await borrarReunionZoom(zoom.id);
    return { error: "Ese horario ya está ocupado." as const };
  }
  await mailClaseAgendada({
    to: alumno.email, nombre: alumno.full_name.split(" ")[0] || alumno.full_name, inicio,
    modalidad: alumno.modality, zoomUrl: zoom?.joinUrl, reprogramada: !!reprogramadaDe,
  }).catch(console.error);
  return { clase };
}

/** Crea la clase pedida (la profe la aprobó). */
export async function confirmarReserva(alumno: AlumnoReserva, inicio: string) {
  if (!(await horarioLibre(inicio))) return { error: "Ese horario ya no está libre." };
  const cupo = await excedeCupo(alumno, inicio);
  if (cupo) return { error: `No se puede: ${cupo}.` };
  const r = await crearClase(alumno, inicio);
  if ("error" in r) return { error: r.error };
  if (alumno.plan === "suelta") {
    await createAdminClient().from("payments").insert({ student_id: alumno.id, kind: "suelta", lesson_id: r.clase.id, amount: (await getPrecios(inicio, alumno.profe_id ?? undefined)).suelta });
  }
  return { ok: true as const };
}

/** Mueve una clase al horario pedido (la profe lo aprobó). */
export async function confirmarReprogramacion(alumno: AlumnoReserva, claseId: string, inicio: string) {
  const db = createAdminClient();
  const { data: clase } = await db.from("lessons").select("*").eq("id", claseId).eq("student_id", alumno.id).single();
  if (!clase || clase.status !== "reservada") return { error: "La clase a reprogramar ya no está reservada." };
  if (!(await horarioLibre(inicio))) return { error: "Ese horario ya no está libre." };
  // La reunión de Zoom pasa a la clase nueva: se la saca a la vieja para que el bot no la borre
  await db.from("lessons").update({ status: "reprogramada", cancelled_at: new Date().toISOString(), zoom_meeting_id: null, zoom_join_url: null }).eq("id", clase.id);
  const r = await crearClase(alumno, inicio, clase.id, clase.duration_min, { id: clase.zoom_meeting_id, url: clase.zoom_join_url });
  if ("error" in r) {
    await db.from("lessons").update({ status: "reservada", cancelled_at: null, zoom_meeting_id: clase.zoom_meeting_id, zoom_join_url: clase.zoom_join_url }).eq("id", clase.id);
    if (clase.zoom_meeting_id) await asegurarReunion(clase);
    return { error: r.error };
  }
  await db.from("payments").update({ lesson_id: r.clase.id }).eq("lesson_id", clase.id);
  return { ok: true as const };
}

/** ¿Todavía está a tiempo de reprogramar esa clase? */
export async function aTiempoDeReprogramar(startsAt: string, profe?: string) {
  return avisoATiempo(startsAt, await getConfig(profe));
}
