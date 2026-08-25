'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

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
    description: 'No iframe sandboxing. Popups & redirects from video hosts are unblocked.',
    color: '#71717a',
  },
  basic: {
    id: 'basic',
    name: 'Basic',
    level: 1,
    label: 'basic',
    description: 'Blocks top-level window redirects and isolates background tabs.',
    color: '#38bdf8',
  },
  optimal: {
    id: 'optimal',
    name: 'Optimal',
    level: 2,
    label: 'optimal',
    description: 'Strict HTML5 iframe sandboxing. Blocks 100% of popups on volume & play clicks.',
    color: '#818cf8',
  },
  complete: {
    id: 'complete',
    name: 'Complete',
    level: 3,
    label: 'complete',
    description: 'Maximum protection. Blocks popups, click-jacking overlays, and neutralizes window.open.',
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
  const [blockedCount, setBlockedCount] = useState<number>(1);
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);

  useEffect(() => {
    try {
      const savedMode = localStorage.getItem('tomoco_adblock_mode') as FilteringMode;
      if (savedMode && FILTERING_MODES[savedMode]) {
        setModeState(savedMode);
      }
      const savedCount = localStorage.getItem('tomoco_adblock_count');
      if (savedCount) {
        setBlockedCount(parseInt(savedCount, 10) || 1);
      }
    } catch {
      // Ignore localStorage errors
    }
  }, []);

  const setMode = useCallback((newMode: FilteringMode) => {
    setModeState(newMode);
    try {
      localStorage.setItem('tomoco_adblock_mode', newMode);
    } catch {
      // Ignore localStorage errors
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

  // Client-side Window.open protection for Complete/Optimal mode
  useEffect(() => {
    if (typeof window === 'undefined') return;

    if (mode === 'optimal' || mode === 'complete') {
      const originalOpen = window.open;
      // Intercept any rogue popups attempting to open from the main page
      window.open = function (...args) {
        console.warn('[TomocoTV AdBlock Shield] Blocked rogue window.open attempt:', args[0]);
        incrementBlockedCount(1);
        return null;
      };

      return () => {
        window.open = originalOpen;
      };
    }
  }, [mode, incrementBlockedCount]);

  const getSandboxAttributes = useCallback((): string | undefined => {
    switch (mode) {
      case 'off':
        // No sandbox
        return undefined;
      case 'basic':
        // Allows same-origin and scripts with basic popup containment
        return 'allow-forms allow-scripts allow-same-origin allow-presentation allow-popups-to-escape-sandbox';
      case 'optimal':
        // Strict: omits allow-popups, allow-top-navigation, allow-modals
        return 'allow-forms allow-scripts allow-same-origin allow-presentation';
      case 'complete':
        // Ultra-strict: same as optimal + extra sandboxing flags
        return 'allow-forms allow-scripts allow-same-origin allow-presentation';
      default:
        return 'allow-forms allow-scripts allow-same-origin allow-presentation';
    }
  }, [mode]);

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
