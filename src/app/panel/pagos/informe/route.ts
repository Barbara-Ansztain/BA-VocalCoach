import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { conceptoPago, periodoActual } from "@/lib/reglas";

const ESTADO: Record<string, string> = { pagado: "Pagado", pendiente: "Lo debe", en_revision: "Comprobante a revisar" };
const METODO: Record<string, string> = { mercadopago: "Mercado Pago", transferencia: "Transferencia", efectivo: "Efectivo" };
const TIPO: Record<string, string> = { mensual: "Cuota mensual", suelta: "Clase suelta", extra: "Otro" };

// Informe de un mes de pagos para abrir en Excel (CSV con ; y tildes bien puestas).
export async function GET(req: Request) {
  await requireAdmin();
  const pedido = new URL(req.url).searchParams.get("mes") ?? "";
  const mes = /^\d{4}-\d{2}$/.test(pedido) ? pedido : periodoActual();
  const supabase = await createClient();
  const { data } = await supabase.from("payments").select("*, profiles(full_name)").eq("mes", mes).neq("status", "anulado").order("created_at");
  const celda = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""').replace(/\r?\n/g, " ")}"`;
  const encabezado = ["Alumno", "Concepto", "Tipo", "Monto", "Recargo", "Total", "Estado", "Cómo pagó", "Fecha de pago"];
  const filas = (data ?? []).map((p) => [
    (p.profiles as { full_name: string } | null)?.full_name, conceptoPago(p), TIPO[p.kind] ?? p.kind, p.amount, p.surcharge, p.amount + p.surcharge,
    ESTADO[p.status] ?? p.status, p.method ? METODO[p.method] ?? p.method : "", p.paid_at ? new Date(p.paid_at).toLocaleDateString("es-AR") : "",
  ]);
  const cobrado = (data ?? []).filter((p) => p.status === "pagado").reduce((t, p) => t + p.amount + p.surcharge, 0);
  const csv = "﻿" + [encabezado, ...filas, [], ["Total cobrado", "", "", "", "", cobrado]].map((f) => f.map(celda).join(";")).join("\r\n");
  return new Response(csv, {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="pagos-${mes}.csv"`, "Cache-Control": "no-store" },
  });
}
