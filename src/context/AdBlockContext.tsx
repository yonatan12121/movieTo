'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { initAdDefusers } from '@/lib/adDefuser';

export type FilteringMode = 'off' | 'basic' | 'optimal' | 'complete';

export interface FilteringModeInfo {
  id: FilteringMode;
  name: string;
  label: string;
  description: string;
  badge: string;
  color: string;
}

export const FILTERING_MODES: Record<FilteringMode, FilteringModeInfo> = {
  off: {
    id: 'off',
    name: 'Off',
    label: 'Disabled',
    description: 'No filtering applied to this site.',
    badge: 'Off',
    color: '#6b7280',
  },
  basic: {
    id: 'basic',
    name: 'Basic',
    label: 'Basic Shield',
    description: 'Lightweight filtering for common banner ads and trackers.',
    badge: 'Basic',
    color: '#3b82f6',
  },
  optimal: {
    id: 'optimal',
    name: 'Optimal',
    label: 'Optimal (Recommended)',
    description: 'Balanced filtering: Blocks intrusive popunders, redirects, and trackers.',
    badge: 'Optimal',
    color: '#10b981',
  },
  complete: {
    id: 'complete',
    name: 'Complete',
    label: 'Complete Shield',
    description: 'Maximum filtering: In-Site Service Worker network blocking & scriptlet defusers.',
    badge: 'Complete',
    color: '#ef4444',
  },
};

interface AdBlockContextType {
  mode: FilteringMode;
  setMode: (mode: FilteringMode) => void;
  blockedCount: number;
  incrementBlockedCount: (count?: number) => void;
  resetBlockedCount: () => void;
  isModalOpen: boolean;
  openModal: () => void;
  closeModal: () => void;
  toggleModal: () => void;
}

const AdBlockContext = createContext<AdBlockContextType | undefined>(undefined);

export function AdBlockProvider({ children }: { children: React.ReactNode }) {
  const [mode, setModeState] = useState<FilteringMode>('complete');
  const [blockedCount, setBlockedCount] = useState<number>(0);
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);

  useEffect(() => {
    try {
      const savedMode = localStorage.getItem('tomoco_adblock_mode') as FilteringMode;
      if (savedMode && FILTERING_MODES[savedMode]) {
        setModeState(savedMode);
      }
      const savedCount = localStorage.getItem('tomoco_adblock_count');
      if (savedCount) {
        setBlockedCount(parseInt(savedCount, 10) || 0);
      } else {
        setBlockedCount(12); // Initial baseline protection counter
      }
    } catch (e) {}

    // Initialize in-page defusers & Service Worker
    initAdDefusers();
  }, []);

  const setMode = (newMode: FilteringMode) => {
    setModeState(newMode);
    try {
      localStorage.setItem('tomoco_adblock_mode', newMode);
    } catch (e) {}
  };

  const incrementBlockedCount = (count = 1) => {
    setBlockedCount((prev) => {
      const next = prev + count;
      try {
        localStorage.setItem('tomoco_adblock_count', next.toString());
      } catch (e) {}
      return next;
    });
  };

  const resetBlockedCount = () => {
    setBlockedCount(0);
    try {
      localStorage.setItem('tomoco_adblock_count', '0');
    } catch (e) {}
  };

  const openModal = () => setIsModalOpen(true);
  const closeModal = () => setIsModalOpen(false);
  const toggleModal = () => setIsModalOpen((prev) => !prev);

  return (
    <AdBlockContext.Provider
      value={{
        mode,
        setMode,
        blockedCount,
        incrementBlockedCount,
        resetBlockedCount,
        isModalOpen,
        openModal,
        closeModal,
        toggleModal,
      }}
    >
      {children}
    </AdBlockContext.Provider>
  );
}

export function useAdBlock() {
  const context = useContext(AdBlockContext);
  if (!context) {
    throw new Error('useAdBlock must be used within an AdBlockProvider');
  }
  return context;
}
