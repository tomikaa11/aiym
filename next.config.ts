import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["@electric-sql/pglite", "pg", "fit-file-parser"],
  async redirects() {
    return [
      { source: "/testosszetetel", destination: "/", permanent: false },
      { source: "/versenyek", destination: "/", permanent: false },
      { source: "/betekintesek", destination: "/", permanent: false },
    ];
  },
};

export default nextConfig;
