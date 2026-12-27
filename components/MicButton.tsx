"use client";

interface MicButtonProps {
  listening: boolean;
  busy: boolean;
  onToggle: () => void;
}

export function MicButton({ listening, busy, onToggle }: MicButtonProps) {
  return (
    <div className="flex flex-col items-center gap-3">
      <button
        type="button"
        onClick={onToggle}
        disabled={busy}
        aria-pressed={listening}
        aria-label={
          listening
            ? "Stop listening (Space)"
            : "Start voice command (Space)"
        }
        className={`w-28 h-28 rounded-full font-bold text-white text-xl flex flex-col items-center justify-center shadow-lg transition-transform cursor-pointer select-none border-4 border-white ${
          listening
            ? "bg-[#FF5C6C] mic-listening scale-105"
            : "bg-[#6D4AFF] hover:bg-[#5835F0]"
        } ${busy ? "opacity-60 cursor-wait" : ""}`}
      >
        <svg
          width="36"
          height="36"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
          <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
          <line x1="12" x2="12" y1="19" y2="22" />
        </svg>
        <span className="text-sm mt-1 font-bold tracking-wide">
          {listening ? "STOP" : "SPEAK"}
        </span>
      </button>
      <p className="text-base font-bold text-[#1F2937] text-center">
        {busy
          ? "Updating canvas…"
          : listening
          ? "Listening… speak your idea"
          : "Press Space or tap Speak"}
      </p>
    </div>
  );
}
