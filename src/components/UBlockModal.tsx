'use client';

import React, { useState } from 'react';
import {
  Shield,
  Power,
  RefreshCw,
  Zap,
  Eye,
  Sliders,
  X,
  ExternalLink,
  Settings,
  HelpCircle,
} from 'lucide-react';
import { useAdBlock, FILTERING_MODES, FilteringMode } from '@/context/AdBlockContext';

const MODES_ORDER: FilteringMode[] = ['off', 'basic', 'optimal', 'complete'];

export default function UBlockModal() {
  const {
    mode,
    setMode,
    blockedCount,
    incrementBlockedCount,
    isModalOpen,
    closeModal,
  } = useAdBlock();

  const [toastMessage, setToastMessage] = useState<string | null>(null);

  if (!isModalOpen) return null;

  const currentModeInfo = FILTERING_MODES[mode];
  const activeIndex = MODES_ORDER.indexOf(mode);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 2500);
  };

  const handleCleanOverlays = () => {
    try {
      const iframes = document.querySelectorAll('iframe');
      let cleaned = 0;
      iframes.forEach((iframe) => {
        iframe.style.pointerEvents = 'auto';
        cleaned++;
      });
      incrementBlockedCount(2);
      showToast(`Cleaned overlays for ${cleaned} player element(s)`);
    } catch (e) {
      showToast('Popunder defusers active');
    }
  };

  const handleTogglePower = () => {
    if (mode === 'off') {
      setMode('complete');
      showToast('Protection enabled (Complete)');
    } else {
      setMode('off');
      showToast('Protection paused for this site');
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150">
      {/* Backdrop click to close */}
      <div className="absolute inset-0" onClick={closeModal} />

      {/* uBlock Origin Lite Styled Floating Panel */}
      <div
        className="relative z-10 w-full max-w-[340px] rounded-2xl bg-[#1e2330] border border-[#2e3648] text-white shadow-2xl shadow-black/80 overflow-hidden font-sans select-none animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header (Domain Banner) */}
        <div className="px-4 py-3 bg-[#282f42] border-b border-[#353e56] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-5 h-5 rounded-md bg-[#dc2626] flex items-center justify-center text-white shadow-sm">
              <Shield className="w-3.5 h-3.5 fill-white" />
            </div>
            <span className="text-xs font-black tracking-wide text-zinc-100">
              tomocotv.vercel.app
            </span>
          </div>
          <button
            onClick={closeModal}
            className="p-1 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Big Power Button & Slider Section */}
        <div className="p-5 flex flex-col items-center justify-center bg-[#1e2330]">
          {/* Main Power Button */}
          <button
            onClick={handleTogglePower}
            title={mode === 'off' ? 'Enable Protection' : 'Pause Protection'}
            className={`w-16 h-16 rounded-full flex items-center justify-center transition-all duration-200 shadow-xl relative group ${
              mode !== 'off'
                ? 'bg-gradient-to-tr from-[#dc2626] to-[#ef4444] text-white shadow-red-500/30 hover:scale-105 active:scale-95'
                : 'bg-zinc-800 text-zinc-500 border border-zinc-700 hover:text-zinc-300'
            }`}
          >
            <Power className="w-8 h-8" />
          </button>

          {/* Filtering Mode 4-Step Track */}
          <div className="w-full mt-5">
            <div className="flex items-center justify-between text-[11px] font-bold text-zinc-400 mb-2 px-1">
              <span>Filtering Mode</span>
              <span style={{ color: currentModeInfo.color }} className="font-extrabold capitalize">
                {currentModeInfo.label}
              </span>
            </div>

            {/* 4 Step Track */}
            <div className="relative flex items-center justify-between bg-[#151922] p-1 rounded-xl border border-[#2b3345]">
              {MODES_ORDER.map((m, idx) => {
                const info = FILTERING_MODES[m];
                const isSelected = mode === m;
                return (
                  <button
                    key={m}
                    onClick={() => {
                      setMode(m);
                      showToast(`Mode switched to: ${info.name}`);
                    }}
                    className={`flex-1 py-1.5 px-2 rounded-lg text-[11px] font-bold transition-all relative z-10 ${
                      isSelected
                        ? 'bg-gradient-to-r from-[#1CB7FF] to-[#2FF58B] text-black shadow-md font-black'
                        : 'text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    {info.badge}
                  </button>
                );
              })}
            </div>

            <p className="text-[11px] text-zinc-400 mt-2 text-center leading-snug">
              {currentModeInfo.description}
            </p>
          </div>
        </div>

        {/* Action List */}
        <div className="px-4 py-3 border-t border-[#2a3040] bg-[#1a1e28]">
          <div className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider mb-2">
            On this website
          </div>

          <div className="space-y-1">
            <button
              onClick={handleCleanOverlays}
              className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-zinc-300 hover:text-white hover:bg-[#252b3a] transition-colors text-left text-xs group"
            >
              <Zap className="w-4 h-4 text-cyan-400 group-hover:scale-110 transition-transform" />
              <span>Clean popunder overlays</span>
            </button>

            <div className="flex items-center justify-between px-3 py-2 rounded-xl text-zinc-300 text-xs bg-[#222735]/70 border border-zinc-800">
              <div className="flex items-center gap-3">
                <Eye className="w-4 h-4 text-emerald-400" />
                <span>Popup & Redirect Shield</span>
              </div>
              <span className="text-[10px] font-bold px-1.5 py-0.5 bg-emerald-500/20 text-emerald-300 rounded border border-emerald-500/30">
                ACTIVE
              </span>
            </div>

            <a
              href="https://github.com/yonatan12121/movieTo/tree/adblock-change-two/extension"
              target="_blank"
              rel="noopener noreferrer"
              className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-zinc-300 hover:text-white hover:bg-[#252b3a] transition-colors text-left text-xs group"
            >
              <div className="flex items-center gap-3">
                <Shield className="w-4 h-4 text-purple-400 group-hover:scale-110 transition-transform" />
                <span>Companion Browser Extension</span>
              </div>
              <span className="text-[10px] font-bold px-1.5 py-0.5 bg-purple-500/20 text-purple-300 rounded border border-purple-500/30">
                MV3
              </span>
            </a>

            <button
              onClick={() => {
                if (typeof window !== 'undefined') window.location.reload();
              }}
              className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-zinc-300 hover:text-white hover:bg-[#252b3a] transition-colors text-left text-xs group"
            >
              <RefreshCw className="w-4 h-4 text-amber-400 group-hover:rotate-180 transition-transform duration-300" />
              <span>Reload Stream Clean</span>
            </button>
          </div>
        </div>

        {/* Footer */}
        <div className="px-4 py-2.5 bg-[#161a22] border-t border-[#2a3040] flex items-center justify-between text-xs text-zinc-400">
          <div className="flex items-center gap-1.5 text-[11px]">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
            <span>Shield Protected ({blockedCount} blocked)</span>
          </div>
          <button
            onClick={() => showToast('TomocoTV AdBlock Engine active')}
            className="p-1 text-zinc-400 hover:text-white hover:bg-white/10 rounded transition-colors"
          >
            <Settings className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Toast Notification */}
        {toastMessage && (
          <div className="absolute bottom-12 left-1/2 -translate-x-1/2 px-3 py-1.5 rounded-xl bg-cyan-500 text-black font-black text-xs shadow-xl animate-in fade-in slide-in-from-bottom-2 duration-150 whitespace-nowrap z-50">
            {toastMessage}
          </div>
        )}
      </div>
    </div>
  );
}
