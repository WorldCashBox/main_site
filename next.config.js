/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  async redirects() {
    return [
      {
        source: '/favicon.ico',
        destination: '/favicon.png',
        permanent: true,
      },
      {
        source: '/avtomatizatsiya',
        destination: 'https://digital.worldcashbox.ru/services/bitrix24',
        permanent: true,
      },
      {
        source: '/tproduct/1-419915743861-iikoserver',
        destination: '/products/x3598467',
        permanent: true,
      },
    ]
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'worldcashbox.ru',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'hub.worldcashbox.ru',
        port: '',
        pathname: '/media/**',
      },
    ],
    domains: ['worldcashbox.ru', 'images.unsplash.com', 'hub.worldcashbox.ru'],
    unoptimized: false,
  },
}

module.exports = nextConfig

