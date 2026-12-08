import type { NextConfig } from "next";

const isProd = process.env.NODE_ENV === "production";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  compress: true,
  output: "standalone",
  trailingSlash: false,
  images: {
    remotePatterns: [{ protocol: "https", hostname: "images.unsplash.com" }],
  },
  env: {
    NEXT_PUBLIC_APP_NAME: "Estate Social Studio",
    NEXT_PUBLIC_APP_VERSION: "1.0.0",
  },
  productionBrowserSourceMaps: false,
  cacheComponents: true,
  partialPrefetching: true,
  ...(isProd
    ? {
        // keep the app lean in production while remaining compatible with Netlify + Vercel
        webpack: (config) => {
          config.optimization = {
            ...config.optimization,
            minimize: true,
          };
          return config;
        },
      }
    : {}),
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
