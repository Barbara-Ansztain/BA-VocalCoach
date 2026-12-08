import { connection } from "next/server";
import { requireAlumno } from "@/lib/auth";
import { FormDatos } from "@/components/FormDatos";
import { guardarMisDatos } from "@/app/actions/alumno";

export default async function MisDatos() {
  await connection();
  const alumno = await requireAlumno();
  return (
    <>
      <h1 className="font-serif font-normal text-3xl leading-tight sm:text-4xl lg:text-5xl">Mis datos</h1>
      <p className="rounded-2xl bg-menta p-4 text-sm">🔒 <strong>Esto es privado:</strong> solo lo ven vos y Barbi, ningún otro alumno. Completá lo que quieras: nada es obligatorio y lo podés cambiar cuando quieras.</p>
      <FormDatos datos={alumno.datos ?? {}} accion={guardarMisDatos} />
    </>
  );
}
