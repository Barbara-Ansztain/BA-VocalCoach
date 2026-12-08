"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAlumno } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/server";
import { horariosLibres } from "@/lib/agenda";
import { avisoATiempo, conceptoPago, DURACION_CLASE_MIN, NOMBRE_PLAN, recargoCuota, finSinRecargo, recargoMp } from "@/lib/reglas";
import { getConfig, getPrecios } from "@/lib/config";
import { borrarReunionZoom, crearReunionZoom } from "@/lib/zoom";
import { asegurarReunion } from "@/lib/zoom-bot";
import { mailClaseAgendada } from "@/lib/email";
import { crearPreferencia } from "@/lib/mercadopago";
import { leerDatos } from "@/lib/datos-alumno";

const CUPO_MENSUAL = { mensual_2: 2, mensual_4: 4 } as const;

export type Resultado = { error?: string; ok?: string };

async function crearClase(alumno: Awaited<ReturnType<typeof requireAlumno>>, inicio: string, reprogramadaDe?: string, duracion?: number, reunion?: { id: string | null; url: string | null }) {
  const db = createAdminClient();
  // Duración: la de la clase que se reprograma, o la de su horario fijo (ej. 1 h 30), o 1 hora
  const minutos = duracion ?? (await db.from("student_slots").select("duration_min").eq("student_id", alumno.id).order("duration_min", { ascending: false }).limit(1).maybeSingle()).data?.duration_min ?? DURACION_CLASE_MIN;
  let zoom: { id: string; joinUrl: string } | null = null;
  if (alumno.modality === "online") {
    // Si viene de reprogramar, se mueve la misma reunión (el link no cambia)
    zoom = await asegurarReunion({ id: "", starts_at: inicio, duration_min: minutos, zoom_meeting_id: reunion?.id ?? null, zoom_join_url: reunion?.url ?? null, profiles: { full_name: alumno.full_name } });
  }
  const { data: clase, error } = await db.from("lessons").insert({
    student_id: alumno.id, starts_at: inicio, modality: alumno.modality, duration_min: minutos,
    zoom_join_url: zoom?.joinUrl ?? null, zoom_meeting_id: zoom?.id ?? null, rescheduled_from: reprogramadaDe ?? null,
  }).select().single();
  if (error) {
    if (zoom && zoom.id !== reunion?.id) await borrarReunionZoom(zoom.id);
    return { error: "Ese horario se acaba de ocupar. Elegí otro." as const };
  }
  await mailClaseAgendada({
    to: alumno.email, nombre: alumno.full_name.split(" ")[0] || alumno.full_name, inicio,
    modalidad: alumno.modality, zoomUrl: zoom?.joinUrl, reprogramada: !!reprogramadaDe,
  }).catch(console.error);
  return { clase };
}

async function validarHorario(inicio: string) {
  const libres = await horariosLibres();
  return libres.some((l) => Date.parse(l) === Date.parse(inicio));
}

export async function reservar(_: Resultado, form: FormData): Promise<Resultado> {
  const alumno = await requireAlumno();
  const inicio = String(form.get("inicio"));
  if (!(await validarHorario(inicio))) return { error: "Ese horario ya no está disponible." };

  const db = createAdminClient();
  if (alumno.plan !== "suelta") {
    const mes = inicio.slice(0, 7);
    const { count } = await db.from("lessons").select("id", { count: "exact", head: true })
      .eq("student_id", alumno.id).in("status", ["reservada", "asistio", "perdida"])
      .gte("starts_at", `${mes}-01T00:00:00-03:00`).lt("starts_at", siguienteMes(mes));
    if ((count ?? 0) >= CUPO_MENSUAL[alumno.plan]) {
      return { error: `Ya tenés tus ${CUPO_MENSUAL[alumno.plan]} clases de ese mes. Si necesitás una extra, escribile a Barbi.` };
    }
  }

  const r = await crearClase(alumno, inicio);
  if ("error" in r) return { error: r.error };
  if (alumno.plan === "suelta") {
    await db.from("payments").insert({ student_id: alumno.id, kind: "suelta", lesson_id: r.clase.id, amount: (await getPrecios(inicio)).suelta });
  }
  revalidatePath("/alumno");
  redirect("/alumno?reservada=1");
}

function siguienteMes(mes: string) {
  const [a, m] = mes.split("-").map(Number);
  const d = new Date(Date.UTC(a, m, 1));
  return `${d.toISOString().slice(0, 7)}-01T00:00:00-03:00`;
}

async function claseDelAlumno(id: string, alumnoId: string) {
  const { data } = await createAdminClient().from("lessons").select("*").eq("id", id).eq("student_id", alumnoId).single();
  return data;
}

/** Cancelar: con 24 h o más se puede recuperar; con menos, la clase se pierde (mensual) o se abona igual (suelta). */
export async function cancelar(form: FormData) {
  const alumno = await requireAlumno();
  const clase = await claseDelAlumno(String(form.get("id")), alumno.id);
  if (!clase || clase.status !== "reservada") return;
  const db = createAdminClient();
  const aTiempo = avisoATiempo(clase.starts_at, await getConfig());
  await db.from("lessons").update({ status: aTiempo ? "cancelada" : "perdida", cancelled_at: new Date().toISOString() }).eq("id", clase.id);
  if (aTiempo) {
    if (clase.zoom_meeting_id) {
      await borrarReunionZoom(clase.zoom_meeting_id).catch(() => {});
      await db.from("lessons").update({ zoom_meeting_id: null, zoom_join_url: null }).eq("id", clase.id);
    }
    // Clase suelta cancelada a tiempo: no se cobra.
    await db.from("payments").update({ status: "anulado" }).eq("lesson_id", clase.id).eq("status", "pendiente");
  }
  revalidatePath("/alumno");
}

export async function reprogramar(_: Resultado, form: FormData): Promise<Resultado> {
  const alumno = await requireAlumno();
  const clase = await claseDelAlumno(String(form.get("id")), alumno.id);
  const inicio = String(form.get("inicio"));
  if (!clase || clase.status !== "reservada") return { error: "No encontramos esa clase." };
  const cfg = await getConfig();
  if (!avisoATiempo(clase.starts_at, cfg)) return { error: `Falta menos de ${cfg.horasAviso} h: ya no se puede reprogramar.` };
  if (!(await validarHorario(inicio))) return { error: "Ese horario ya no está disponible." };

  const db = createAdminClient();
  // La reunión de Zoom pasa a la clase nueva: se la saca a la vieja para que el bot no la borre
  await db.from("lessons").update({ status: "reprogramada", cancelled_at: new Date().toISOString(), zoom_meeting_id: null, zoom_join_url: null }).eq("id", clase.id);
  const r = await crearClase(alumno, inicio, clase.id, clase.duration_min, { id: clase.zoom_meeting_id, url: clase.zoom_join_url });
  if ("error" in r) {
    await db.from("lessons").update({ status: "reservada", cancelled_at: null, zoom_meeting_id: clase.zoom_meeting_id, zoom_join_url: clase.zoom_join_url }).eq("id", clase.id);
    if (clase.zoom_meeting_id) await asegurarReunion(clase);
    return { error: r.error };
  }
  await db.from("payments").update({ lesson_id: r.clase.id }).eq("lesson_id", clase.id);
  revalidatePath("/alumno");
  redirect("/alumno?reprogramada=1");
}

async function pagoDelAlumno(id: string, alumnoId: string) {
  const { data } = await createAdminClient().from("payments").select("*").eq("id", id).eq("student_id", alumnoId).single();
  return data;
}

export async function pagarConMercadoPago(form: FormData) {
  const alumno = await requireAlumno();
  const pago = await pagoDelAlumno(String(form.get("id")), alumno.id);
  if (!pago || pago.status !== "pendiente") return;
  const cfg = await getConfig();
  const conRecargo = pago.kind === "mensual" && pago.period && pago.aplica_recargo !== false;
  const recargo = conRecargo ? recargoCuota(pago.amount, pago.period, cfg) : 0;
  const titulo = conceptoPago(pago) + (pago.kind === "mensual" ? ` · ${NOMBRE_PLAN[alumno.plan]}` : "");
  // Los precios son para transferencia o efectivo: con Mercado Pago se suma su recargo (sobre el total, recargo por mora incluido)
  const extraMp = recargoMp(pago.amount + recargo, cfg.recargoMpPct);
  const pref = await crearPreferencia({
    pagoId: pago.id, titulo: titulo + (extraMp ? ` (incluye ${cfg.recargoMpPct}% por pago con Mercado Pago)` : ""), monto: pago.amount + recargo + extraMp, email: alumno.email ?? undefined,
    venceEl: conRecargo && recargo === 0 ? finSinRecargo(pago.period, cfg.diaVencimiento) : undefined,
  });
  await createAdminClient().from("payments").update({ mp_preference_id: pref.id, surcharge: recargo + extraMp }).eq("id", pago.id);
  redirect(pref.url);
}

const TIPOS_COMPROBANTE = ["image/jpeg", "image/png", "image/webp", "application/pdf"];

export async function subirComprobante(_: Resultado, form: FormData): Promise<Resultado> {
  const alumno = await requireAlumno();
  const pago = await pagoDelAlumno(String(form.get("id")), alumno.id);
  const archivo = form.get("archivo");
  if (!pago || pago.status === "anulado") return { error: "No encontramos ese pago." };
  if (!(archivo instanceof File) || archivo.size === 0) return { error: "Elegí el comprobante." };
  if (!TIPOS_COMPROBANTE.includes(archivo.type) || archivo.size > 5_000_000) return { error: "Subí una foto, captura o PDF de hasta 5 MB." };
  const elegido = String(form.get("metodo") ?? "");
  const metodo = elegido === "mercadopago" ? "mercadopago" : elegido === "transferencia" ? "transferencia" : pago.method || "transferencia";
  const db = createAdminClient();
  const ruta = `${alumno.id}/${pago.id}-${Date.now()}.${archivo.name.split(".").pop()}`;
  const { error } = await db.storage.from("comprobantes").upload(ruta, archivo, { contentType: archivo.type });
  if (error) return { error: "No se pudo subir el archivo." };
  // Si ya estaba pagado (o en revisión), solo se guarda el comprobante
  if (pago.status !== "pendiente") {
    await db.from("payments").update({ receipt_path: ruta }).eq("id", pago.id);
    revalidatePath("/alumno/pagos");
    return { ok: "Comprobante guardado." };
  }
  const recargo = pago.kind === "mensual" && pago.period && pago.aplica_recargo !== false ? recargoCuota(pago.amount, pago.period, await getConfig()) : 0;
  await db.from("payments").update({ status: "en_revision", method: metodo, receipt_path: ruta, surcharge: recargo }).eq("id", pago.id);
  revalidatePath("/alumno/pagos");
  return { ok: "¡Listo! Barbi lo va a confirmar." };
}

export async function subirGrabacion(_: Resultado, form: FormData): Promise<Resultado> {
  const alumno = await requireAlumno();
  const archivo = form.get("archivo");
  if (!(archivo instanceof File) || archivo.size === 0) return { error: "Elegí un audio." };
  if (!archivo.type.startsWith("audio/") || archivo.size > 30_000_000) return { error: "Subí un audio de hasta 30 MB." };
  const db = createAdminClient();
  const ruta = `${alumno.id}/${Date.now()}.${archivo.name.split(".").pop()}`;
  const { error } = await db.storage.from("grabaciones").upload(ruta, archivo, { contentType: archivo.type });
  if (error) return { error: "No se pudo subir el audio." };
  await db.from("recordings").insert({ student_id: alumno.id, file_path: ruta, title: String(form.get("titulo") || "") || null });
  revalidatePath("/alumno/grabaciones");
  return { ok: "Grabación subida." };
}

/** "Me voy de vacaciones": pasa una clase presencial a virtual (con link de Zoom) para no perderla. */
export async function pasarAVirtual(form: FormData) {
  const alumno = await requireAlumno();
  const clase = await claseDelAlumno(String(form.get("id")), alumno.id);
  if (!clase || clase.status !== "reservada" || clase.modality === "online" || new Date(clase.starts_at).getTime() < Date.now()) return;
  const zoom = await crearReunionZoom({ tema: `Clase de canto · ${alumno.full_name}`, inicio: new Date(clase.starts_at), duracionMin: clase.duration_min })
    .catch(() => null);
  await createAdminClient().from("lessons").update({
    modality: "online", zoom_join_url: zoom?.joinUrl ?? null, zoom_meeting_id: zoom?.id ?? null, nota: "Pasada a virtual por el alumno",
  }).eq("id", clase.id);
  await mailClaseAgendada({
    to: alumno.email, nombre: alumno.full_name.split(" ")[0] || alumno.full_name, inicio: clase.starts_at, modalidad: "online", zoomUrl: zoom?.joinUrl, reprogramada: true,
  }).catch(console.error);
  revalidatePath("/alumno");
  redirect("/alumno?virtual=1");
}

/** El alumno guarda sus propios datos (solo las preguntas conocidas). */
export async function guardarMisDatos(_: Resultado, form: FormData): Promise<Resultado> {
  const alumno = await requireAlumno();
  const { error } = await createAdminClient().from("profiles")
    .update({ datos: leerDatos(form), datos_actualizados_at: new Date().toISOString() }).eq("id", alumno.id);
  revalidatePath("/alumno", "layout");
  return error ? { error: "No se pudo guardar. Probá de nuevo." } : { ok: "¡Gracias! Tus datos quedaron guardados." };
}
