import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  // Comprobantes y grabaciones se suben con acciones del servidor (por defecto aceptan solo 1 MB).
  // Netlify no deja pasar pedidos de más de 6 MB, así que el tope de los archivos es 5 MB.
  experimental: { serverActions: { bodySizeLimit: "6mb" }, proxyClientMaxBodySize: "6mb" },
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
