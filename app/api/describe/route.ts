import { NextResponse } from "next/server";
import { describeArtworkLocally } from "@/lib/describe";
import { getArtworkWithShapes } from "@/lib/db";
import { describeArtworkWithGemini } from "@/lib/gemini";

export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    const body = (await req.json().catch(() => ({}))) as {
      artworkId?: string;
      mode?: "ai" | "local";
    };
    if (!body.artworkId) {
      return NextResponse.json({ error: "artworkId is required" }, { status: 400 });
    }
    const artwork = getArtworkWithShapes(body.artworkId);
    if (!artwork) {
      return NextResponse.json({ error: "Artwork not found" }, { status: 404 });
    }

    const wantAI = body.mode !== "local";
    if (wantAI && artwork.shapes.length > 0) {
      const aiText = await describeArtworkWithGemini(artwork);
      if (aiText) {
        return NextResponse.json({ text: aiText, source: "ai" as const });
      }
    }

    const localText = describeArtworkLocally(artwork);
    return NextResponse.json({ text: localText, source: "local" as const });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Describe failed" },
      { status: 500 }
    );
  }
}
