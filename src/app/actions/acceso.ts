"use server";

import { redirect } from "next/navigation";
import { createAdminClient, createClient } from "@/lib/supabase/server";

/** ¿Hay una sesión de alumno abierta en este dispositivo? */
async function yaEntro() {
  const { data } = await (await createClient()).auth.getUser();
  if (!data.user) return false;
  const { data: p } = await createAdminClient().from("profiles").select("id").eq("user_id", data.user.id).maybeSingle();
  return !!p;
}

/** El alumno tocó "Entrar" en su link de acceso: se le crea la cuenta (si no tenía), se inicia sesión y va a crear su contraseña. */
export async function entrarConAcceso(form: FormData) {
  const token = String(form.get("token") ?? "");
  const volver = (motivo: string) => redirect(`/acceso/${encodeURIComponent(token)}?error=${motivo}`);
  if (!/^[0-9a-f-]{36}$/i.test(token)) volver("vencido");
  const admin = createAdminClient();
  const { data: a } = await admin.from("profiles").select("id, email, full_name, user_id, acceso_vence").eq("acceso_token", token).maybeSingle();
  if (!a || !a.email || !a.acceso_vence || Date.parse(a.acceso_vence) < Date.now()) {
    // Si el link ya se usó desde este mismo dispositivo (por ejemplo, tocó dos veces), ya tiene sesión: que siga
    if (await yaEntro()) redirect("/app");
    return volver("vencido");
  }

  if (!a.user_id) {
    const { error } = await admin.auth.admin.createUser({ email: a.email, email_confirm: true, user_metadata: { full_name: a.full_name } });
    if (error && !/already|registered|exists/i.test(error.message)) { console.error("[acceso]", error); return volver("fallo"); }
  }
  const { data: l, error: e1 } = await admin.auth.admin.generateLink({ type: "magiclink", email: a.email });
  const hash = l?.properties?.hashed_token;
  if (e1 || !hash) { console.error("[acceso]", e1); return volver("fallo"); }
  const { error: e2 } = await (await createClient()).auth.verifyOtp({ token_hash: hash, type: "magiclink" });
  if (e2) { console.error("[acceso]", e2); return volver("fallo"); }

  await admin.from("profiles").update({ acceso_token: null, acceso_vence: null }).eq("id", a.id);
  redirect("/bienvenida");
}
