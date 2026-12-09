import { createAdminClient } from "./supabase/server";
import { mailAcceso } from "./email";

const DIAS = 7;

/**
 * Prepara el link para que un alumno entre a la app (y cree su contraseña) y se lo manda por mail.
 * Antes de llamarla, verificá que el alumno sea de la profe que lo pide.
 * El link es propio de la app: sirve 7 días hasta que el alumno termina de crear su cuenta, y como pide tocar un botón,
 * los antivirus del mail que abren los links no lo gastan.
 */
export async function prepararAcceso(alumnoId: string) {
  const token = crypto.randomUUID();
  const { data: a } = await createAdminClient().from("profiles")
    .update({ acceso_token: token, acceso_vence: new Date(Date.now() + DIAS * 86_400_000).toISOString() })
    .eq("id", alumnoId).eq("role", "alumno").select("full_name, email, phone").single();
  if (!a) return null;
  const link = `${(process.env.NEXT_PUBLIC_SITE_URL ?? "").replace(/\/$/, "")}/acceso/${token}`;
  const enviado = a.email ? await mailAcceso({ to: a.email, nombre: a.full_name ?? "", link }).catch((e) => { console.error("[acceso]", e); return false; }) : false;
  return { link, enviado, email: a.email as string | null, telefono: a.phone as string | null, nombre: (a.full_name ?? "") as string };
}
