import type { NextConfig } from 'next';

const productionHeaders = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'no-referrer' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
  {
    key: 'Content-Security-Policy',
    value: "base-uri 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'self'",
  },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  turbopack: { root: import.meta.dirname },
  serverExternalPackages: ['pdf-parse', '@napi-rs/canvas'],
  async headers() {
    return process.env.NODE_ENV === 'production'
      ? [{ source: '/:path*', headers: productionHeaders }]
      : [];
  },
};

export default nextConfig;
