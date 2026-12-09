"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { aEmail } from "@/lib/usuario";

export type EstadoForm = { error?: string; ok?: string };

export async function ingresar(_: EstadoForm, form: FormData): Promise<EstadoForm> {
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: aEmail(String(form.get("email") ?? "")), password: String(form.get("password")),
  });
  if (error) return { error: "Usuario o contraseña incorrectos." };
  const next = String(form.get("next") || "");
  redirect(next.startsWith("/") && !next.startsWith("//") ? next : "/alumno");
}

/** Ingresar con Google: va a Google y vuelve a /auth/callback. La sesión queda guardada en el dispositivo. */
export async function ingresarConGoogle(form: FormData) {
  const supabase = await createClient();
  const next = String(form.get("next") || "");
  const destino = next.startsWith("/") && !next.startsWith("//") ? next : "/app";
  const sitio = (process.env.NEXT_PUBLIC_SITE_URL ?? "").replace(/\/$/, "");
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${sitio}/auth/callback?next=${encodeURIComponent(destino)}`, queryParams: { prompt: "select_account" } },
  });
  if (error || !data.url) redirect("/ingresar?error=google");
  redirect(data.url);
}

export async function recuperar(_: EstadoForm, form: FormData): Promise<EstadoForm> {
  const supabase = await createClient();
  await supabase.auth.resetPasswordForEmail(String(form.get("email")), {
    redirectTo: `${process.env.NEXT_PUBLIC_SITE_URL}/auth/confirm?next=/bienvenida`,
  });
  return { ok: "Si el mail está registrado, te llega un link para crear una contraseña nueva." };
}

/** Primer ingreso (invitación) o recuperación: crea contraseña y acepta TyC. */
export async function completarBienvenida(_: EstadoForm, form: FormData): Promise<EstadoForm> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect("/ingresar");
  if (form.get("tyc") !== "on") return { error: "Tenés que aceptar los términos y condiciones." };
  const password = String(form.get("password") ?? "");
  const nombre = String(form.get("nombre") ?? "").trim();
  // Quien entró con Google no necesita contraseña (la puede poner igual, para entrar también con mail)
  const conGoogle = (data.user.identities ?? []).some((i) => i.provider === "google");
  if (password || !conGoogle) {
    if (password.length < 8) return { error: "La contraseña tiene que tener al menos 8 caracteres." };
    const { error } = await supabase.auth.updateUser({ password });
    if (error) return { error: "No pudimos guardar la contraseña. Probá de nuevo." };
  }
  // La aceptación de TyC la guarda el servidor con permisos de admin, previa validación de sesión.
  const { createAdminClient } = await import("@/lib/supabase/server");
  await createAdminClient().from("profiles").update({
    tyc_accepted_at: new Date().toISOString(), ...(nombre ? { full_name: nombre } : {}),
    acceso_token: null, acceso_vence: null, // ya creó su cuenta: el link de acceso deja de servir
  }).eq("user_id", data.user.id);
  redirect("/alumno");
}

export async function salir() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}
