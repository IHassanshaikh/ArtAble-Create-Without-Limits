"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import { AccessBar } from "@/components/AccessBar";
import { Canvas } from "@/components/Canvas";
import { CommandBox } from "@/components/CommandBox";
import { MicButton } from "@/components/MicButton";
import { Narrator } from "@/components/Narrator";
import {
  loadSpeechPrefs,
  saveSpeechPrefs,
  speakText,
  startVoiceRecognition,
  stopSpeaking,
  type RecognitionHandle,
  type SpeechPrefs,
} from "@/lib/speech";
import type { ArtworkWithShapes } from "@/lib/types";

export default function StudioPage() {
  const params = useParams<{ id: string }>();
  const artworkId = params.id;

  const [artwork, setArtwork] = useState<ArtworkWithShapes | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  const [commandInput, setCommandInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [listening, setListening] = useState(false);
  const [showLabels, setShowLabels] = useState(false);

  const [narratorText, setNarratorText] = useState("");
  const [narratorSource, setNarratorSource] = useState<"ai" | "local" | "direct" | null>(null);
  const [speechPrefs, setSpeechPrefs] = useState<SpeechPrefs>({ enabled: true, rate: 1 });

  const inputRef = useRef<HTMLInputElement | null>(null);
  const recognitionRef = useRef<RecognitionHandle | null>(null);

  useEffect(() => {
    setSpeechPrefs(loadSpeechPrefs());
  }, []);

  useEffect(() => {
    if (!artworkId) return;
    setLoading(true);
    fetch(`/api/artworks/${artworkId}`)
      .then((res) => {
        if (!res.ok) throw new Error("Artwork not found");
        return res.json();
      })
      .then((data: { artwork: ArtworkWithShapes }) => {
        setArtwork(data.artwork);
        setNarratorText(
          `Loaded "${data.artwork.title}" with ${data.artwork.shapes.length} shapes. Press Space to speak, D to describe, or E to export STL.`
        );
      })
      .catch(() => setError("Could not load this artwork."))
      .finally(() => setLoading(false));
  }, [artworkId]);

  const announce = useCallback(
    (text: string, source: "ai" | "local" | "direct" | null = null, kind: "ok" | "err" = "ok") => {
      setNarratorText(text);
      setNarratorSource(source);
      setToast({ kind, text });
      speakText(text, speechPrefs);
    },
    [speechPrefs]
  );

  const runCommand = useCallback(
    async (text: string) => {
      if (!artworkId || busy) return;
      setBusy(true);
      setToast(null);
      try {
        const res = await fetch("/api/command", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ artworkId, text }),
        });
        const data = (await res.json()) as {
          artwork?: ArtworkWithShapes;
          say?: string;
          source?: "ai" | "local" | "direct";
          error?: string;
        };
        if (!res.ok || !data.artwork) {
          announce(data.error ?? "Could not apply command.", "local", "err");
          return;
        }
        setArtwork(data.artwork);
        setCommandInput("");
        announce(data.say ?? "Canvas updated.", data.source ?? "local", "ok");
      } catch {
        announce("Network error while updating canvas.", "local", "err");
      } finally {
        setBusy(false);
      }
    },
    [artworkId, busy, announce]
  );

  const handleDescribe = useCallback(async () => {
    if (!artworkId || busy) return;
    setBusy(true);
    try {
      const res = await fetch("/api/describe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ artworkId, mode: "ai" }),
      });
      const data = (await res.json()) as {
        text?: string;
        source?: "ai" | "local";
        error?: string;
      };
      if (!res.ok || !data.text) {
        announce(data.error ?? "Could not describe artwork.", "local", "err");
        return;
      }
      announce(data.text, data.source ?? "local", "ok");
    } catch {
      announce("Could not describe artwork.", "local", "err");
    } finally {
      setBusy(false);
    }
  }, [artworkId, busy, announce]);

  const handleExportStl = useCallback(() => {
    if (!artworkId || !artwork) return;
    const url = `/api/export/stl?artworkId=${encodeURIComponent(artworkId)}`;
    const link = document.createElement("a");
    link.href = url;
    link.download = `${artwork.title.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "artable"}.stl`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    announce(`Exported tactile 3D STL model for ${artwork.title}.`, null, "ok");
  }, [artworkId, artwork, announce]);

  const handleExportSvg = useCallback(() => {
    if (!artwork) return;
    const svgEl = document.getElementById("artable-svg-canvas");
    if (!svgEl) return;
    const serializer = new XMLSerializer();
    const source = serializer.serializeToString(svgEl);
    const blob = new Blob([source], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${artwork.title.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "artable"}.svg`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    announce(`Downloaded simplified SVG artwork for ${artwork.title}.`, null, "ok");
  }, [artwork, announce]);

  const handleUndoLast = useCallback(async () => {
    if (!artworkId || !artwork || artwork.shapes.length === 0 || busy) return;
    const last = artwork.shapes[artwork.shapes.length - 1];
    setBusy(true);
    try {
      const res = await fetch("/api/command", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          artworkId,
          ops: [{ op: "remove", id: last.id }],
          say: `Removed ${last.label}.`,
        }),
      });
      const data = (await res.json()) as {
        artwork?: ArtworkWithShapes;
        say?: string;
        error?: string;
      };
      if (!res.ok || !data.artwork) {
        announce(data.error ?? "Could not undo last shape.", "local", "err");
        return;
      }
      setArtwork(data.artwork);
      announce(data.say ?? `Removed ${last.label}.`, "local", "ok");
    } catch {
      announce("Could not undo last shape.", "local", "err");
    } finally {
      setBusy(false);
    }
  }, [artworkId, artwork, busy, announce]);

  const toggleVoice = useCallback(() => {
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }
    stopSpeaking();
    const handle = startVoiceRecognition({
      onInterim: (interim) => setCommandInput(interim),
      onFinal: (finalText) => {
        setCommandInput(finalText);
        setListening(false);
        void runCommand(finalText);
      },
      onError: (msg) => {
        setListening(false);
        announce(msg, "local", "err");
      },
      onEnd: () => setListening(false),
    });
    if (handle) {
      recognitionRef.current = handle;
      setListening(true);
    }
  }, [listening, runCommand, announce]);

  // Keyboard shortcuts: Space (voice), D (describe), E (export), T (type box), Esc (stop)
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.isContentEditable;

      if (e.key === "Escape") {
        recognitionRef.current?.stop();
        stopSpeaking();
        setListening(false);
        if (isTyping) (target as HTMLElement).blur();
        return;
      }

      if (isTyping) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.code === "Space") {
        e.preventDefault();
        toggleVoice();
      } else if (e.key.toLowerCase() === "d") {
        e.preventDefault();
        void handleDescribe();
      } else if (e.key.toLowerCase() === "e") {
        e.preventDefault();
        handleExportStl();
      } else if (e.key.toLowerCase() === "t") {
        e.preventDefault();
        inputRef.current?.focus();
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [toggleVoice, handleDescribe, handleExportStl]);

  function handleToggleSpeech() {
    const next = { ...speechPrefs, enabled: !speechPrefs.enabled };
    setSpeechPrefs(next);
    saveSpeechPrefs(next);
    if (!next.enabled) stopSpeaking();
  }

  function handleChangeRate(rate: number) {
    const next = { ...speechPrefs, rate };
    setSpeechPrefs(next);
    saveSpeechPrefs(next);
  }

  if (loading) {
    return (
      <main id="main-content" className="min-h-screen flex items-center justify-center p-8">
        <p className="text-2xl font-bold text-[#1F2937]">Opening your ArtAble studio…</p>
      </main>
    );
  }

  if (error || !artwork) {
    return (
      <main id="main-content" className="min-h-screen flex flex-col items-center justify-center gap-4 p-8">
        <p className="text-2xl font-bold text-[#FF5C6C]">{error ?? "Artwork not found."}</p>
        <a
          href="/"
          className="min-h-[52px] px-6 py-3 rounded-2xl bg-[#6D4AFF] text-white font-bold text-xl"
        >
          Back to Home
        </a>
      </main>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#FFF9F0] overflow-x-hidden">
      <AccessBar
        title={artwork.title}
        speechPrefs={speechPrefs}
        onToggleSpeech={handleToggleSpeech}
        onChangeRate={handleChangeRate}
        showLabels={showLabels}
        onToggleLabels={() => setShowLabels((v) => !v)}
      />

      <main
        id="main-content"
        className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 py-4 sm:py-6 flex flex-col gap-4 sm:gap-5"
      >
        {toast && (
          <div
            role="status"
            aria-live="polite"
            className={`rounded-2xl px-4 py-3 font-bold text-base border-2 ${
              toast.kind === "err"
                ? "bg-[#FF5C6C]/15 border-[#FF5C6C] text-[#1F2937]"
                : "bg-[#14B8A6]/15 border-[#14B8A6] text-[#1F2937]"
            }`}
          >
            {toast.text}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-[340px_1fr] gap-4 sm:gap-6 items-start">
          {/* Canvas first on mobile so users see art immediately */}
          <section
            aria-label="Drawing canvas area"
            className="flex flex-col gap-3 min-w-0 order-1 lg:order-2"
          >
            <Canvas artwork={artwork} showLabels={showLabels} />
            <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-sm font-bold text-[#4B5563]">
              <span>{artwork.shapes.length} layers</span>
              <span>{artwork.width} × {artwork.height} vector canvas</span>
            </div>
          </section>

          {/* Controls Panel */}
          <aside
            aria-label="Studio controls"
            className="bg-white rounded-3xl p-4 sm:p-5 shadow-md border-2 border-[#1F2937]/10 flex flex-col gap-4 sm:gap-5 order-2 lg:order-1"
          >
            <MicButton listening={listening} busy={busy} onToggle={toggleVoice} />

            <hr className="border-[#E5E7EB]" />

            <CommandBox
              value={commandInput}
              onChange={setCommandInput}
              onSubmit={(t) => void runCommand(t)}
              busy={busy}
              inputRef={inputRef}
            />

            <hr className="border-[#E5E7EB]" />

            <div className="flex flex-col gap-3">
              <button
                type="button"
                onClick={() => void handleDescribe()}
                disabled={busy}
                aria-label="Describe artwork aloud (D)"
                className="min-h-[54px] w-full px-5 py-3 rounded-2xl bg-[#4CC9F0] hover:bg-[#38B6E0] disabled:opacity-60 text-[#1F2937] font-bold text-lg sm:text-xl cursor-pointer transition-colors border-2 border-[#1F2937]/15"
              >
                Describe Scene (D)
              </button>

              <button
                type="button"
                onClick={handleExportStl}
                aria-label="Export 3D-printable tactile STL file (E)"
                className="min-h-[54px] w-full px-5 py-3 rounded-2xl bg-[#14B8A6] hover:bg-[#0D9488] text-white font-bold text-lg sm:text-xl cursor-pointer transition-colors"
              >
                Export STL Relief (E)
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleExportSvg}
                  disabled={artwork.shapes.length === 0}
                  aria-label="Download simplified SVG file"
                  className="min-h-[48px] px-3 py-2 rounded-2xl bg-[#FFF9F0] hover:bg-[#FFF1B8] disabled:opacity-50 text-[#1F2937] font-bold text-sm border-2 border-[#1F2937]/20 cursor-pointer transition-colors"
                >
                  Save SVG
                </button>
                <button
                  type="button"
                  onClick={() => void handleUndoLast()}
                  disabled={busy || artwork.shapes.length === 0}
                  aria-label="Undo last shape added"
                  className="min-h-[48px] px-3 py-2 rounded-2xl bg-[#FFF9F0] hover:bg-[#FF5C6C]/15 disabled:opacity-50 text-[#1F2937] font-bold text-sm border-2 border-[#1F2937]/20 cursor-pointer transition-colors"
                >
                  Undo Layer
                </button>
              </div>

              {artwork.shapes.length > 0 && (
                <button
                  type="button"
                  onClick={() => void runCommand("clear canvas")}
                  disabled={busy}
                  aria-label="Clear all shapes from canvas"
                  className="min-h-[48px] w-full px-5 py-2 rounded-2xl bg-white hover:bg-[#FF5C6C]/15 disabled:opacity-60 text-[#1F2937] font-bold text-base border-2 border-[#1F2937]/20 cursor-pointer transition-colors"
                >
                  Clear Canvas
                </button>
              )}
            </div>

            <p className="text-xs text-[#4B5563] text-center font-bold hidden sm:block">
              Keys: Space Speak · D Describe · E Export · T Type · Esc Stop
            </p>
          </aside>
        </div>

        <Narrator
          text={narratorText}
          source={narratorSource}
          onReplay={() => speakText(narratorText, speechPrefs)}
        />
      </main>
    </div>
  );
}
