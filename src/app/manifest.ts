import type { MetadataRoute } from "next";

// Para instalar la app en el celular ("Agregar a pantalla de inicio").
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "BA - Vocal Coach",
    short_name: "BA Vocal",
    description: "Clases de canto con Barbi Ansztain",
    start_url: "/app",
    scope: "/",
    display: "standalone",
    background_color: "#F5EFE6",
    theme_color: "#F5EFE6",
    lang: "es-AR",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
