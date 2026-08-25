'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Film,
  Tv,
  Flame,
  Bookmark,
  Search,
  Menu,
  X,
  Compass,
  Sparkles,
  Shield,
} from 'lucide-react';
import { useWatchlist } from '@/context/WatchlistContext';
import { useAdBlock, FILTERING_MODES } from '@/context/AdBlockContext';
import SearchBar from './SearchBar';
import JellyfishLogo from './JellyfishLogo';

export default function Navbar() {
  const pathname = usePathname();
  const { watchlist } = useWatchlist();
  const { mode, blockedCount, toggleModal } = useAdBlock();
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 15);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const navLinks = [
    { name: 'Home', href: '/', icon: Flame },
    { name: 'Search', href: '/search', icon: Search },
    { name: 'Movies', href: '/browse?type=movie', icon: Film },
    { name: 'TV Shows', href: '/browse?type=tv', icon: Tv },
    { name: 'Trending', href: '/browse?sort=popularity.desc', icon: Sparkles },
    { name: 'Explore', href: '/browse', icon: Compass },
    {
      name: 'Watchlist',
      href: '/watchlist',
      icon: Bookmark,
      badge: watchlist.length > 0 ? watchlist.length : undefined,
    },
  ];

  const bottomNavLinks = [
    { name: 'Home', href: '/', icon: Flame },
    { name: 'Search', href: '/search', icon: Search },
    { name: 'Movies', href: '/browse?type=movie', icon: Film },
    { name: 'TV Shows', href: '/browse?type=tv', icon: Tv },
    {
      name: 'Watchlist',
      href: '/watchlist',
      icon: Bookmark,
      badge: watchlist.length > 0 ? watchlist.length : undefined,
    },
  ];

  const currentModeInfo = FILTERING_MODES[mode];

  return (
    <>
      <header
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
          isScrolled
            ? 'glass-nav py-3 shadow-xl shadow-black/60'
            : 'bg-gradient-to-b from-[#0a0d14]/95 via-[#0a0d14]/60 to-transparent py-4'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between gap-4">
            {/* Brand Logo - TomocoTV with Jellyfish Logo */}
            <Link href="/" className="flex items-center gap-3 group flex-shrink-0">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-[#1CB7FF]/20 to-[#2FF58B]/20 border border-cyan-500/30 flex items-center justify-center shadow-lg shadow-cyan-500/20 group-hover:scale-110 group-hover:shadow-cyan-500/40 group-hover:border-cyan-400 transition-all duration-300 p-1">
                <JellyfishLogo className="w-8 h-8" />
              </div>
              <div className="flex flex-col">
                <span className="text-xl font-black tracking-tight text-white flex items-center">
                  TOMOCO<span className="text-transparent bg-clip-text bg-gradient-to-r from-[#1CB7FF] to-[#2FF58B] ml-0.5">TV</span>
                </span>
                <span className="text-[9px] uppercase tracking-widest text-zinc-400 font-bold -mt-0.5">
                  Streaming
                </span>
              </div>
            </Link>

            {/* Desktop Navigation Links */}
            <nav className="hidden md:flex items-center gap-1 lg:gap-1.5">
              {navLinks.map((link) => {
                const Icon = link.icon;
                const isActive = pathname === link.href;
                return (
                  <Link
                    key={link.name}
                    href={link.href}
                    className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-semibold transition-all duration-200 relative ${
                      isActive
                        ? 'text-white bg-gradient-to-r from-cyan-500/15 to-emerald-500/15 border border-cyan-500/30 shadow-sm shadow-cyan-500/10'
                        : 'text-zinc-300 hover:text-white hover:bg-zinc-800/60'
                    }`}
                  >
                    <Icon className={`w-4 h-4 ${isActive ? 'text-[#1CB7FF]' : 'text-zinc-400'}`} />
                    <span>{link.name}</span>
                    {link.badge !== undefined && (
                      <span className="ml-1 px-1.5 py-0.2 bg-gradient-to-r from-cyan-500 to-emerald-500 text-black text-xs font-black rounded-full shadow-sm">
                        {link.badge}
                      </span>
                    )}
                  </Link>
                );
              })}
            </nav>

            {/* Search, uBlock Shield & Mobile Actions */}
            <div className="flex items-center gap-2.5 sm:gap-3">
              {/* Desktop Search Bar */}
              <div className="hidden sm:block w-52 md:w-64 lg:w-72">
                <SearchBar />
              </div>

              {/* uBlock Origin Lite Style Shield Button */}
              <button
                onClick={toggleModal}
                title={`AdBlock Shield: ${currentModeInfo.name} Mode (${blockedCount} Blocked)`}
                className={`relative flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-all border shadow-sm ${
                  mode !== 'off'
                    ? 'bg-[#181d2a] hover:bg-[#202738] text-white border-cyan-500/40 shadow-cyan-500/15 hover:border-cyan-400'
                    : 'bg-zinc-900/80 text-zinc-400 hover:text-white border-zinc-800'
                }`}
              >
                <div
                  className={`w-5 h-5 rounded-md flex items-center justify-center text-white ${
                    mode !== 'off'
                      ? 'bg-gradient-to-tr from-[#991b1b] to-[#dc2626] shadow-sm'
                      : 'bg-zinc-700'
                  }`}
                >
                  <Shield className="w-3.5 h-3.5 fill-white" />
                </div>
                <span className="hidden lg:inline text-[11px] font-bold">
                  {currentModeInfo.name}
                </span>
                {blockedCount > 0 && mode !== 'off' && (
                  <span className="px-1.5 py-0.2 rounded-full bg-[#3b82f6] text-white text-[10px] font-black leading-tight shadow-xs">
                    {blockedCount}
                  </span>
                )}
              </button>

              {/* Mobile Search Button */}
              <button
                onClick={() => setSearchOpen(!searchOpen)}
                aria-label="Search"
                className="sm:hidden p-2.5 rounded-xl bg-zinc-900/90 text-zinc-300 hover:text-white border border-zinc-800 hover:border-cyan-500/40"
              >
                <Search className="w-5 h-5 text-cyan-400" />
              </button>

              {/* Mobile Menu Button */}
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                aria-label="Open Menu"
                className="md:hidden p-2.5 rounded-xl bg-zinc-900/90 text-zinc-300 hover:text-white border border-zinc-800 hover:border-cyan-500/40"
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>

          {/* Mobile Search Dropdown */}
          {searchOpen && (
            <div className="sm:hidden mt-3 pt-3 border-t border-zinc-800 animate-in fade-in duration-200">
              <SearchBar onSelect={() => setSearchOpen(false)} />
            </div>
          )}

          {/* Mobile Menu Drawer */}
          {mobileMenuOpen && (
            <div className="md:hidden mt-3 pt-3 pb-2 border-t border-zinc-800 flex flex-col gap-1.5 animate-in fade-in duration-200">
              {navLinks.map((link) => {
                const Icon = link.icon;
                const isActive = pathname === link.href;
                return (
                  <Link
                    key={link.name}
                    href={link.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center justify-between px-4 py-3 rounded-xl text-sm font-semibold ${
                      isActive
                        ? 'text-white bg-gradient-to-r from-cyan-500/20 to-emerald-500/20 border border-cyan-500/40'
                        : 'text-zinc-300 hover:text-white hover:bg-zinc-800/60'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Icon className={`w-5 h-5 ${isActive ? 'text-cyan-400' : 'text-zinc-400'}`} />
                      <span>{link.name}</span>
                    </div>
                    {link.badge !== undefined && (
                      <span className="px-2 py-0.5 bg-gradient-to-r from-cyan-500 to-emerald-500 text-black text-xs font-black rounded-full">
                        {link.badge}
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </header>

      {/* Sleek Mobile Bottom Navigation Bar for Native Android Experience */}
      <nav className="sm:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#0a0d14]/95 backdrop-blur-lg border-t border-zinc-800/80 px-2 py-1.5 flex items-center justify-around">
        {bottomNavLinks.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.name}
              href={item.href}
              className={`flex flex-col items-center justify-center py-1 px-3 rounded-xl transition-all relative ${
                isActive ? 'text-cyan-400 scale-105' : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <div className="relative">
                <Icon className="w-5 h-5" />
                {item.badge !== undefined && (
                  <span className="absolute -top-1.5 -right-2 px-1 py-0.2 bg-gradient-to-r from-cyan-500 to-emerald-500 text-black text-[9px] font-black rounded-full min-w-[14px] text-center">
                    {item.badge}
                  </span>
                )}
              </div>
              <span className="text-[10px] font-bold mt-0.5 tracking-tight">{item.name}</span>
            </Link>
          );
        })}
      </nav>
    </>
  );
}
