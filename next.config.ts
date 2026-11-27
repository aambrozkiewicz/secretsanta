import type { NextConfig } from 'next';
const config: NextConfig = {
  serverExternalPackages: ['better-sqlite3'],
  distDir: process.env.NEXT_DIST_DIR || '.next',
  experimental: {
    agentUpgrade: 'security',
  },
};
export default config;
