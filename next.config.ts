import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // Permite build de produção em diretório separado (não conflita com o dev server):
  //   HL_DIST_DIR=.next-prod npm run build && HL_DIST_DIR=.next-prod npx next start -p 3001
  distDir: process.env.HL_DIST_DIR ?? ".next",
  // firebase-admin (e deps como jose/jwks-rsa, ESM-only) não podem ser bundlados
  // no CJS da Vercel — manter externos deixa o require() nativo do Node 26 resolver.
  serverExternalPackages: ["firebase-admin", "jose"],
  experimental: {
    serverActions: {
      bodySizeLimit: "2mb",
    },
  },
};

export default nextConfig;
