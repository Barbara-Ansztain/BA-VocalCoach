import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient, createClient } from "@/lib/supabase/server";

// Vuelta de Google. Solo deja entrar a quien ya está cargado en la app con ese mail.
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const next = searchParams.get("next")?.startsWith("/") && !searchParams.get("next")!.startsWith("//") ? searchParams.get("next")! : "/app";
  const code = searchParams.get("code");
  if (!code) return NextResponse.redirect(new URL("/ingresar?error=google", origin));

  const supabase = await createClient();
  const { data, error } = await supabase.auth.exchangeCodeForSession(code);
  if (error || !data.user) return NextResponse.redirect(new URL("/ingresar?error=google", origin));

  const admin = createAdminClient();
  const { data: perfil } = await admin.from("profiles").select("id, role, tyc_accepted_at").eq("user_id", data.user.id).maybeSingle();
  if (!perfil) {
    // Mail de Google que nadie cargó: se cierra la sesión y se borra la cuenta vacía
    await supabase.auth.signOut();
    await admin.auth.admin.deleteUser(data.user.id).catch(() => null);
    return NextResponse.redirect(new URL(`/ingresar?error=sin-acceso&mail=${encodeURIComponent(data.user.email ?? "")}`, origin));
  }
  if (perfil.role === "alumno" && !perfil.tyc_accepted_at) return NextResponse.redirect(new URL("/bienvenida", origin));
  return NextResponse.redirect(new URL(next, origin));
}
