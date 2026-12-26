import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Unsplash resizes on its own CDN; uploaded images are compressed before they reach us.
  images: { loader: "custom", loaderFile: "./src/lib/image-loader.ts" },
  experimental: { serverActions: { bodySizeLimit: "4mb" } },
  turbopack: {
    rules: { "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" } },
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
    ];
  },
};

export default nextConfig;
