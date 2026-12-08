// Mensajes de WhatsApp ya escritos: arma el texto con los datos del alumno y el link wa.me que abre el chat.

export type MensajeWpp = { id: string; titulo: string; texto: string };
export type DatosWpp = { nombre?: string; dia?: string; hora?: string; zoom?: string; mes?: string; monto?: string; deuda?: string; vencimiento?: string };

export const VARIABLES_WPP: [string, string][] = [
  ["{nombre}", "nombre del alumno"], ["{dia}", "día de la clase"], ["{hora}", "hora de la clase"], ["{zoom}", "link de Zoom"],
  ["{mes}", "mes de la cuota"], ["{monto}", "monto de la cuota"], ["{deuda}", "lo que debe"], ["{vencimiento}", "día de vencimiento"],
];

/** Reemplaza las {variables}; las que no tienen dato se borran sin dejar huecos raros. */
export function armarMensaje(texto: string, datos: DatosWpp) {
  return texto
    .replace(/\{(\w+)\}/g, (_, k: keyof DatosWpp) => datos[k] ?? "")
    .replace(/[ \t]+([,.!?])/g, "$1")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
}

/** Número de Argentina en formato internacional para WhatsApp (549 + área + número, sin 0 ni 15). */
export function numeroWhatsapp(telefono: string | null | undefined) {
  let d = (telefono ?? "").replace(/\D/g, "");
  if (!d) return null;
  if (d.startsWith("00")) d = d.slice(2);
  if (d.startsWith("54")) { d = d.slice(2); if (d.startsWith("9")) d = d.slice(1); }
  if (d.startsWith("0")) d = d.slice(1);
  // Sacar el 15 después del código de área (11 15 5555 5555 → 11 5555 5555)
  if (d.length === 12) {
    for (const largoArea of [2, 3, 4]) {
      if (d.slice(largoArea, largoArea + 2) === "15") { d = d.slice(0, largoArea) + d.slice(largoArea + 2); break; }
    }
  }
  if (d.length === 10 && d.startsWith("15")) d = "11" + d.slice(2); // celular de CABA escrito con 15 adelante
  if (d.length === 8) d = "11" + d; // número de CABA sin código de área
  return d.length === 10 ? `549${d}` : d.length >= 11 ? d : null;
}

export function linkWhatsapp(telefono: string | null | undefined, texto: string) {
  const n = numeroWhatsapp(telefono);
  return n ? `https://wa.me/${n}?text=${encodeURIComponent(texto)}` : null;
}
