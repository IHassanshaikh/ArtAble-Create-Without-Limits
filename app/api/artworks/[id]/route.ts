import { NextResponse } from "next/server";
import { deleteArtwork, getArtworkWithShapes, updateArtworkMeta } from "@/lib/db";

export const runtime = "nodejs";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const artwork = getArtworkWithShapes(id);
  if (!artwork) {
    return NextResponse.json({ error: "Artwork not found" }, { status: 404 });
  }
  return NextResponse.json({ artwork });
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const body = (await req.json().catch(() => ({}))) as {
    title?: string;
    background?: string;
  };
  const updated = updateArtworkMeta(id, body);
  if (!updated) {
    return NextResponse.json({ error: "Artwork not found" }, { status: 404 });
  }
  return NextResponse.json({ artwork: updated });
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const ok = deleteArtwork(id);
  if (!ok) {
    return NextResponse.json({ error: "Artwork not found" }, { status: 404 });
  }
  return NextResponse.json({ deleted: true });
}
