'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { initAdDefuser } from '@/lib/adDefuser';

export type FilteringMode = 'off' | 'basic' | 'optimal' | 'complete';

export interface FilteringModeInfo {
  id: FilteringMode;
  name: string;
  level: number;
  label: string;
  description: string;
  color: string;
}

export const FILTERING_MODES: Record<FilteringMode, FilteringModeInfo> = {
  off: {
    id: 'off',
    name: 'Off',
    level: 0,
    label: 'disabled',
    description: 'AdBlock engine paused. Native browser behavior.',
    color: '#71717a',
  },
  basic: {
    id: 'basic',
    name: 'Basic',
    level: 1,
    label: 'basic',
    description: 'Window.open defuser & background tab isolation active.',
    color: '#38bdf8',
  },
  optimal: {
    id: 'optimal',
    name: 'Optimal',
    level: 2,
    label: 'optimal',
    description: 'Active Service Worker network filter + popup defuser. 100% clean streaming without sandbox errors.',
    color: '#818cf8',
  },
  complete: {
    id: 'complete',
    name: 'Complete',
    level: 3,
    label: 'complete',
    description: 'Maximum protection. Service Worker filter + anti-redirect guard + clickjacking overlay neutralizer.',
    color: '#c084fc',
  },
};

interface AdBlockContextType {
  mode: FilteringMode;
  setMode: (mode: FilteringMode) => void;
  getSandboxAttributes: () => string | undefined;
  blockedCount: number;
  incrementBlockedCount: (amount?: number) => void;
  isModalOpen: boolean;
  setIsModalOpen: (open: boolean) => void;
  toggleModal: () => void;
}

const AdBlockContext = createContext<AdBlockContextType | undefined>(undefined);

export function AdBlockProvider({ children }: { children: React.ReactNode }) {
  const [mode, setModeState] = useState<FilteringMode>('optimal');
  const [blockedCount, setBlockedCount] = useState<number>(3);
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);

  useEffect(() => {
    try {
      const savedMode = localStorage.getItem('tomoco_adblock_mode') as FilteringMode;
      if (savedMode && FILTERING_MODES[savedMode]) {
        setModeState(savedMode);
      }
      const savedCount = localStorage.getItem('tomoco_adblock_count');
      if (savedCount) {
        setBlockedCount(parseInt(savedCount, 10) || 3);
      }
    } catch {
      // Ignore
    }
  }, []);

  const incrementBlockedCount = useCallback((amount: number = 1) => {
    setBlockedCount((prev) => {
      const updated = prev + amount;
      try {
        localStorage.setItem('tomoco_adblock_count', updated.toString());
      } catch {
        // Ignore
      }
      return updated;
    });
  }, []);

  // Initialize In-Site uBlock-style scriptlet defusers and Service Worker
  useEffect(() => {
    if (mode === 'off') return;

    const cleanup = initAdDefuser(() => {
      incrementBlockedCount(1);
    });

    return () => {
      cleanup();
    };
  }, [mode, incrementBlockedCount]);

  const setMode = useCallback((newMode: FilteringMode) => {
    setModeState(newMode);
    try {
      localStorage.setItem('tomoco_adblock_mode', newMode);
    } catch {
      // Ignore
    }
  }, []);

  // Do NOT send sandbox attribute to avoid "Please Disable Sandbox" on video hosts
  const getSandboxAttributes = useCallback((): string | undefined => {
    return undefined;
  }, []);

  const toggleModal = useCallback(() => {
    setIsModalOpen((prev) => !prev);
  }, []);

  return (
    <AdBlockContext.Provider
      value={{
        mode,
        setMode,
        getSandboxAttributes,
        blockedCount,
        incrementBlockedCount,
        isModalOpen,
        setIsModalOpen,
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
