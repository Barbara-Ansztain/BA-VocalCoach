import { connection } from "next/server";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { CAMPOS, cantidadCompletos, mostrarValor, type Datos } from "@/lib/datos-alumno";

export default async function Planilla() {
  await connection();
  const supabase = await createClient();
  const { data: alumnos } = await supabase.from("profiles").select("id, full_name, phone, email, datos, active")
    .eq("role", "alumno").order("active", { ascending: false }).order("full_name");
  const lista = (alumnos ?? []) as { id: string; full_name: string; phone: string | null; email: string | null; datos: Datos; active: boolean }[];

  return (
    <>
      <Link href="/panel/alumnos" className="text-sm">← Alumnos</Link>
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif font-normal text-3xl leading-tight sm:text-4xl lg:text-5xl">Datos de los alumnos</h1>
          <p className="mt-1 text-sm">Lo que completó cada uno en «Mis datos». Solo lo ves vos.</p>
        </div>
        {/* Es una descarga de archivo, no una página */}
        <a href="/panel/alumnos/planilla/descargar" download className="btn-primario">Descargar Excel</a>
      </header>
      <div className="tarjeta overflow-x-auto p-0">
        <table className="w-max min-w-full border-collapse text-sm">
          <thead>
            <tr className="bg-arena text-left">
              <th className="sticky left-0 z-10 bg-arena px-3 py-2">Alumno</th>
              <th className="px-3 py-2">Completó</th>
              <th className="px-3 py-2">WhatsApp</th>
              {CAMPOS.map((c) => <th key={c.clave} className="max-w-56 px-3 py-2 font-bold">{c.pregunta}</th>)}
            </tr>
          </thead>
          <tbody>
            {lista.map((a) => (
              <tr key={a.id} className={`border-t border-arena align-top ${a.active ? "" : "text-ciruela/50"}`}>
                <td className="sticky left-0 bg-white px-3 py-2 font-bold"><Link href={`/panel/alumnos/${a.id}`}>{a.full_name}</Link></td>
                <td className="px-3 py-2">{cantidadCompletos(a.datos ?? {})}/{CAMPOS.length}</td>
                <td className="whitespace-nowrap px-3 py-2">{a.phone ?? ""}</td>
                {CAMPOS.map((c) => <td key={c.clave} className="max-w-56 px-3 py-2">{mostrarValor(c, a.datos?.[c.clave])}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
