"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import type { Artwork } from "@/lib/types";

export default function HomePage() {
  const router = useRouter();
  const [artworks, setArtworks] = useState<Artwork[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/artworks")
      .then((r) => r.json())
      .then((d: { artworks?: Artwork[] }) => setArtworks(d.artworks ?? []))
      .catch(() => setError("Could not load saved artworks."))
      .finally(() => setLoading(false));
  }, []);

  async function handleNewArtwork() {
    setCreating(true);
    setError(null);
    try {
      const res = await fetch("/api/artworks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: "New Creation" }),
      });
      if (!res.ok) throw new Error("Failed to create artwork");
      const data = (await res.json()) as { artwork: Artwork };
      router.push(`/studio/${data.artwork.id}`);
    } catch {
      setError("Could not create a new artwork. Please try again.");
      setCreating(false);
    }
  }

  return (
    <main id="main-content" className="min-h-screen px-4 sm:px-8 py-10 max-w-5xl mx-auto">
      <header className="mb-10 flex flex-col gap-4">
        <div className="inline-flex items-center gap-3 self-start bg-[#FFC93C]/40 px-4 py-1.5 rounded-full border-2 border-[#1F2937]/15">
          <span className="w-3 h-3 rounded-full bg-[#6D4AFF]" aria-hidden="true" />
          <span className="text-sm font-bold text-[#1F2937] uppercase tracking-wider">
            Accessibility-First Creative Studio
          </span>
        </div>
        <h1 className="text-4xl sm:text-5xl font-bold text-[#1F2937] tracking-tight">
          ArtAble
        </h1>
        <p className="text-xl text-[#4B5563] max-w-2xl">
          Create Without Limits. Speak your ideas into art, hear your composition described aloud, and export raised 3D-printable STL reliefs you can feel.
        </p>
      </header>

      <section aria-label="Start creating" className="flex flex-col sm:flex-row sm:flex-wrap gap-3 sm:gap-4 mb-10 sm:mb-12">
        <button
          type="button"
          onClick={handleNewArtwork}
          disabled={creating}
          aria-label="Create a new blank artwork"
          className="w-full sm:w-auto min-h-[60px] px-7 py-4 rounded-2xl bg-[#6D4AFF] hover:bg-[#5835F0] disabled:opacity-60 text-white font-bold text-lg sm:text-xl shadow-md cursor-pointer transition-colors"
        >
          {creating ? "Opening Studio…" : "+ New Artwork"}
        </button>

        <Link
          href="/studio/demo-sunset"
          aria-label="Open the Sunset Mountains demo artwork"
          className="w-full sm:w-auto min-h-[60px] px-7 py-4 rounded-2xl bg-[#FFC93C] hover:bg-[#FBBF24] text-[#1F2937] font-bold text-lg sm:text-xl shadow-md flex items-center justify-center border-2 border-[#1F2937]/15 transition-colors text-center"
        >
          Open Demo Piece (Sunset Mountains)
        </Link>
      </section>

      {error && (
        <div
          role="alert"
          className="mb-6 p-4 rounded-2xl bg-[#FF5C6C]/15 border-2 border-[#FF5C6C] text-[#1F2937] font-bold"
        >
          {error}
        </div>
      )}

      <section aria-label="Three core capabilities" className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-12">
        <div className="bg-white rounded-3xl p-6 border-2 border-[#1F2937]/10 shadow-sm">
          <div className="w-12 h-12 rounded-2xl bg-[#6D4AFF]/15 text-[#6D4AFF] font-bold text-xl flex items-center justify-center mb-3" aria-hidden="true">
            1
          </div>
          <h2 className="text-xl font-bold mb-1">VoiceCanvas</h2>
          <p className="text-base text-[#4B5563]">
            Speak or type drawing commands. Validated JSON shapes appear live with no mouse needed.
          </p>
        </div>
        <div className="bg-white rounded-3xl p-6 border-2 border-[#1F2937]/10 shadow-sm">
          <div className="w-12 h-12 rounded-2xl bg-[#4CC9F0]/25 text-[#1F2937] font-bold text-xl flex items-center justify-center mb-3" aria-hidden="true">
            2
          </div>
          <h2 className="text-xl font-bold mb-1">AudioVision</h2>
          <p className="text-base text-[#4B5563]">
            Press D to hear objects, colors, sizes, and positions narrated aloud.
          </p>
        </div>
        <div className="bg-white rounded-3xl p-6 border-2 border-[#1F2937]/10 shadow-sm">
          <div className="w-12 h-12 rounded-2xl bg-[#14B8A6]/20 text-[#0D9488] font-bold text-xl flex items-center justify-center mb-3" aria-hidden="true">
            3
          </div>
          <h2 className="text-xl font-bold mb-1">TouchArt</h2>
          <p className="text-base text-[#4B5563]">
            Press E to download a raised 3D-printable STL relief ready for any slicer.
          </p>
        </div>
      </section>

      <section aria-label="Saved artworks">
        <h2 className="text-2xl font-bold text-[#1F2937] mb-4">Your Artworks</h2>
        {loading ? (
          <p className="text-lg text-[#4B5563]">Loading artworks…</p>
        ) : artworks.length === 0 ? (
          <p className="text-lg text-[#4B5563]">
            No artworks yet. Click &ldquo;New Artwork&rdquo; to start creating.
          </p>
        ) : (
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {artworks.map((art) => (
              <li key={art.id}>
                <Link
                  href={`/studio/${art.id}`}
                  className="block bg-white rounded-2xl p-5 border-2 border-[#1F2937]/10 hover:border-[#6D4AFF] shadow-sm transition-colors min-h-[84px]"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-xl font-bold text-[#1F2937]">{art.title}</p>
                      <p className="text-sm text-[#4B5563]">
                        {art.width} × {art.height} canvas
                      </p>
                    </div>
                    <span
                      className="w-10 h-10 rounded-xl border-2 border-[#1F2937]/15 shrink-0"
                      style={{ backgroundColor: art.background }}
                      aria-hidden="true"
                    />
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
