'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Shield, Zap, CheckCircle2, Lock } from 'lucide-react';
import { useAdBlock } from '@/context/AdBlockContext';

interface ClickShieldOverlayProps {
  onDisarm?: () => void;
  serverName: string;
}

export default function ClickShieldOverlay({ onDisarm, serverName }: ClickShieldOverlayProps) {
  const { mode, incrementBlockedCount } = useAdBlock();
  const [isArmed, setIsArmed] = useState<boolean>(true);
  const [justDisarmed, setJustDisarmed] = useState<boolean>(false);
  const [blockedInSession, setBlockedInSession] = useState<number>(0);

  // If adblock is off, disable the shield
  const isEnabled = mode !== 'off';

  // Re-arm when server changes
  useEffect(() => {
    setIsArmed(true);
    setJustDisarmed(false);
  }, [serverName]);

  // Window Focus Lock - Prevents rogue embeds from pushing the window to the background
  useEffect(() => {
    if (!isEnabled || typeof window === 'undefined') return;

    let blurTimestamp = 0;

    const handleWindowBlur = () => {
      blurTimestamp = Date.now();
      // If window blurs right after clicking, try to bring focus back
      setTimeout(() => {
        if (Date.now() - blurTimestamp < 1500) {
          window.focus();
          console.log('[Click Shield] Reclaimed focus from popunder attempt');
        }
      }, 100);
    };

    window.addEventListener('blur', handleWindowBlur);
    return () => window.removeEventListener('blur', handleWindowBlur);
  }, [isEnabled]);

  // Intercept the rogue first click(s) that embed ad-networks use for popunders
  const handleShieldClick = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      e.preventDefault();

      // Absorb the click
      incrementBlockedCount(1);
      setBlockedInSession((prev) => prev + 1);
      setJustDisarmed(true);

      // Transition to disarmed state to let user control player directly
      setTimeout(() => {
        setIsArmed(false);
        if (onDisarm) onDisarm();
      }, 300);

      // Hide the "Disarmed" notification badge after 2.5s
      setTimeout(() => {
        setJustDisarmed(false);
      }, 2500);
    },
    [incrementBlockedCount, onDisarm]
  );

  if (!isEnabled) return null;

  return (
    <>
      {/* Invisible Click-Shield Membrane (Catches & neutralizes initial popunder triggers) */}
      {isArmed && (
        <div
          onClick={handleShieldClick}
          className="absolute inset-0 z-20 cursor-pointer bg-transparent group flex items-start justify-end p-3 sm:p-4 select-none"
          title="Click Shield Active: Click once to disarm invisible ad-traps safely"
        >
          {/* Subtle Status Pill in the top-right corner of the video */}
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#0a0d14]/85 border border-cyan-500/40 text-white text-xs font-bold shadow-xl backdrop-blur-md transition-all group-hover:scale-105 group-hover:border-cyan-400">
            <div className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse"></div>
            <Lock className="w-3.5 h-3.5 text-cyan-400" />
            <span className="text-zinc-200">Ad-Trap Shield:</span>
            <span className="text-cyan-400">Armed</span>
          </div>
        </div>
      )}

      {/* Temporary Toast when Ad-Trap is Neutralized */}
      {justDisarmed && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 z-30 pointer-events-none animate-in fade-in slide-in-from-top-3 duration-200">
          <div className="flex items-center gap-2 px-4 py-2 rounded-2xl bg-[#0e1726]/95 border border-emerald-500/50 text-white text-xs font-black shadow-2xl backdrop-blur-md">
            <Zap className="w-4 h-4 text-emerald-400 animate-bounce" />
            <span>Ad-Trap Disarmed! Clean Playback Active</span>
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 ml-1" />
          </div>
        </div>
      )}
    </>
  );
}
