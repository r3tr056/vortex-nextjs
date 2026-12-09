/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // No "X-Powered-By" header, and no console output in the production build except errors and warnings.
  poweredByHeader: false,
  compiler: { removeConsole: { exclude: ['error', 'warn'] } },
  // Removed pages: send old links to the pages that replace them.
  async redirects() {
    return [
      { source: '/partner/one-pager', destination: '/partner', permanent: true },
      { source: '/capabilities', destination: '/autonomy', permanent: true },
      // Platforms have name addresses now. The booth AR pages still use some of the old ones.
      { source: '/systems/vas01', destination: '/systems/atlas', permanent: true },
      { source: '/systems/vas02', destination: '/systems', permanent: true },
      { source: '/systems/vas03', destination: '/systems/ranger', permanent: true },
      { source: '/systems/vas04', destination: '/systems/sentinel', permanent: true },
      { source: '/systems/vas05', destination: '/systems/sentinel', permanent: true },
      { source: '/systems/vas06', destination: '/systems/stryker', permanent: true },
    ];
  },
  turbopack: {
    root: __dirname,
  },
  images: {
    formats: ['image/avif', 'image/webp'],
    remotePatterns: [],
    // Fewer sizes mean fewer image transformations on Vercel. A transformed image stays in the cache for 31 days.
    deviceSizes: [640, 828, 1080, 1440, 1920],
    imageSizes: [16, 32, 64, 128, 256, 384],
    minimumCacheTTL: 2678400,
  },
  // Security headers for all pages. The AR page needs the camera, so the camera is allowed on the same origin.
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(self), microphone=(), geolocation=(), payment=()' },
          { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' },
        ],
      },
    ];
  },
};

module.exports = nextConfig;
