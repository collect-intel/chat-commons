import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  eslint: {
    // Warning: This allows production builds to successfully complete even if
    // your project has ESLInt errors.
    ignoreDuringBuilds: true,
  },
  async redirects() {
    return [
      {
        source: '/captures/:captureId',
        destination: '/c/:captureId',
        permanent: true, // 301 redirect for SEO
      },
    ];
  },
};

export default nextConfig;
