/** @type {import('next').NextConfig} */
const nextConfig = {
  // MuPDF (SC-100 fill) ships WASM; keep it out of the webpack bundle and require
  // it at runtime so its assets are traced into the serverless function.
  serverExternalPackages: ["mupdf"],
  // Demo intake uploads a photographed letter; allow a generous server action body.
  experimental: {
    serverActions: {
      bodySizeLimit: "10mb",
    },
  },
  // Ensure the bundled official SC-100 is included in the serverless function.
  outputFileTracingIncludes: {
    "/api/**": ["./data/forms/sc100.pdf"],
  },
};

export default nextConfig;
