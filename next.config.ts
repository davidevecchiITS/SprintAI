import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  // Niente icona di Next in basso a sinistra, anche con `npm run dev`: sul palco si vede solo il gestionale.
  // Gli errori di compilazione e di runtime compaiono lo stesso.
  devIndicators: false,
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
