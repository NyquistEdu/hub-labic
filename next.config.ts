import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  async headers() {
    return [
      {
        source: "/painel-cepedi/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
      {
        source: "/tcc/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
    ];
  },
  async rewrites() {
    return [
      { source: "/painel-cepedi", destination: "/painel-cepedi/index.html" },
      { source: "/simulador-p3dx", destination: "/simulador-p3dx/index.html" },
      { source: "/simulador-p3dx/guia", destination: "/simulador-p3dx/guia.html" },
      { source: "/simulador-feed", destination: "/simulador-feed/index.html" },
      { source: "/teste-bolha", destination: "/teste-bolha/index.html" },
      { source: "/simulador-manipuladores", destination: "/simulador-manipuladores/index.html" },
      { source: "/simulador-manipuladores/guia", destination: "/simulador-manipuladores/guia.html" },
      // Avaliação de TCC (app em apps/tcc, montado em public/tcc no build)
      { source: "/tcc", destination: "/tcc/index.html" },
      { source: "/tcc/:path*", destination: "/tcc/index.html" },
    ];
  },
};

export default nextConfig;
