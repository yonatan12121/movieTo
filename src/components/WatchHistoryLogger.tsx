'use client';

import { useEffect } from 'react';
import { useWatchlist } from '@/context/WatchlistContext';
import { WatchHistoryItem } from '@/types';

export default function WatchHistoryLogger(props: WatchHistoryItem) {
  const { addToHistory } = useWatchlist();

  useEffect(() => {
    addToHistory(props);
  }, [props.id, props.season, props.episode]);

  return null;
}
