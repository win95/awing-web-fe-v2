import createNextIntlPlugin from "next-intl/plugin";
import type { NextConfig } from "next";

const withNextIntl = createNextIntlPlugin("./src/lib/i18n/request.ts");

const nextConfig: NextConfig = {
  output: "standalone",
  reactCompiler: true,
  images: {
    remotePatterns: [
      {
        protocol: "http",
        hostname: "localhost",
        port: "1337",
        pathname: "/uploads/**",
      },
      {
        protocol: "http",
        hostname: "127.0.0.1",
        port: "1337",
        pathname: "/uploads/**",
      },
      {
        protocol: "https",
        hostname: "**.aw.vn",
      },
      {
        protocol: "https",
        hostname: "**.awing.vn",
      },
      {
        protocol: "https",
        hostname: "**.awing.global",
      },
      {
        protocol: "https",
        hostname: "**.awing.id",
      },
      {
        protocol: "https",
        hostname: "**.aw.internal",
      },
      {
        protocol: "https",
        hostname: "**.strapi.io",
      },
    ],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default withNextIntl(nextConfig);
