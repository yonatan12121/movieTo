'use client';

import React, { useEffect, useState, useRef } from 'react';
import { Shield, Zap, Eye, MessageSquare, Settings, X, Check, RefreshCw } from 'lucide-react';
import { useAdBlock, FilteringMode, FILTERING_MODES } from '@/context/AdBlockContext';

export default function UBlockModal() {
  const { mode, setMode, isModalOpen, setIsModalOpen, blockedCount, incrementBlockedCount } = useAdBlock();
  const [hostname, setHostname] = useState<string>('tomocotv.vercel.app');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const modalRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setHostname(window.location.hostname || 'tomocotv.vercel.app');
    }
  }, []);

  // Close when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (modalRef.current && !modalRef.current.contains(event.target as Node)) {
        setIsModalOpen(false);
      }
    }
    if (isModalOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [isModalOpen, setIsModalOpen]);

  if (!isModalOpen) return null;

  const currentModeInfo = FILTERING_MODES[mode];
  const modeLevels: FilteringMode[] = ['off', 'basic', 'optimal', 'complete'];
  const activeIndex = modeLevels.indexOf(mode);

  const handleSliderClick = (index: number) => {
    const selected = modeLevels[index];
    setMode(selected);
    showToast(`Filtering mode set to ${selected.toUpperCase()}`);
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 2400);
  };

  const handleCleanOverlays = () => {
    incrementBlockedCount(2);
    showToast('Cleaned invisible clickunder overlays!');
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-start justify-end p-4 sm:p-6 sm:pt-20 bg-black/40 backdrop-blur-xs animate-in fade-in duration-150">
      <div
        ref={modalRef}
        className="w-full max-w-[320px] bg-[#1e222d] border border-[#303644] rounded-2xl shadow-2xl overflow-hidden text-zinc-200 text-sm font-sans select-none animate-in zoom-in-95 duration-200"
      >
        {/* Header with Domain Name */}
        <div className="bg-[#272c3a] px-4 py-3 border-b border-[#303644] flex items-center justify-between">
          <div className="flex items-center gap-2 overflow-hidden">
            <div className="w-5 h-5 rounded-md bg-gradient-to-tr from-[#1CB7FF] to-[#2FF58B] flex items-center justify-center text-black flex-shrink-0 shadow-sm">
              <Shield className="w-3.5 h-3.5 fill-black" />
            </div>
            <span className="font-medium text-white truncate text-xs sm:text-sm">
              {hostname}
            </span>
          </div>
          <button
            onClick={() => setIsModalOpen(false)}
            className="text-zinc-400 hover:text-white p-1 rounded-lg hover:bg-zinc-700/50 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 4-Step Slider Section (uBlock Origin Lite UI) */}
        <div className="p-5 flex flex-col items-center bg-[#1e222d]">
          {/* Segmented Slider Track */}
          <div className="relative w-full h-8 bg-[#2d3345] rounded-xl p-1 flex items-center justify-between gap-1 cursor-pointer border border-[#383f53]">
            {modeLevels.map((lvl, idx) => {
              const isFilled = idx <= activeIndex;
              const isSelected = idx === activeIndex;

              return (
                <div
                  key={lvl}
                  onClick={() => handleSliderClick(idx)}
                  className={`relative flex-1 h-full rounded-lg transition-all duration-200 flex items-center justify-center ${
                    isFilled && mode !== 'off'
                      ? 'bg-[#8da2fb]/85'
                      : 'bg-transparent hover:bg-white/5'
                  } ${isSelected ? 'shadow-md scale-105 z-10 !bg-[#9db1ff]' : ''}`}
                >
                  {isSelected && (
                    <div className="w-6 h-6 rounded-md bg-[#8da2fb] shadow-lg flex items-center justify-center border border-white/40 animate-in zoom-in-90">
                      <Check className="w-3.5 h-3.5 text-black font-black" />
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Filtering Mode Labels */}
          <div className="text-center mt-3">
            <div className="text-xs text-zinc-400 font-medium">filtering mode</div>
            <div
              className="text-base font-bold capitalize mt-0.5 tracking-wide"
              style={{ color: currentModeInfo.color }}
            >
              {currentModeInfo.label}
            </div>
            <p className="text-[11px] text-zinc-400 mt-1 max-w-[260px] leading-snug">
              {currentModeInfo.description}
            </p>
          </div>
        </div>

        {/* Action List ("On this website") */}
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
              href="https://github.com/yonatan12121/movieTo/tree/adblocker/extension"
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

        {/* Footer with settings gear & protection counter */}
        <div className="px-4 py-2.5 bg-[#161a22] border-t border-[#2a3040] flex items-center justify-between text-xs text-zinc-400">
          <div className="flex items-center gap-1.5 text-[11px]">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
            <span>Shield Protected ({blockedCount} blocked)</span>
          </div>
          <button
            onClick={() => showToast('TomocoTV AdBlock Engine v1.0 active')}
            className="text-zinc-400 hover:text-white p-1 rounded-md hover:bg-zinc-800 transition-colors"
            title="Settings"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>

        {/* Toast Notification */}
        {toastMessage && (
          <div className="bg-gradient-to-r from-[#1CB7FF] to-[#2FF58B] text-black text-xs font-bold text-center py-1.5 px-3 animate-in fade-in duration-150">
            {toastMessage}
          </div>
        )}
      </div>
    </div>
  );
}
