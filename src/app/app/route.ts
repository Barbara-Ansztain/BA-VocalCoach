import { NextResponse, type NextRequest } from "next/server";
import { getPerfil } from "@/lib/auth";

// Puerta de entrada de la app instalada en el celular: manda a cada uno a su lugar.
export async function GET(request: NextRequest) {
  const perfil = await getPerfil();
  const destino = !perfil ? "/ingresar" : perfil.role === "admin" ? "/panel" : "/alumno";
  return NextResponse.redirect(new URL(destino, request.nextUrl.origin));
}
