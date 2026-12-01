'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Shield, Film, Compass, Sparkles } from 'lucide-react';
import JellyfishLogo from './JellyfishLogo';

export default function Footer() {
  const pathname = usePathname();

  // Hide consumer footer on admin dashboard
  if (pathname?.startsWith('/admin')) {
    return null;
  }

  const genres = [
    { name: 'Action', href: '/browse?genre=28' },
    { name: 'Comedy', href: '/browse?genre=35' },
    { name: 'Sci-Fi', href: '/browse?genre=878' },
    { name: 'Animation', href: '/browse?genre=16' },
    { name: 'Horror', href: '/browse?genre=27' },
    { name: 'Romance', href: '/browse?genre=10749' },
    { name: 'Drama', href: '/browse?genre=18' },
    { name: 'Documentary', href: '/browse?genre=99' },
  ];

  return (
    <footer className="mt-20 border-t border-zinc-800/80 bg-[#0a0d14] text-zinc-400">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Brand Col */}
          <div className="md:col-span-1">
            <Link href="/" className="flex items-center gap-3 mb-3 group">
              <div className="w-9 h-9 rounded-2xl bg-gradient-to-tr from-[#1CB7FF]/20 to-[#2FF58B]/20 border border-cyan-500/30 flex items-center justify-center p-1 group-hover:scale-105 transition-transform">
                <JellyfishLogo className="w-7 h-7" />
              </div>
              <span className="text-lg font-black tracking-tight text-white">
                TOMOCO<span className="text-transparent bg-clip-text bg-gradient-to-r from-[#1CB7FF] to-[#2FF58B]">TV</span>
              </span>
            </Link>
            <p className="text-xs text-zinc-400 leading-relaxed mb-4">
              Your modern streaming portal for movies and TV series with ultra-fast multi-server playback and TMDB catalog.
            </p>
            <div className="text-xs text-zinc-500">
              Powered by TMDB & Multi-CDN Servers
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="text-sm font-bold text-white uppercase tracking-wider mb-3 flex items-center gap-1.5">
              <Film className="w-4 h-4 text-cyan-400" />
              <span>Explore Titles</span>
            </h4>
            <ul className="space-y-2 text-xs">
              <li>
                <Link href="/" prefetch={false} className="hover:text-white transition-colors">
                  Trending Spotlight
                </Link>
              </li>
              <li>
                <Link href="/browse?type=movie" prefetch={false} className="hover:text-white transition-colors">
                  Movies
                </Link>
              </li>
              <li>
                <Link href="/browse?type=tv" prefetch={false} className="hover:text-white transition-colors">
                  TV Series
                </Link>
              </li>
              <li>
                <Link href="/browse" prefetch={false} className="hover:text-white transition-colors">
                  Browse All Categories
                </Link>
              </li>
              <li>
                <Link href="/watchlist" prefetch={false} className="hover:text-white transition-colors">
                  My Library & Watchlist
                </Link>
              </li>
            </ul>
          </div>

          {/* Genres */}
          <div>
            <h4 className="text-sm font-bold text-white uppercase tracking-wider mb-3 flex items-center gap-1.5">
              <Compass className="w-4 h-4 text-emerald-400" />
              <span>Popular Genres</span>
            </h4>
            <div className="grid grid-cols-2 gap-2 text-xs">
              {genres.map((g) => (
                <Link
                  key={g.name}
                  href={g.href}
                  prefetch={false}
                  className="hover:text-cyan-400 transition-colors"
                >
                  {g.name}
                </Link>
              ))}
            </div>
          </div>

          {/* Servers & Tech Architecture */}
          <div>
            <h4 className="text-sm font-bold text-white uppercase tracking-wider mb-3 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-cyan-400" />
              <span>Streaming Servers</span>
            </h4>
            <p className="text-xs text-zinc-400 leading-relaxed mb-3">
              Multi-server CDN streaming network featuring VidAPI, VidLink, VidSrc, and EmbedSu.
            </p>
            <div className="flex flex-wrap gap-1.5">
              <span className="px-2 py-1 bg-[#131825] border border-cyan-500/20 rounded-md text-[10px] font-mono text-cyan-300">
                VidAPI.ru
              </span>
              <span className="px-2 py-1 bg-[#131825] border border-emerald-500/20 rounded-md text-[10px] font-mono text-emerald-300">
                VidLink.pro
              </span>
              <span className="px-2 py-1 bg-[#131825] border border-zinc-800 rounded-md text-[10px] font-mono text-zinc-300">
                VidSrc.xyz
              </span>
              <span className="px-2 py-1 bg-[#131825] border border-zinc-800 rounded-md text-[10px] font-mono text-zinc-300">
                Embed.su
              </span>
            </div>
          </div>
        </div>

        {/* Disclaimer & Copyright */}
        <div className="mt-8 pt-6 border-t border-zinc-800/60 text-[11px] text-zinc-500 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-zinc-500 flex-shrink-0" />
            <span>
              Disclaimer: TomocoTV does not host any media files on its servers. All video streams are embedded from third-party services.
            </span>
          </div>
          <div className="text-zinc-500 text-[11px]">
            &copy; {new Date().getFullYear()} TomocoTV. All rights reserved.
          </div>
        </div>
      </div>
    </footer>
  );
}
