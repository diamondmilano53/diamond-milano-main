import type { NextConfig } from "next";
import verifiedWebpKeys from './src/data/webp-media-keys.json';

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: false,
  devIndicators: false,
  outputFileTracingRoot: process.cwd(),
  distDir: process.env.NEXT_ISOLATED_TEST === 'true' ? '.next-test' : '.next',
  async rewrites() {
    const api = process.env.RETAIL_API_ORIGIN || 'http://127.0.0.1:4194';
    return [
      {source:'/api/:path*',destination:api+'/api/:path*'},
      {source:'/media/:asset('+verifiedWebpKeys.join('|')+').webp',destination:api+'/media/:asset'},
      {source:'/media/:path*',destination:api+'/media/:path*'},
      {source:'/admin',destination:api+'/admin'},
      {source:'/admin/:path*',destination:api+'/admin/:path*'},
    ];
  },
  partialPrefetching: false,
  turbopack: {
    root: process.cwd(),
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
