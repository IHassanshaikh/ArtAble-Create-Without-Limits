import { NextResponse } from "next/server";
import { createArtwork, listArtworks } from "@/lib/db";

export const runtime = "nodejs";

export async function GET() {
  try {
    const artworks = listArtworks();
    return NextResponse.json({ artworks });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to list artworks" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const body = (await req.json().catch(() => ({}))) as {
      title?: string;
      width?: number;
      height?: number;
      background?: string;
    };
    const artwork = createArtwork(body);
    return NextResponse.json({ artwork }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to create artwork" },
      { status: 500 }
    );
  }
}
