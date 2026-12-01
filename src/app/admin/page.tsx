'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  Shield,
  Lock,
  Unlock,
  KeyRound,
  Eye,
  EyeOff,
  Activity,
  Users,
  Play,
  Search,
  Bookmark,
  Server,
  Monitor,
  Smartphone,
  Tablet,
  Globe,
  RefreshCw,
  Download,
  Trash2,
  ExternalLink,
  ChevronRight,
  TrendingUp,
  Clock,
  Sparkles,
  Layers,
  ArrowUpRight,
  AlertTriangle,
  MapPin,
  Database,
} from 'lucide-react';
import JellyfishLogo from '@/components/JellyfishLogo';
import { AnalyticsSummary, AnalyticsEvent } from '@/types/analytics';
import { getCountryFlag } from '@/lib/geoUtils';

const STORAGE_AUTH_KEY = 'tomoco_admin_token';
const STORAGE_UNLOCKED_KEY = 'tomoco_admin_unlocked';

export default function AdminPage() {
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isStealthUnlocked, setIsStealthUnlocked] = useState(false);
  const [knockCount, setKnockCount] = useState(0);
  const [token, setToken] = useState<string | null>(null);
  const [authError, setAuthError] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  // Dashboard Data State
  const [summary, setSummary] = useState<AnalyticsSummary | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [lastRefreshed, setLastRefreshed] = useState<Date | null>(null);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [activeTab, setActiveTab] = useState<'overview' | 'streams' | 'traffic' | 'activity'>('overview');
  const [maskIp, setMaskIp] = useState(true);

  const maskIpAddress = (ip?: string) => {
    if (!ip) return '***';
    if (ip === '127.0.0.1' || ip === '::1') return '127.0.0.1 (local)';
    const parts = ip.split('.');
    if (parts.length === 4) {
      return `${parts[0]}.${parts[1]}.*.*`;
    }
    return ip.slice(0, 7) + '***';
  };

  // Check existing session token or stealth unlock on mount
  useEffect(() => {
    try {
      const savedToken = sessionStorage.getItem(STORAGE_AUTH_KEY);
      const unlocked = sessionStorage.getItem(STORAGE_UNLOCKED_KEY);
      
      // Check query parameter secret key or portal flag: ?key=... or ?portal=true
      if (typeof window !== 'undefined') {
        const params = new URLSearchParams(window.location.search);
        if (params.get('portal') === 'true' || params.get('key') || params.get('unlock') === 'true') {
          setIsStealthUnlocked(true);
          sessionStorage.setItem(STORAGE_UNLOCKED_KEY, 'true');
        }
      }

      if (unlocked === 'true') {
        setIsStealthUnlocked(true);
      }

      if (savedToken) {
        setToken(savedToken);
        setIsAuthenticated(true);
        setIsStealthUnlocked(true);
      }
    } catch {
      // Ignore
    }
  }, []);

  // Global stealth keyboard listener: Ctrl + Shift + A or Cmd + Shift + A
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === 'A' || e.key === 'a')) {
        e.preventDefault();
        setIsStealthUnlocked(true);
        sessionStorage.setItem(STORAGE_UNLOCKED_KEY, 'true');
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Secret knock handler (clicking 404 heading 5 times)
  const handleKnock = () => {
    const nextCount = knockCount + 1;
    setKnockCount(nextCount);
    if (nextCount >= 5) {
      setIsStealthUnlocked(true);
      sessionStorage.setItem(STORAGE_UNLOCKED_KEY, 'true');
      setKnockCount(0);
    }
  };

  // Fetch summary data
  const fetchStats = useCallback(async (authToken?: string) => {
    const activeToken = authToken || token;
    if (!activeToken) return;

    setIsLoading(true);
    try {
      const res = await fetch('/api/analytics/stats', {
        headers: {
          Authorization: `Bearer ${activeToken}`,
        },
      });

      if (res.status === 401) {
        // Token invalid / expired
        setIsAuthenticated(false);
        setToken(null);
        sessionStorage.removeItem(STORAGE_AUTH_KEY);
        setAuthError('Session expired. Please log in again.');
        return;
      }

      if (res.ok) {
        const data: AnalyticsSummary = await res.json();
        setSummary(data);
        setLastRefreshed(new Date());
      }
    } catch (err) {
      console.error('Failed to fetch stats:', err);
    } finally {
      setIsLoading(false);
    }
  }, [token]);

  // Load stats once authenticated
  useEffect(() => {
    if (isAuthenticated && token) {
      fetchStats(token);
    }
  }, [isAuthenticated, token, fetchStats]);

  // Auto-refresh interval (every 30 seconds, paused when tab is hidden)
  useEffect(() => {
    if (!isAuthenticated || !autoRefresh) return;
    const interval = setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      fetchStats();
    }, 30000);
    return () => clearInterval(interval);
  }, [isAuthenticated, autoRefresh, fetchStats]);

  // Handle Login
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password) return;

    setIsLoggingIn(true);
    setAuthError('');

    try {
      const res = await fetch('/api/analytics/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });

      const data = await res.json();
      if (res.ok && data.authenticated) {
        setToken(data.token);
        setIsAuthenticated(true);
        sessionStorage.setItem(STORAGE_AUTH_KEY, data.token);
        setPassword('');
        fetchStats(data.token);
      } else {
        setAuthError(data.error || 'Incorrect passcode');
      }
    } catch {
      setAuthError('Connection failed. Please check network.');
    } finally {
      setIsLoggingIn(false);
    }
  };

  // Handle Logout & Re-Cloak Portal
  const handleLogout = () => {
    setIsAuthenticated(false);
    setIsStealthUnlocked(false);
    setToken(null);
    setSummary(null);
    sessionStorage.removeItem(STORAGE_AUTH_KEY);
    sessionStorage.removeItem(STORAGE_UNLOCKED_KEY);
  };

  // Handle Data Reset
  const handleResetData = async () => {
    if (!token) return;
    try {
      const res = await fetch('/api/analytics/reset', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        setShowResetConfirm(false);
        fetchStats();
      }
    } catch (err) {
      console.error('Reset error:', err);
    }
  };

  // Export JSON Report
  const handleExportJSON = () => {
    if (!summary) return;
    const blob = new Blob([JSON.stringify(summary, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tomocotv-analytics-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Helper format relative time
  const formatTimeAgo = (timestamp: number) => {
    const diffSec = Math.floor((Date.now() - timestamp) / 1000);
    if (diffSec < 60) return `${diffSec}s ago`;
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return `${diffMin}m ago`;
    const diffHour = Math.floor(diffMin / 60);
    if (diffHour < 24) return `${diffHour}h ago`;
    return `${Math.floor(diffHour / 24)}d ago`;
  };

  // 1. STEALTH 404 CLOAK (When unauthenticated & not unlocked)
  if (!isAuthenticated && !isStealthUnlocked) {
    return (
      <div className="min-h-[75vh] flex flex-col items-center justify-center text-center px-4 py-20 select-none">
        <button
          onClick={handleKnock}
          className="text-8xl sm:text-9xl font-black text-zinc-800/80 hover:text-zinc-700/80 tracking-tighter mb-4 transition-colors outline-none cursor-default active:scale-95"
          title=""
          tabIndex={-1}
        >
          404
        </button>
        <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight mb-2">
          Page Not Found
        </h1>
        <p className="text-xs text-zinc-400 max-w-sm mb-6 leading-relaxed">
          The page you requested could not be found or has been moved.
        </p>
        <Link
          href="/"
          className="px-5 py-2.5 rounded-xl bg-[#131825] hover:bg-zinc-800 border border-zinc-800 text-xs font-semibold text-zinc-300 hover:text-white transition-all shadow-md"
        >
          Return to Homepage
        </Link>
      </div>
    );
  }

  // 2. HARDENED PASSCODE LOGIN SCREEN
  if (!isAuthenticated) {
    return (
      <div className="min-h-[85vh] flex items-center justify-center px-4 py-16">
        <div className="w-full max-w-md bg-[#10141e]/95 border border-cyan-500/30 rounded-3xl p-8 sm:p-10 shadow-2xl shadow-cyan-500/10 backdrop-blur-xl relative overflow-hidden animate-in fade-in zoom-in-95 duration-200">
          {/* Top accent glow */}
          <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-[#1CB7FF] via-[#2FF58B] to-[#1CB7FF]" />

          <div className="flex flex-col items-center text-center mb-8">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-[#1CB7FF]/20 to-[#2FF58B]/20 border border-cyan-500/40 flex items-center justify-center p-2 mb-4 shadow-lg shadow-cyan-500/20">
              <JellyfishLogo className="w-12 h-12" />
            </div>
            <h1 className="text-2xl font-black tracking-tight text-white flex items-center gap-2">
              <span>TOMOCO</span>
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#1CB7FF] to-[#2FF58B]">
                ADMIN
              </span>
            </h1>
            <p className="text-xs text-zinc-400 mt-1.5">
              Secure Traffic & Analytics Dashboard Console
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-5">
            <div>
              <label className="block text-xs font-bold text-zinc-300 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                <KeyRound className="w-3.5 h-3.5 text-cyan-400" />
                <span>Admin Passcode</span>
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter admin passcode"
                  autoFocus
                  required
                  className="w-full bg-[#0a0d14] border border-zinc-700 focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400 rounded-xl px-4 py-3 text-sm text-white placeholder-zinc-500 outline-none transition-all pr-11"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white p-1"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {authError && (
              <div className="p-3 rounded-xl bg-red-950/40 border border-red-500/30 text-red-400 text-xs flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                <span>{authError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={isLoggingIn}
              className="w-full py-3 px-4 rounded-xl font-black text-sm text-black bg-gradient-to-r from-[#1CB7FF] to-[#2FF58B] hover:opacity-95 active:scale-[0.99] transition-all shadow-lg shadow-cyan-500/25 flex items-center justify-center gap-2"
            >
              {isLoggingIn ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Verifying Credentials...</span>
                </>
              ) : (
                <>
                  <Unlock className="w-4 h-4" />
                  <span>Access Dashboard</span>
                </>
              )}
            </button>
          </form>

          <div className="mt-8 pt-6 border-t border-zinc-800 text-center text-zinc-500 text-[11px] flex items-center justify-center gap-1.5">
            <Shield className="w-3.5 h-3.5 text-cyan-400" />
            <span>Protected by HMAC session signing & IP lockout rate limiting</span>
          </div>
        </div>
      </div>
    );
  }

  // 2. AUTHENTICATED DASHBOARD
  return (
    <div className="min-h-screen pb-20 pt-6 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
      {/* Top Header Bar */}
      <div className="bg-[#10141e]/90 border border-zinc-800 rounded-3xl p-5 sm:p-6 mb-8 shadow-xl backdrop-blur-md flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-[#1CB7FF]/20 to-[#2FF58B]/20 border border-cyan-500/40 flex items-center justify-center p-1.5 shadow-md shadow-cyan-500/10">
            <JellyfishLogo className="w-9 h-9" />
          </div>
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-xl sm:text-2xl font-black tracking-tight text-white">
                Admin Analytics Console
              </h1>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-500/15 border border-emerald-500/30 text-emerald-400">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                Live
              </span>
              {summary?.storageType === 'cloud_redis' ? (
                <span
                  className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-cyan-500/15 border border-cyan-500/30 text-cyan-300"
                  title="Connected to Upstash Cloud Redis. Data is 100% persistent across Vercel cold restarts."
                >
                  <Database className="w-3 h-3 text-cyan-400" />
                  <span>Cloud Redis</span>
                </span>
              ) : summary?.storageType === 'redis_error' ? (
                <span
                  className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-red-500/20 border border-red-500/40 text-red-400 animate-pulse"
                  title="Redis keys configured in Vercel, but connection failed (database not found or invalid token). Falling back to temp memory."
                >
                  <AlertTriangle className="w-3 h-3 text-red-400" />
                  <span>Redis Disconnected</span>
                </span>
              ) : (
                <span
                  className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-amber-500/15 border border-amber-500/30 text-amber-300"
                  title="Running on local/temp disk. Connect Upstash Redis on Vercel for 24/7 cloud persistence."
                >
                  <Database className="w-3 h-3 text-amber-400" />
                  <span>Local Disk</span>
                </span>
              )}
            </div>
            <p className="text-xs text-zinc-400 mt-0.5 flex items-center gap-2">
              <span>TomocoTV Real-Time Statistics & User Activity</span>
              {lastRefreshed && (
                <span className="text-zinc-500 hidden sm:inline">
                  • Last updated: {lastRefreshed.toLocaleTimeString()}
                </span>
              )}
            </p>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto justify-end">
          <button
            onClick={() => setAutoRefresh(!autoRefresh)}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all flex items-center gap-1.5 ${
              autoRefresh
                ? 'bg-cyan-500/15 border-cyan-500/30 text-cyan-300'
                : 'bg-zinc-800/60 border-zinc-700 text-zinc-400'
            }`}
          >
            <Activity className="w-3.5 h-3.5" />
            <span>Auto (30s): {autoRefresh ? 'ON' : 'OFF'}</span>
          </button>

          <button
            onClick={() => fetchStats()}
            disabled={isLoading}
            className="p-2 rounded-xl bg-[#131825] hover:bg-zinc-800 border border-zinc-700 text-zinc-300 hover:text-white transition-colors"
            title="Refresh Now"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin text-cyan-400' : ''}`} />
          </button>

          <button
            onClick={handleExportJSON}
            className="px-3 py-1.5 rounded-xl bg-[#131825] hover:bg-cyan-950/40 border border-zinc-700 hover:border-cyan-500/40 text-xs font-semibold text-zinc-300 hover:text-cyan-300 transition-colors flex items-center gap-1.5"
            title="Download Full Analytics Backup (JSON)"
          >
            <Download className="w-3.5 h-3.5 text-cyan-400" />
            <span className="hidden sm:inline">Backup</span>
          </button>

          <button
            onClick={() => setShowResetConfirm(true)}
            className="p-2 rounded-xl bg-[#131825] hover:bg-red-950/50 border border-zinc-700 hover:border-red-500/40 text-zinc-400 hover:text-red-400 transition-colors"
            title="Reset All Metrics"
          >
            <Trash2 className="w-4 h-4" />
          </button>

          <Link
            href="/"
            className="px-3.5 py-1.5 rounded-xl bg-[#131825] hover:bg-zinc-800 border border-zinc-700 text-xs font-semibold text-zinc-300 hover:text-white transition-colors flex items-center gap-1.5"
          >
            <span>Visit Site</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>

          <button
            onClick={handleLogout}
            className="px-3 py-1.5 rounded-xl bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 text-xs font-semibold text-red-400 transition-colors flex items-center gap-1.5"
          >
            <Lock className="w-3.5 h-3.5" />
            <span>Lock</span>
          </button>
        </div>
      </div>

      {/* Confirmation Modal for Reset */}
      {showResetConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-[#10141e] border border-red-500/40 rounded-2xl p-6 max-w-sm w-full shadow-2xl">
            <h3 className="text-lg font-bold text-white mb-2 flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-red-400" />
              <span>Reset Analytics Data?</span>
            </h3>
            <p className="text-xs text-zinc-400 mb-6 leading-relaxed">
              This will permanently clear all recorded hits, visitor history, stream counters, and search logs. This action cannot be undone.
            </p>
            <div className="flex items-center justify-end gap-3">
              <button
                onClick={() => setShowResetConfirm(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-zinc-300 hover:bg-zinc-800 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleResetData}
                className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-red-600 hover:bg-red-700 transition-colors shadow-lg shadow-red-600/30"
              >
                Confirm Reset
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Top 5 KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 mb-8">
        {/* KPI 1: Total Hits */}
        <div className="bg-[#10141e]/90 border border-zinc-800 rounded-2xl p-4 shadow-lg relative overflow-hidden group hover:border-cyan-500/40 transition-colors">
          <div className="flex items-center justify-between text-zinc-400 mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider">Total Hits</span>
            <Activity className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="text-2xl sm:text-3xl font-black text-white">
            {summary?.totalHits?.toLocaleString() || 0}
          </div>
          <div className="text-[11px] text-cyan-400 mt-1 flex items-center gap-1 font-medium">
            <TrendingUp className="w-3 h-3" />
            <span>Today: +{summary?.todayHits || 0}</span>
          </div>
        </div>

        {/* KPI 2: Unique Visitors */}
        <div className="bg-[#10141e]/90 border border-zinc-800 rounded-2xl p-4 shadow-lg relative overflow-hidden group hover:border-emerald-500/40 transition-colors">
          <div className="flex items-center justify-between text-zinc-400 mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider">Unique Visitors</span>
            <Users className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl sm:text-3xl font-black text-white">
            {summary?.uniqueVisitors?.toLocaleString() || 0}
          </div>
          <div className="text-[11px] text-emerald-400 mt-1 flex items-center gap-1 font-medium">
            <TrendingUp className="w-3 h-3" />
            <span>Today: +{summary?.todayVisitors || 0}</span>
          </div>
        </div>

        {/* KPI 3: Video Streams Started */}
        <div className="bg-[#10141e]/90 border border-zinc-800 rounded-2xl p-4 shadow-lg relative overflow-hidden group hover:border-cyan-500/40 transition-colors">
          <div className="flex items-center justify-between text-zinc-400 mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider">Streams Started</span>
            <Play className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="text-2xl sm:text-3xl font-black text-white">
            {summary?.totalStreams?.toLocaleString() || 0}
          </div>
          <div className="text-[11px] text-cyan-400 mt-1 flex items-center gap-1 font-medium">
            <TrendingUp className="w-3 h-3" />
            <span>Today: +{summary?.todayStreams || 0}</span>
          </div>
        </div>

        {/* KPI 4: Searches Performed */}
        <div className="bg-[#10141e]/90 border border-zinc-800 rounded-2xl p-4 shadow-lg relative overflow-hidden group hover:border-amber-500/40 transition-colors">
          <div className="flex items-center justify-between text-zinc-400 mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider">Search Queries</span>
            <Search className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl sm:text-3xl font-black text-white">
            {summary?.totalSearches?.toLocaleString() || 0}
          </div>
          <div className="text-[11px] text-zinc-400 mt-1">
            Top: {summary?.topSearches?.[0]?.query || 'None'}
          </div>
        </div>

        {/* KPI 5: Watchlist Interactions */}
        <div className="bg-[#10141e]/90 border border-zinc-800 rounded-2xl p-4 shadow-lg relative overflow-hidden group hover:border-purple-500/40 transition-colors col-span-2 sm:col-span-1">
          <div className="flex items-center justify-between text-zinc-400 mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider">Watchlist Actions</span>
            <Bookmark className="w-4 h-4 text-purple-400" />
          </div>
          <div className="text-2xl sm:text-3xl font-black text-white">
            {summary?.totalWatchlistActions?.toLocaleString() || 0}
          </div>
          <div className="text-[11px] text-zinc-400 mt-1">
            Active ~15m: <span className="text-emerald-400 font-bold">{summary?.activeUsersEstimate || 0}</span>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-zinc-800 mb-8 pb-3 overflow-x-auto no-scrollbar">
        <button
          onClick={() => setActiveTab('overview')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
            activeTab === 'overview'
              ? 'bg-gradient-to-r from-[#1CB7FF] to-[#2FF58B] text-black shadow-md shadow-cyan-500/20'
              : 'text-zinc-400 hover:text-white hover:bg-zinc-800/60'
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          <span>Overview & Trends</span>
        </button>

        <button
          onClick={() => setActiveTab('streams')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
            activeTab === 'streams'
              ? 'bg-gradient-to-r from-[#1CB7FF] to-[#2FF58B] text-black shadow-md shadow-cyan-500/20'
              : 'text-zinc-400 hover:text-white hover:bg-zinc-800/60'
          }`}
        >
          <Play className="w-3.5 h-3.5" />
          <span>Streaming Servers & Media</span>
        </button>

        <button
          onClick={() => setActiveTab('traffic')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
            activeTab === 'traffic'
              ? 'bg-gradient-to-r from-[#1CB7FF] to-[#2FF58B] text-black shadow-md shadow-cyan-500/20'
              : 'text-zinc-400 hover:text-white hover:bg-zinc-800/60'
          }`}
        >
          <Globe className="w-3.5 h-3.5" />
          <span>Geography & Devices</span>
        </button>

        <button
          onClick={() => setActiveTab('activity')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
            activeTab === 'activity'
              ? 'bg-gradient-to-r from-[#1CB7FF] to-[#2FF58B] text-black shadow-md shadow-cyan-500/20'
              : 'text-zinc-400 hover:text-white hover:bg-zinc-800/60'
          }`}
        >
          <Clock className="w-3.5 h-3.5" />
          <span>Real-Time Feed ({summary?.recentActivity?.length || 0})</span>
        </button>
      </div>

      {/* TAB 1: OVERVIEW & TRENDS */}
      {activeTab === 'overview' && (
        <div className="space-y-8">
          {/* 14-Day Traffic Chart */}
          <div className="bg-[#10141e]/90 border border-zinc-800 rounded-3xl p-6 shadow-xl">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 mb-6">
              <div>
                <h2 className="text-base font-bold text-white flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-cyan-400" />
                  <span>14-Day Traffic & Engagement Trend</span>
                </h2>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Daily page views, unique visitors, and media play counts
                </p>
              </div>
              <div className="flex items-center gap-4 text-xs">
                <div className="flex items-center gap-1.5 text-zinc-400">
                  <span className="w-2.5 h-2.5 rounded-full bg-cyan-400" />
                  <span>Page Views</span>
                </div>
                <div className="flex items-center gap-1.5 text-zinc-400">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                  <span>Streams</span>
                </div>
              </div>
            </div>

            {/* SVG / Bar Visualizer */}
            <div className="h-48 w-full flex items-end gap-2 pt-6 pb-2 border-b border-zinc-800/80">
              {summary?.dailyHistory?.map((day) => {
                const maxHits = Math.max(...(summary.dailyHistory.map((d) => d.hits) || [1]), 10);
                const barHeight = Math.max(Math.round((day.hits / maxHits) * 100), 4);
                const streamHeight = Math.max(Math.round((day.streams / maxHits) * 100), 2);

                return (
                  <div key={day.date} className="flex-1 flex flex-col items-center gap-1 group relative">
                    {/* Tooltip on hover */}
                    <div className="absolute -top-14 opacity-0 group-hover:opacity-100 transition-opacity bg-zinc-900 border border-zinc-700 rounded-lg p-1.5 text-[10px] text-white whitespace-nowrap z-20 pointer-events-none shadow-xl">
                      <div className="font-bold text-cyan-300">{day.date}</div>
                      <div>Hits: {day.hits} | Streams: {day.streams}</div>
                    </div>

                    <div className="w-full flex items-end justify-center gap-0.5 h-36">
                      <div
                        style={{ height: `${barHeight}%` }}
                        className="w-full max-w-[14px] bg-gradient-to-t from-cyan-600 to-cyan-400 rounded-t-sm group-hover:brightness-125 transition-all"
                      />
                      <div
                        style={{ height: `${streamHeight}%` }}
                        className="w-full max-w-[14px] bg-gradient-to-t from-emerald-600 to-emerald-400 rounded-t-sm group-hover:brightness-125 transition-all"
                      />
                    </div>
                    <span className="text-[9px] text-zinc-500 font-mono truncate max-w-full">
                      {day.date.split('-').slice(1).join('/')}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Grid: Popular Titles + Server Stats */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Top 10 Most Streamed Titles */}
            <div className="bg-[#10141e]/90 border border-zinc-800 rounded-3xl p-6 shadow-xl">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Play className="w-4 h-4 text-cyan-400" />
                  <span>Top Streamed Titles</span>
                </h3>
                <span className="text-xs text-zinc-500 font-mono">Ranked by Plays</span>
              </div>

              {(!summary?.topMedia || summary.topMedia.length === 0) ? (
                <div className="py-12 text-center text-xs text-zinc-500">
                  No video streams recorded yet. Plays will appear here in real time.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {summary.topMedia.map((m, idx) => (
                    <div
                      key={`${m.mediaType}-${m.id}`}
                      className="flex items-center justify-between p-2.5 rounded-xl bg-[#131825]/60 hover:bg-[#131825] border border-zinc-800/80 transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className={`w-6 text-center font-black text-xs ${idx === 0 ? 'text-amber-400' : idx === 1 ? 'text-zinc-300' : idx === 2 ? 'text-amber-600' : 'text-zinc-500'}`}>
                          #{idx + 1}
                        </span>
                        <div className="min-w-0">
                          <Link
                            href={m.mediaType === 'tv' ? `/watch/tv/${m.id}` : `/watch/movie/${m.id}`}
                            className="text-xs font-bold text-white hover:text-cyan-400 transition-colors truncate block"
                          >
                            {m.title}
                          </Link>
                          <span className="text-[10px] text-zinc-500 uppercase font-semibold">
                            {m.mediaType} • Last played {formatTimeAgo(m.lastPlayed)}
                          </span>
                        </div>
                      </div>
                      <div className="px-2.5 py-1 rounded-lg bg-cyan-500/15 border border-cyan-500/30 text-cyan-300 text-xs font-black">
                        {m.plays} plays
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Server Breakdown */}
            <div className="bg-[#10141e]/90 border border-zinc-800 rounded-3xl p-6 shadow-xl">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Server className="w-4 h-4 text-emerald-400" />
                  <span>Streaming Server Usage</span>
                </h3>
                <span className="text-xs text-zinc-500 font-mono">Multi-CDN</span>
              </div>

              <div className="space-y-4">
                {summary?.serverBreakdown?.map((srv) => (
                  <div key={srv.id} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-zinc-200">{srv.name}</span>
                      <span className="text-zinc-400 font-mono">
                        {srv.count} hits ({srv.percentage}%)
                      </span>
                    </div>
                    <div className="w-full h-2.5 bg-[#0a0d14] rounded-full overflow-hidden border border-zinc-800">
                      <div
                        style={{ width: `${Math.max(srv.percentage, 2)}%` }}
                        className="h-full bg-gradient-to-r from-[#1CB7FF] to-[#2FF58B] rounded-full transition-all duration-500"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: STREAMING SERVERS & MEDIA */}
      {activeTab === 'streams' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Server Distribution Detailed */}
          <div className="bg-[#10141e]/90 border border-zinc-800 rounded-3xl p-6 shadow-xl">
            <h3 className="text-sm font-bold text-white mb-2 flex items-center gap-2">
              <Server className="w-4 h-4 text-cyan-400" />
              <span>Streaming Server Architecture</span>
            </h3>
            <p className="text-xs text-zinc-400 mb-6">
              Track which third-party server nodes users are streaming through
            </p>

            <div className="grid grid-cols-2 gap-3 mb-6">
              {summary?.serverBreakdown?.map((s) => (
                <div key={s.id} className="p-3 rounded-2xl bg-[#131825] border border-zinc-800">
                  <div className="text-[11px] text-zinc-400 font-semibold">{s.name}</div>
                  <div className="text-xl font-black text-white mt-1">{s.count}</div>
                  <div className="text-[10px] text-cyan-400 font-mono mt-0.5">{s.percentage}% of all plays</div>
                </div>
              ))}
            </div>
          </div>

          {/* Top Searches */}
          <div className="bg-[#10141e]/90 border border-zinc-800 rounded-3xl p-6 shadow-xl">
            <h3 className="text-sm font-bold text-white mb-2 flex items-center gap-2">
              <Search className="w-4 h-4 text-amber-400" />
              <span>Top Search Terms</span>
            </h3>
            <p className="text-xs text-zinc-400 mb-6">
              What users are searching for most frequently
            </p>

            {(!summary?.topSearches || summary.topSearches.length === 0) ? (
              <div className="py-12 text-center text-xs text-zinc-500">
                No search queries logged yet.
              </div>
            ) : (
              <div className="space-y-2">
                {summary.topSearches.map((s, idx) => (
                  <div
                    key={s.query}
                    className="flex items-center justify-between p-2.5 rounded-xl bg-[#131825]/60 border border-zinc-800"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="text-xs font-mono text-zinc-500">#{idx + 1}</span>
                      <span className="text-xs font-bold text-zinc-200">"{s.query}"</span>
                    </div>
                    <span className="text-xs font-mono text-cyan-400 px-2 py-0.5 bg-cyan-500/10 rounded-md">
                      {s.count} searches
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: GEOGRAPHY & DEVICES */}
      {activeTab === 'traffic' && (
        <div className="space-y-8">
          {/* Top Row: Countries & Cities Breakdown */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Countries Leaderboard */}
            <div className="bg-[#10141e]/90 border border-zinc-800 rounded-3xl p-6 shadow-xl">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Globe className="w-4 h-4 text-cyan-400" />
                  <span>Visitor Locations by Country</span>
                </h3>
                <span className="text-xs text-zinc-500 font-mono">GeoIP Edge</span>
              </div>

              {(!summary?.countryBreakdown || summary.countryBreakdown.length === 0) ? (
                <div className="py-12 text-center text-xs text-zinc-500">
                  No geographic data logged yet. Incoming traffic will map here automatically.
                </div>
              ) : (
                <div className="space-y-3.5">
                  {summary.countryBreakdown.map((c) => (
                    <div key={c.code} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2">
                          <span className="text-base leading-none">{c.flag}</span>
                          <span className="font-bold text-white">{c.name}</span>
                          <span className="text-[10px] text-zinc-500 font-mono uppercase">({c.code})</span>
                        </div>
                        <span className="font-mono text-zinc-300 font-bold">
                          {c.count} hits <span className="text-cyan-400 font-normal">({c.percentage}%)</span>
                        </span>
                      </div>
                      <div className="w-full h-2 bg-[#0a0d14] rounded-full overflow-hidden border border-zinc-800/80">
                        <div
                          style={{ width: `${Math.max(c.percentage, 3)}%` }}
                          className="h-full bg-gradient-to-r from-[#1CB7FF] to-[#2FF58B] rounded-full transition-all duration-500"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Top Cities */}
            <div className="bg-[#10141e]/90 border border-zinc-800 rounded-3xl p-6 shadow-xl">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-emerald-400" />
                  <span>Top Cities & Regions</span>
                </h3>
                <span className="text-xs text-zinc-500 font-mono">Metro Areas</span>
              </div>

              {(!summary?.cityBreakdown || summary.cityBreakdown.length === 0) ? (
                <div className="py-12 text-center text-xs text-zinc-500">
                  City-level resolution will populate as visitors connect.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {summary.cityBreakdown.map((city, idx) => (
                    <div
                      key={`${city.name}-${idx}`}
                      className="flex items-center justify-between p-2.5 rounded-xl bg-[#131825]/60 border border-zinc-800/80"
                    >
                      <div className="flex items-center gap-2.5">
                        <span className="text-xs font-mono text-zinc-500">#{idx + 1}</span>
                        <span className="text-xs font-bold text-zinc-200">{city.name}</span>
                        <span className="text-[10px] text-zinc-500 font-mono uppercase">({city.country})</span>
                      </div>
                      <span className="text-xs font-mono text-emerald-400 px-2 py-0.5 bg-emerald-500/10 rounded-md font-bold">
                        {city.count} hits
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Bottom Row: Devices, Browsers, Routes */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Device Breakdown */}
            <div className="bg-[#10141e]/90 border border-zinc-800 rounded-3xl p-6 shadow-xl">
              <h3 className="text-sm font-bold text-white mb-4 flex items-center gap-2">
                <Monitor className="w-4 h-4 text-cyan-400" />
                <span>Device Types</span>
              </h3>
              <div className="space-y-4">
                <div className="flex items-center justify-between p-3 rounded-2xl bg-[#131825] border border-zinc-800">
                  <div className="flex items-center gap-2 text-xs font-semibold text-zinc-300">
                    <Monitor className="w-4 h-4 text-cyan-400" />
                    <span>Desktop</span>
                  </div>
                  <span className="text-sm font-black text-white">{summary?.deviceBreakdown?.desktop || 0}</span>
                </div>

                <div className="flex items-center justify-between p-3 rounded-2xl bg-[#131825] border border-zinc-800">
                  <div className="flex items-center gap-2 text-xs font-semibold text-zinc-300">
                    <Smartphone className="w-4 h-4 text-emerald-400" />
                    <span>Mobile</span>
                  </div>
                  <span className="text-sm font-black text-white">{summary?.deviceBreakdown?.mobile || 0}</span>
                </div>

                <div className="flex items-center justify-between p-3 rounded-2xl bg-[#131825] border border-zinc-800">
                  <div className="flex items-center gap-2 text-xs font-semibold text-zinc-300">
                    <Tablet className="w-4 h-4 text-amber-400" />
                    <span>Tablet</span>
                  </div>
                  <span className="text-sm font-black text-white">{summary?.deviceBreakdown?.tablet || 0}</span>
                </div>
              </div>
            </div>

            {/* Browser Breakdown */}
            <div className="bg-[#10141e]/90 border border-zinc-800 rounded-3xl p-6 shadow-xl">
              <h3 className="text-sm font-bold text-white mb-4 flex items-center gap-2">
                <Globe className="w-4 h-4 text-emerald-400" />
                <span>Browsers</span>
              </h3>
              <div className="space-y-3">
                {Object.entries(summary?.browserBreakdown || {}).map(([b, cnt]) => (
                  <div key={b} className="flex items-center justify-between p-2.5 rounded-xl bg-[#131825] border border-zinc-800 text-xs">
                    <span className="text-zinc-300 font-semibold">{b}</span>
                    <span className="font-mono text-cyan-400 font-bold">{cnt}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Page Views by Route */}
            <div className="bg-[#10141e]/90 border border-zinc-800 rounded-3xl p-6 shadow-xl">
              <h3 className="text-sm font-bold text-white mb-4 flex items-center gap-2">
                <Layers className="w-4 h-4 text-purple-400" />
                <span>Top Page Routes</span>
              </h3>
              <div className="space-y-2 max-h-72 overflow-y-auto no-scrollbar">
                {Object.entries(summary?.pageViewsByRoute || {})
                  .sort(([, a], [, b]) => b - a)
                  .slice(0, 10)
                  .map(([route, count]) => (
                    <div key={route} className="flex items-center justify-between p-2 rounded-xl bg-[#131825]/60 border border-zinc-800 text-xs">
                      <span className="text-zinc-300 font-mono truncate max-w-[180px]">{route}</span>
                      <span className="font-mono text-white font-bold">{count}</span>
                    </div>
                  ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: REAL-TIME ACTIVITY FEED */}
      {activeTab === 'activity' && (
        <div className="bg-[#10141e]/90 border border-zinc-800 rounded-3xl p-6 shadow-xl">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-6">
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <Clock className="w-4 h-4 text-cyan-400" />
                <span>Live Event Stream</span>
              </h2>
              <p className="text-xs text-zinc-400 mt-0.5">
                Real-time chronological log of user interactions, IP addresses, and locations across TomocoTV
              </p>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={() => setMaskIp(!maskIp)}
                className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-[#131825] hover:bg-zinc-800 border border-zinc-700 text-zinc-300 transition-colors"
              >
                IP Privacy: <span className={maskIp ? 'text-amber-400' : 'text-emerald-400 font-mono'}>{maskIp ? 'Masked' : 'Full IP'}</span>
              </button>
              <span className="text-xs text-zinc-500 font-mono">Last 50 events</span>
            </div>
          </div>

          {(!summary?.recentActivity || summary.recentActivity.length === 0) ? (
            <div className="py-16 text-center text-xs text-zinc-500">
              No recent events yet. Browse pages or stream videos to see the live stream light up!
            </div>
          ) : (
            <div className="space-y-2.5 max-h-[600px] overflow-y-auto no-scrollbar pr-1">
              {summary.recentActivity.map((evt) => {
                const isStream = evt.type === 'play';
                const isSearch = evt.type === 'search';
                const isServer = evt.type === 'server_change';
                const isWatchlist = evt.type === 'watchlist';
                const isPage = evt.type === 'pageview';

                return (
                  <div
                    key={evt.id}
                    className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 p-3 rounded-2xl bg-[#131825]/80 hover:bg-[#131825] border border-zinc-800/80 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {/* Action Badge */}
                      <span
                        className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider flex-shrink-0 ${
                          isStream
                            ? 'bg-cyan-500/15 border border-cyan-500/30 text-cyan-300'
                            : isSearch
                            ? 'bg-amber-500/15 border border-amber-500/30 text-amber-300'
                            : isServer
                            ? 'bg-emerald-500/15 border border-emerald-500/30 text-emerald-300'
                            : isWatchlist
                            ? 'bg-purple-500/15 border border-purple-500/30 text-purple-300'
                            : 'bg-zinc-800 border border-zinc-700 text-zinc-300'
                        }`}
                      >
                        {evt.type}
                      </span>

                      {/* Detail Text */}
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-white truncate">
                          {isStream && (
                            <span>
                              Streamed <span className="text-cyan-300">{evt.title}</span> on Server {evt.server} {evt.details ? `(${evt.details})` : ''}
                            </span>
                          )}
                          {isSearch && <span>Searched for: <span className="text-amber-300">"{evt.query}"</span></span>}
                          {isServer && <span>Switched Server: <span className="text-emerald-300">{evt.server}</span></span>}
                          {isWatchlist && (
                            <span>
                              {evt.action === 'add' ? 'Added' : 'Removed'} from Watchlist: <span className="text-purple-300">{evt.title || `#${evt.mediaId}`}</span>
                            </span>
                          )}
                          {isPage && (
                            <span className="font-mono text-zinc-300">
                              Viewed {evt.path}
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] text-zinc-500 flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-1">
                          <span>Visitor: <code className="font-mono text-zinc-400">{evt.visitorId.slice(0, 10)}</code></span>
                          {evt.country && (
                            <span className="text-zinc-300 font-medium">
                              • {getCountryFlag(evt.country)} {evt.city && evt.city !== 'Unknown City' ? `${evt.city}, ` : ''}{evt.countryName || evt.country}
                            </span>
                          )}
                          {evt.ip && (
                            <span className="font-mono text-zinc-400">
                              • IP: {maskIp ? maskIpAddress(evt.ip) : evt.ip}
                            </span>
                          )}
                          {evt.device && <span>• {evt.device}</span>}
                          {evt.browser && <span>• {evt.browser}</span>}
                        </div>
                      </div>
                    </div>

                    <div className="text-[10px] text-zinc-500 font-mono flex-shrink-0 self-end sm:self-center">
                      {formatTimeAgo(evt.timestamp)}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
