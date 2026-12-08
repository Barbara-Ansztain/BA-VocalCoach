import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { CAMPOS, mostrarValor, type Datos } from "@/lib/datos-alumno";

// Descarga los datos de los alumnos como planilla para Excel (CSV con ; y tildes bien puestas).
export async function GET() {
  await requireAdmin();
  const supabase = await createClient();
  const { data } = await supabase.from("profiles").select("full_name, phone, email, plan, modality, active, datos").eq("role", "alumno").order("full_name");
  const celda = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""').replace(/\r?\n/g, " ")}"`;
  const encabezado = ["Alumno", "WhatsApp", "Mail", "Plan", "Modalidad", "Activo", ...CAMPOS.map((c) => c.pregunta)];
  const filas = (data ?? []).map((a) => [
    a.full_name, a.phone, a.email, a.plan, a.modality, a.active ? "Sí" : "No",
    ...CAMPOS.map((c) => mostrarValor(c, (a.datos as Datos)?.[c.clave])),
  ]);
  const csv = "﻿" + [encabezado, ...filas].map((f) => f.map(celda).join(";")).join("\r\n");
  const hoy = new Date().toISOString().slice(0, 10);
  return new Response(csv, {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="alumnos-${hoy}.csv"`, "Cache-Control": "no-store" },
  });
}
