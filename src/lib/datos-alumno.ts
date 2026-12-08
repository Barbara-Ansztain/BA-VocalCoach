// Preguntas de "Mis datos". Para sumar o sacar una pregunta, se cambia solo esta lista.

export type Campo = {
  clave: string;
  pregunta: string;
  /** Etiqueta corta para la ficha de la profe. */
  corto?: string;
  tipo: "texto" | "largo" | "fecha" | "tel" | "mail" | "opciones" | "si_no" | "franjas";
  opciones?: string[];
  ayuda?: string;
  ejemplo?: string;
};
export type Seccion = { titulo: string; nota?: string; campos: Campo[] };

export const DIAS_RECUPERO = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
export const FRANJAS = ["Mañana", "Mediodía", "Tarde", "Noche"];

export const SECCIONES: Seccion[] = [
  {
    titulo: "Sobre vos",
    campos: [
      { clave: "apodo", pregunta: "¿Cómo te gusta que te digan?", corto: "Le dicen", tipo: "texto", ejemplo: "Ej. Majo" },
      { clave: "nacimiento", pregunta: "Fecha de nacimiento", corto: "Nacimiento", tipo: "fecha", ayuda: "Para saludarte en tu cumple 🎂" },
      { clave: "zona", pregunta: "Barrio o zona", corto: "Zona", tipo: "texto", ejemplo: "Ej. Palermo" },
      { clave: "como_conocio", pregunta: "¿Cómo conociste a Barbi?", corto: "Conoció a Barbi por", tipo: "opciones", opciones: ["Instagram", "Me la recomendaron", "Google", "Otro"] },
    ],
  },
  {
    titulo: "Contacto",
    campos: [
      { clave: "contacto_preferido", pregunta: "¿Por dónde preferís que te escriban?", corto: "Prefiere que le escriban por", tipo: "opciones", opciones: ["WhatsApp", "Mail", "Llamada"] },
      { clave: "horario_contacto", pregunta: "¿En qué horarios te podemos escribir?", corto: "Horario para escribirle", tipo: "texto", ejemplo: "Ej. de 9 a 20" },
      { clave: "emergencia_nombre", pregunta: "Contacto de emergencia: nombre", corto: "Emergencia", tipo: "texto" },
      { clave: "emergencia_vinculo", pregunta: "¿Qué es tuyo?", corto: "Vínculo", tipo: "texto", ejemplo: "Ej. mamá, pareja, amiga" },
      { clave: "emergencia_tel", pregunta: "Su teléfono", corto: "Teléfono de emergencia", tipo: "tel" },
    ],
  },
  {
    titulo: "Si sos menor de edad",
    nota: "Completalo solo si tenés menos de 18 años (o que lo complete tu mamá, papá o quien te cuide).",
    campos: [
      { clave: "responsable_nombre", pregunta: "Adulto responsable: nombre", corto: "Adulto responsable", tipo: "texto" },
      { clave: "responsable_vinculo", pregunta: "¿Qué es tuyo?", corto: "Vínculo", tipo: "texto", ejemplo: "Ej. mamá" },
      { clave: "responsable_tel", pregunta: "Su WhatsApp", corto: "WhatsApp del adulto", tipo: "tel" },
      { clave: "responsable_mail", pregunta: "Su mail", corto: "Mail del adulto", tipo: "mail" },
      { clave: "quien_lleva", pregunta: "¿Quién te lleva y te busca a las clases?", corto: "La/lo lleva y busca", tipo: "texto" },
    ],
  },
  {
    titulo: "Clases y recuperos",
    campos: [
      { clave: "recupero", pregunta: "¿Cuándo podrías recuperar una clase?", corto: "Puede recuperar", tipo: "franjas", ayuda: "Marcá todos los momentos en que podrías venir si hay que reprogramar." },
      { clave: "puede_virtual", pregunta: "¿Podés tomar la clase virtual si hace falta?", corto: "Puede virtual", tipo: "si_no" },
      { clave: "equipo_online", pregunta: "Para las virtuales: ¿tenés buena conexión, cámara y auriculares?", corto: "Equipo para virtual", tipo: "opciones", opciones: ["Sí, todo", "Más o menos", "No"] },
    ],
  },
  {
    titulo: "Pagos",
    campos: [
      { clave: "medio_pago", pregunta: "¿Cómo preferís pagar?", corto: "Prefiere pagar con", tipo: "opciones", opciones: ["Transferencia", "Efectivo", "Mercado Pago"] },
      { clave: "factura", pregunta: "¿Necesitás factura?", corto: "Factura", tipo: "si_no" },
      { clave: "factura_datos", pregunta: "Datos para la factura", corto: "Datos de factura", tipo: "largo", ejemplo: "Nombre o razón social, CUIT/DNI y condición frente al IVA" },
    ],
  },
  {
    titulo: "Tu voz y la música",
    campos: [
      { clave: "experiencia", pregunta: "¿Cantaste antes?", corto: "Experiencia", tipo: "opciones", opciones: ["Nunca", "Un poco (sola/o, karaoke)", "Coro", "Tomé clases", "Canto en una banda / profesional"] },
      { clave: "objetivos", pregunta: "¿Qué te gustaría lograr?", corto: "Quiere lograr", tipo: "largo", ejemplo: "Ej. cantar más afinada, preparar una audición, perder la vergüenza…" },
      { clave: "estilos", pregunta: "Estilos y artistas que te gustan", corto: "Le gustan", tipo: "texto" },
      { clave: "canciones", pregunta: "Canciones que te gustaría trabajar", corto: "Canciones", tipo: "largo" },
      { clave: "instrumento", pregunta: "¿Tocás algún instrumento o leés partituras?", corto: "Instrumento / lectura", tipo: "texto" },
    ],
  },
  {
    titulo: "Salud de tu voz (opcional)",
    nota: "Solo si querés contarlo: ayuda a Barbi a cuidar tu voz en las clases.",
    campos: [
      { clave: "salud_voz", pregunta: "¿Tuviste o tenés algún problema de voz o garganta?", corto: "Problemas de voz", tipo: "largo", ejemplo: "Ej. disfonías, nódulos, operaciones" },
      { clave: "salud_otros", pregunta: "¿Algo más que afecte tu voz?", corto: "Otros", tipo: "largo", ejemplo: "Ej. asma, reflujo, alergias, fumar" },
      { clave: "uso_voz", pregunta: "¿Usás mucho la voz en tu trabajo?", corto: "Usa la voz en el trabajo", tipo: "texto", ejemplo: "Ej. soy docente" },
    ],
  },
  {
    titulo: "Permisos",
    campos: [
      { clave: "grupo_wpp", pregunta: "¿Querés estar en el grupo de WhatsApp de alumnos?", corto: "Grupo de WhatsApp", tipo: "si_no" },
      { clave: "fotos_redes", pregunta: "¿Autorizás que aparezcan fotos o videos tuyos en las redes de Barbi?", corto: "Fotos en redes", tipo: "si_no" },
      { clave: "grabaciones", pregunta: "¿Está bien que se graben partes de la clase para que practiques?", corto: "Grabar partes de la clase", tipo: "si_no" },
    ],
  },
];

export const CAMPOS = SECCIONES.flatMap((s) => s.campos);
export type Datos = Record<string, string | string[] | undefined>;

/** Lee el formulario y devuelve solo las claves conocidas (nada más se guarda). */
export function leerDatos(form: FormData): Datos {
  const datos: Datos = {};
  for (const c of CAMPOS) {
    if (c.tipo === "franjas") {
      const marcadas = form.getAll(c.clave).map(String).filter((v) => /^[A-Za-zÁÉÍÓÚáéíóú]+-[A-Za-zÁÉÍÓÚáéíóú]+$/.test(v));
      if (marcadas.length) datos[c.clave] = marcadas;
    } else {
      const v = String(form.get(c.clave) ?? "").trim().slice(0, 1000);
      if (v) datos[c.clave] = v;
    }
  }
  return datos;
}

/** Texto corto para mostrar un valor (planilla, ficha). */
export function mostrarValor(c: Campo, v: Datos[string]) {
  if (!v || (Array.isArray(v) && !v.length)) return "";
  if (c.tipo === "franjas" && Array.isArray(v)) {
    return DIAS_RECUPERO.map((d) => {
      const f = FRANJAS.filter((x) => v.includes(`${d}-${x}`));
      return f.length ? `${d}: ${f.join(", ").toLowerCase()}` : "";
    }).filter(Boolean).join(" · ");
  }
  if (c.tipo === "fecha" && typeof v === "string") return v.split("-").reverse().join("/");
  return String(v);
}

export const cantidadCompletos = (d: Datos) => CAMPOS.filter((c) => mostrarValor(c, d[c.clave])).length;
