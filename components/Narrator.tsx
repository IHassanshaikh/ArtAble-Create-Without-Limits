"use client";

interface NarratorProps {
  text: string;
  source: "ai" | "local" | "direct" | null;
  onReplay: () => void;
}

export function Narrator({ text, source, onReplay }: NarratorProps) {
  return (
    <section
      aria-label="AudioVision narrator bar"
      className="bg-[#4CC9F0]/25 border-2 border-[#1F2937]/15 rounded-2xl px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
    >
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2 mb-1">
          <span className="text-sm font-bold uppercase tracking-wider text-[#1F2937]">
            Narrator
          </span>
          {source && (
            <span
              className={`text-xs font-bold px-2.5 py-0.5 rounded-full border border-[#1F2937]/20 ${
                source === "ai"
                  ? "bg-[#6D4AFF] text-white"
                  : "bg-[#FFFFFF] text-[#1F2937]"
              }`}
            >
              {source === "ai" ? "Gemini AI" : "Local Fallback"}
            </span>
          )}
        </div>
        <p aria-live="polite" className="text-lg font-bold text-[#1F2937] leading-snug">
          {text || "Ready to create. Press Space to speak, D to describe, or E to export STL."}
        </p>
      </div>

      <button
        type="button"
        onClick={onReplay}
        disabled={!text}
        aria-label="Replay last spoken message"
        className="min-h-[48px] px-5 py-2 rounded-xl bg-white hover:bg-[#FFF9F0] disabled:opacity-50 text-[#1F2937] font-bold text-base border-2 border-[#1F2937]/20 cursor-pointer shrink-0"
      >
        Replay
      </button>
    </section>
  );
}
