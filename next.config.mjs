/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    unoptimized: true,
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'image.tmdb.org',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'img.youtube.com',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
        pathname: '/**',
      },
    ],
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          {
            key: 'Content-Security-Policy',
            value:
              "frame-src 'self' https://vidlink.pro https://*.vidlink.pro https://vaplayer.ru https://*.vaplayer.ru https://vidsrc.xyz https://*.vidsrc.xyz https://vidsrc.me https://*.vidsrc.me https://vidsrc.in https://*.vidsrc.in https://vidsrc.cc https://*.vidsrc.cc https://vidsrc.net https://*.vidsrc.net https://embed.su https://*.embed.su https://player.autoembed.cc https://*.autoembed.cc https://www.2embed.cc https://*.2embed.cc https://www.youtube.com https://www.youtube-nocookie.com;",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
