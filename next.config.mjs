/** @type {import('next').NextConfig} */
const nextConfig = {
  // Demo intake uploads a photographed letter; allow a generous server action body.
  experimental: {
    serverActions: {
      bodySizeLimit: "10mb",
    },
  },
};

export default nextConfig;
