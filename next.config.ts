import type { NextConfig } from "next";

/** Allow next/image to optimise photos served from the storage bucket's public URL. */
function storagePattern(): {
  protocol: "http" | "https";
  hostname: string;
  port: string;
  pathname: string;
} {
  const base = new URL(process.env.S3_PUBLIC_BASE_URL ?? "http://localhost:9000/keytrack");
  return {
    protocol: base.protocol === "https:" ? "https" : "http",
    hostname: base.hostname,
    port: base.port,
    pathname: `${base.pathname.replace(/\/$/, "")}/photos/**`,
  };
}

const nextConfig: NextConfig = {
  cacheComponents: true,
  // PGlite loads its WebAssembly and data files from its own package folder at run time.
  serverExternalPackages: ["@electric-sql/pglite"],
  partialPrefetching: true,
  images: {
    remotePatterns: [storagePattern()],
    // MinIO runs on localhost in development only; production storage is a public R2 domain.
    dangerouslyAllowLocalIP: process.env.NODE_ENV !== "production",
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

export default nextConfig;
