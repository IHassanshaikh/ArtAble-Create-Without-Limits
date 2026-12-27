"use client";

import Link from "next/link";
import type { SpeechPrefs } from "@/lib/speech";

interface AccessBarProps {
  title: string;
  speechPrefs: SpeechPrefs;
  onToggleSpeech: () => void;
  onChangeRate: (rate: number) => void;
  showLabels: boolean;
  onToggleLabels: () => void;
}

export function AccessBar({
  title,
  speechPrefs,
  onToggleSpeech,
  onChangeRate,
  showLabels,
  onToggleLabels,
}: AccessBarProps) {
  return (
    <header className="bg-white border-b-2 border-[#1F2937]/10 px-3 sm:px-6 py-3">
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:flex-wrap sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <Link
            href="/"
            aria-label="Back to ArtAble home"
            className="min-h-[44px] sm:min-h-[48px] px-3 sm:px-4 py-2 rounded-xl bg-[#FFF9F0] hover:bg-[#FFF1B8] border-2 border-[#1F2937]/15 font-bold text-[#6D4AFF] flex items-center gap-1.5 shrink-0 text-base"
          >
            <span className="text-lg leading-none" aria-hidden="true">←</span>
            <span>ArtAble</span>
          </Link>
          <span className="text-[#4B5563] font-bold" aria-hidden="true">·</span>
          <h1 className="text-lg sm:text-2xl font-bold text-[#1F2937] truncate">
            {title}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={onToggleLabels}
            aria-pressed={showLabels}
            aria-label={showLabels ? "Hide shape labels on canvas" : "Show shape labels on canvas"}
            className={`min-h-[44px] sm:min-h-[48px] px-3 sm:px-4 py-2 rounded-xl font-bold text-sm sm:text-base border-2 cursor-pointer ${
              showLabels
                ? "bg-[#FFC93C] text-[#1F2937] border-[#1F2937]/30"
                : "bg-white text-[#1F2937] border-[#1F2937]/20 hover:bg-[#FFF9F0]"
            }`}
          >
            Labels: {showLabels ? "ON" : "OFF"}
          </button>

          <button
            type="button"
            onClick={onToggleSpeech}
            aria-pressed={speechPrefs.enabled}
            aria-label={speechPrefs.enabled ? "Turn speech output off" : "Turn speech output on"}
            className={`min-h-[44px] sm:min-h-[48px] px-3 sm:px-4 py-2 rounded-xl font-bold text-sm sm:text-base border-2 cursor-pointer ${
              speechPrefs.enabled
                ? "bg-[#14B8A6] text-white border-[#14B8A6]"
                : "bg-white text-[#1F2937] border-[#1F2937]/20"
            }`}
          >
            Speech: {speechPrefs.enabled ? "ON" : "OFF"}
          </button>

          <label className="flex items-center gap-2 bg-[#FFF9F0] px-2.5 py-1.5 rounded-xl border-2 border-[#1F2937]/15 min-h-[44px] sm:min-h-[48px] flex-1 sm:flex-initial min-w-[120px] max-w-[180px]">
            <span className="text-xs sm:text-sm font-bold text-[#1F2937] whitespace-nowrap">
              {speechPrefs.rate.toFixed(1)}×
            </span>
            <input
              type="range"
              min="0.7"
              max="1.5"
              step="0.1"
              value={speechPrefs.rate}
              onChange={(e) => onChangeRate(parseFloat(e.target.value))}
              aria-label="Speech speed"
              className="w-full min-w-[60px] accent-[#6D4AFF] cursor-pointer"
            />
          </label>
        </div>
      </div>
    </header>
  );
}
