'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { MediaItem, WatchHistoryItem } from '@/types';
import { trackEvent } from '@/lib/analyticsClient';

interface WatchlistContextType {
  watchlist: MediaItem[];
  history: WatchHistoryItem[];
  addToWatchlist: (item: MediaItem) => void;
  removeFromWatchlist: (id: number) => void;
  isInWatchlist: (id: number) => boolean;
  addToHistory: (item: WatchHistoryItem) => void;
  removeFromHistory: (id: number) => void;
  clearHistory: () => void;
}

const WatchlistContext = createContext<WatchlistContextType | undefined>(undefined);

const WATCHLIST_KEY = 'cinestream_watchlist';
const HISTORY_KEY = 'cinestream_history';

export function WatchlistProvider({ children }: { children: React.ReactNode }) {
  const [watchlist, setWatchlist] = useState<MediaItem[]>([]);
  const [history, setHistory] = useState<WatchHistoryItem[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    try {
      const savedWatchlist = localStorage.getItem(WATCHLIST_KEY);
      if (savedWatchlist) {
        setWatchlist(JSON.parse(savedWatchlist));
      }
      const savedHistory = localStorage.getItem(HISTORY_KEY);
      if (savedHistory) {
        setHistory(JSON.parse(savedHistory));
      }
    } catch (e) {
      console.error('Failed to load storage:', e);
    } finally {
      setIsLoaded(true);
    }
  }, []);

  useEffect(() => {
    if (!isLoaded) return;
    try {
      localStorage.setItem(WATCHLIST_KEY, JSON.stringify(watchlist));
    } catch (e) {
      console.error('Failed to save watchlist:', e);
    }
  }, [watchlist, isLoaded]);

  useEffect(() => {
    if (!isLoaded) return;
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
    } catch (e) {
      console.error('Failed to save history:', e);
    }
  }, [history, isLoaded]);

  const addToWatchlist = (item: MediaItem) => {
    setWatchlist((prev) => {
      if (prev.some((m) => m.id === item.id)) return prev;
      return [item, ...prev];
    });
    trackEvent('watchlist', {
      action: 'add',
      mediaId: item.id,
      mediaType: item.media_type,
      title: item.title || item.name,
    });
  };

  const removeFromWatchlist = (id: number) => {
    setWatchlist((prev) => prev.filter((m) => m.id !== id));
    trackEvent('watchlist', {
      action: 'remove',
      mediaId: id,
    });
  };

  const isInWatchlist = (id: number) => {
    return watchlist.some((m) => m.id === id);
  };

  const addToHistory = (item: WatchHistoryItem) => {
    setHistory((prev) => {
      // Remove existing entry for same media/season/episode
      const filtered = prev.filter(
        (h) => !(h.id === item.id && h.season === item.season && h.episode === item.episode)
      );
      // Keep most recent 30 items
      return [{ ...item, timestamp: Date.now() }, ...filtered].slice(0, 30);
    });
  };

  const removeFromHistory = (id: number) => {
    setHistory((prev) => prev.filter((h) => h.id !== id));
  };

  const clearHistory = () => {
    setHistory([]);
  };

  return (
    <WatchlistContext.Provider
      value={{
        watchlist,
        history,
        addToWatchlist,
        removeFromWatchlist,
        isInWatchlist,
        addToHistory,
        removeFromHistory,
        clearHistory,
      }}
    >
      {children}
    </WatchlistContext.Provider>
  );
}

export function useWatchlist() {
  const context = useContext(WatchlistContext);
  if (!context) {
    throw new Error('useWatchlist must be used within a WatchlistProvider');
  }
  return context;
}
