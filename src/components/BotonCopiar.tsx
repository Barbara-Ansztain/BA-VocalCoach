"use client";

import { useState } from "react";

/** Botón que copia un texto (por ejemplo, un link) y avisa "¡Copiado!". */
export function BotonCopiar({ texto, etiqueta = "Copiar link" }: { texto: string; etiqueta?: string }) {
  const [copiado, setCopiado] = useState(false);
  return (
    <button type="button" className="btn-secundario px-4 py-2 text-sm"
      onClick={async () => { await navigator.clipboard.writeText(texto).catch(() => {}); setCopiado(true); setTimeout(() => setCopiado(false), 2000); }}>
      {copiado ? "¡Copiado!" : etiqueta}
    </button>
  );
}
