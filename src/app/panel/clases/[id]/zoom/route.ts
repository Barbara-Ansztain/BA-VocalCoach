import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { linkAnfitriona } from "@/lib/zoom";

// "Abrir Zoom" de la profe: entra como anfitriona (no como alumna en espera).
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const supabase = await createClient();
  const { data: c } = await supabase.from("lessons").select("zoom_meeting_id, zoom_join_url").eq("id", id).single();
  if (!c?.zoom_meeting_id) redirect(`/panel/clases/${id}`);
  const anfitriona = await linkAnfitriona(c.zoom_meeting_id).catch(() => null);
  redirect(anfitriona ?? c.zoom_join_url ?? `/panel/clases/${id}`);
}
