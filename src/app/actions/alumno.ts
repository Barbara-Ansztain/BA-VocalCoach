"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAlumno } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/server";
import { excedeCupo, horarioLibre } from "@/lib/reservas";
import { avisoATiempo, conceptoPago, NOMBRE_PLAN, recargoCuota, finSinRecargo, recargoMp } from "@/lib/reglas";
import { getConfig } from "@/lib/config";
import { borrarReunionZoom, crearReunionZoom } from "@/lib/zoom";
import { mailClaseAgendada, mailPedidoNuevo } from "@/lib/email";
import { crearPreferencia } from "@/lib/mercadopago";
import { leerDatos } from "@/lib/datos-alumno";

export type Resultado = { error?: string; ok?: string };

/** Avisa a la profe del alumno que hay un pedido nuevo. */
async function avisarPedido(alumno: { full_name: string; profe_id: string | null }, inicio: string, antes?: string | null) {
  const db = createAdminClient();
  const { data: profe } = alumno.profe_id ? await db.from("profiles").select("email, es_principal").eq("id", alumno.profe_id).single() : { data: null };
  const to = profe?.es_principal ? process.env.ADMIN_EMAIL || profe?.email : profe?.email;
  const link = `${(process.env.NEXT_PUBLIC_SITE_URL ?? "").replace(/\/$/, "")}/panel#pedidos`;
  await mailPedidoNuevo({ to, alumno: alumno.full_name, inicio, reprogramacion: !!antes, antes, link }).catch(console.error);
}

/** El alumno pide una clase: no se agenda hasta que la profe la confirme. */
export async function reservar(_: Resultado, form: FormData): Promise<Resultado> {
  const alumno = await requireAlumno();
  const inicio = String(form.get("inicio"));
  if (!(await horarioLibre(inicio))) return { error: "Ese horario ya no está disponible." };
  const cupo = await excedeCupo({ ...alumno, profe_id: alumno.profe_id ?? null }, inicio);
  if (cupo) return { error: `Ya tenés tus clases de ese mes. Si necesitás una extra, escribile a Barbi.` };
  const { error } = await createAdminClient().from("solicitudes").insert({ student_id: alumno.id, profe_id: alumno.profe_id, starts_at: inicio, tipo: "reserva" });
  if (error) return { error: error.code === "23505" ? "Ya pediste ese horario: está esperando confirmación." : "No se pudo mandar el pedido." };
  await avisarPedido(alumno, inicio);
  revalidatePath("/alumno", "layout");
  redirect("/alumno?pedido=1");
}

/** El alumno retira un pedido que todavía no fue confirmado. */
export async function retirarPedido(form: FormData) {
  const alumno = await requireAlumno();
  await createAdminClient().from("solicitudes").update({ estado: "retirada", decided_at: new Date().toISOString() })
    .eq("id", String(form.get("id"))).eq("student_id", alumno.id).eq("estado", "pendiente");
  revalidatePath("/alumno", "layout");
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

/** El alumno pide reprogramar: su clase sigue como está hasta que la profe confirme el cambio. */
export async function reprogramar(_: Resultado, form: FormData): Promise<Resultado> {
  const alumno = await requireAlumno();
  const clase = await claseDelAlumno(String(form.get("id")), alumno.id);
  const inicio = String(form.get("inicio"));
  if (!clase || clase.status !== "reservada") return { error: "No encontramos esa clase." };
  const cfg = await getConfig();
  if (!avisoATiempo(clase.starts_at, cfg)) return { error: `Falta menos de ${cfg.horasAviso} h: ya no se puede reprogramar.` };
  if (!(await horarioLibre(inicio))) return { error: "Ese horario ya no está disponible." };
  const db = createAdminClient();
  // Un solo pedido de cambio por clase: si ya había uno, se reemplaza
  await db.from("solicitudes").update({ estado: "retirada", decided_at: new Date().toISOString() }).eq("lesson_id", clase.id).eq("estado", "pendiente");
  const { error } = await db.from("solicitudes").insert({ student_id: alumno.id, profe_id: alumno.profe_id, starts_at: inicio, tipo: "reprogramacion", lesson_id: clase.id });
  if (error) return { error: error.code === "23505" ? "Ya pediste ese horario: está esperando confirmación." : "No se pudo mandar el pedido." };
  await avisarPedido(alumno, inicio, clase.starts_at);
  revalidatePath("/alumno", "layout");
  redirect("/alumno?pedido=1");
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
