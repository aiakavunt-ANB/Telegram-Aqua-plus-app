/** @type {import('next').NextConfig} */
/** Backend origin — /api va /uploads shu yerga proxy qilinadi */
const backendOrigin = (process.env.BACKEND_ORIGIN || 'http://localhost:4000').replace(/\/+$/, '');

const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // Bitta domen yetarli bo'lishi uchun API va rasmlar shu server orqali uzatiladi
  async rewrites() {
    return [
      { source: '/api/:path*', destination: `${backendOrigin}/api/:path*` },
      { source: '/uploads/:path*', destination: `${backendOrigin}/uploads/:path*` },
    ];
  },
  /*
   * Rasm optimizatorini O'CHIRAMIZ.
   * Ilovada next/image umuman ishlatilmaydi — barcha rasmlar oddiy <img> orqali
   * o'z serverimizdan beriladi. Optimizator yoqilgan tursa, /_next/image
   * ochiq qoladi va u Next.js ning bir nechta jiddiy zaifligiga yo'l ochadi
   * (SVG/AVIF orqali kod ishga tushirish, begona hostdan rasm tortib DoS).
   * hostname: '**' esa istalgan saytdan rasm tortishga ruxsat berardi.
   */
  images: { unoptimized: true },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          // Telegram Mini App'ni iframe'da ochadi
          { key: 'Content-Security-Policy', value: "frame-ancestors 'self' https://*.telegram.org https://web.telegram.org" },
        ],
      },
    ];
  },
};

export default nextConfig;
