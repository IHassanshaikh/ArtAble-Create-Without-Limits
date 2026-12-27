import { NextResponse } from "next/server";
import { getArtworkWithShapes } from "@/lib/db";
import { generateAsciiStl } from "@/lib/stl";

export const runtime = "nodejs";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const artworkId = searchParams.get("artworkId");
  if (!artworkId) {
    return NextResponse.json({ error: "artworkId is required" }, { status: 400 });
  }

  const artwork = getArtworkWithShapes(artworkId);
  if (!artwork) {
    return NextResponse.json({ error: "Artwork not found" }, { status: 404 });
  }

  const stl = generateAsciiStl(artwork);
  const slug =
    artwork.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "artable-piece";

  return new NextResponse(stl, {
    status: 200,
    headers: {
      "Content-Type": "model/stl; charset=utf-8",
      "Content-Disposition": `attachment; filename="${slug}.stl"`,
      "Cache-Control": "no-store",
    },
  });
}
