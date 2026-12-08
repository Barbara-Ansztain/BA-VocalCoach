import { createClient } from "./supabase/server";
import { formatoPesos, hora, ZONA } from "./reglas";
import type { DatosWpp, MensajeWpp } from "./whatsapp";

const DIA = new Intl.DateTimeFormat("es-AR", { timeZone: ZONA, weekday: "long", day: "numeric", month: "numeric" });
const MES = new Intl.DateTimeFormat("es-AR", { timeZone: "UTC", month: "long" });

/** Mensajes guardados de la profe logueada. */
export async function getMensajesWpp(): Promise<MensajeWpp[]> {
  const supabase = await createClient();
  const { data } = await supabase.from("mensajes_whatsapp").select("id, titulo, texto").order("orden").order("created_at");
  return data ?? [];
}

/** Datos de una clase para completar el mensaje. */
export function datosClase(c: { starts_at: string; zoom_join_url?: string | null } | null | undefined): DatosWpp {
  if (!c) return {};
  return { dia: DIA.format(new Date(c.starts_at)), hora: hora(c.starts_at), zoom: c.zoom_join_url ?? undefined };
}

/** Datos de un pago (cuota o deuda) para completar el mensaje. */
export function datosPago(p: { amount: number; period?: string | null } | null | undefined, vencimiento?: number): DatosWpp {
  if (!p) return {};
  const mes = p.period ? MES.format(new Date(`${p.period}-15T12:00:00Z`)) : undefined;
  const monto = formatoPesos(p.amount);
  return { mes, monto, deuda: mes ? `la cuota de ${mes} (${monto})` : monto, vencimiento: vencimiento ? String(vencimiento) : undefined };
}
