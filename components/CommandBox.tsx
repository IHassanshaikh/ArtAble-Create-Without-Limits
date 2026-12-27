"use client";

import type { RefObject } from "react";

interface CommandBoxProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: (text: string) => void;
  busy: boolean;
  inputRef: RefObject<HTMLInputElement | null>;
}

const SUGGESTIONS = [
  "Create a sunset over the mountains",
  "Add a river in front",
  "Make the sky purple",
  "Add a tree",
];

export function CommandBox({
  value,
  onChange,
  onSubmit,
  busy,
  inputRef,
}: CommandBoxProps) {
  return (
    <div className="space-y-3">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (value.trim() && !busy) {
            onSubmit(value.trim());
          }
        }}
        className="flex flex-col gap-2"
      >
        <label htmlFor="command-input" className="font-bold text-base text-[#1F2937]">
          Type a drawing command (T)
        </label>
        <input
          id="command-input"
          ref={inputRef}
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder='e.g. "Draw a yellow sun"'
          disabled={busy}
          autoComplete="off"
          className="w-full min-h-[52px] px-4 py-3 rounded-2xl bg-[#FFF9F0] border-2 border-[#1F2937]/25 text-lg text-[#1F2937] placeholder:text-[#6B7280]"
        />
        <button
          type="submit"
          disabled={busy || !value.trim()}
          aria-label="Send drawing command"
          className="min-h-[52px] px-5 py-3 rounded-2xl bg-[#6D4AFF] hover:bg-[#5835F0] disabled:opacity-50 text-white font-bold text-xl cursor-pointer transition-colors"
        >
          {busy ? "Drawing…" : "Apply Command"}
        </button>
      </form>

      <div className="pt-1">
        <p className="text-sm font-bold text-[#4B5563] mb-2">Quick prompts:</p>
        <div className="flex flex-wrap gap-2">
          {SUGGESTIONS.map((s) => (
            <button
              key={s}
              type="button"
              disabled={busy}
              onClick={() => onSubmit(s)}
              className="min-h-[48px] px-3 py-2 rounded-xl bg-[#FFF1B8] hover:bg-[#FFC93C] text-[#1F2937] font-bold text-sm border-2 border-[#1F2937]/15 cursor-pointer transition-colors text-left"
            >
              {s}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
