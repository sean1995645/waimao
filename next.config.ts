import type { NextConfig } from 'next';

const config: NextConfig = {
  output: 'export',
  images: { unoptimized: true },
  poweredByHeader: false,
  reactStrictMode: true,
  turbopack: { root: process.cwd() },
  outputFileTracingRoot: process.cwd(),
  webpack(config) {
    config.module.rules.push({ test: /src\/(?:components\/.*\.tsx|config\/site\.ts|data\/catalog\.ts)$/, enforce: 'pre', use: [{ loader: process.cwd() + '/scripts/erp-content-loader.cjs' }] });
    return config;
  },
};

export default config;
