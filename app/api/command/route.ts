import { NextResponse } from "next/server";
import { z } from "zod";
import { applyCommandPlan, validateCommandPlan } from "@/lib/commands";
import { getArtworkWithShapes, logMessage } from "@/lib/db";
import { parseFallbackCommand } from "@/lib/fallbackParser";
import { planCommandsWithGemini } from "@/lib/gemini";

export const runtime = "nodejs";

const RequestSchema = z.object({
  artworkId: z.string().min(1),
  text: z.string().min(1).max(300).optional(),
  // Optional direct ops mode for validation testing
  ops: z.unknown().optional(),
  say: z.string().optional(),
});

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null);
    const parsedReq = RequestSchema.safeParse(body);
    if (!parsedReq.success) {
      return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
    }

    const { artworkId, text, ops, say } = parsedReq.data;
    const artwork = getArtworkWithShapes(artworkId);
    if (!artwork) {
      return NextResponse.json({ error: "Artwork not found" }, { status: 404 });
    }

    // If caller passes raw ops directly, validate strictly and reject invalid batches
    if (ops !== undefined) {
      const check = validateCommandPlan({ ops, say: say ?? "Updated." }, artwork);
      if (!check.ok) {
        return NextResponse.json({ error: check.error }, { status: 400 });
      }
      const updated = applyCommandPlan(artworkId, check.plan);
      return NextResponse.json({
        artwork: updated,
        shapes: updated.shapes,
        background: updated.background,
        say: check.plan.say,
        source: "direct",
      });
    }

    if (!text || !text.trim()) {
      return NextResponse.json({ error: "Command text is required" }, { status: 400 });
    }

    const cleanText = text.trim();
    logMessage(artworkId, "user", cleanText);

    let source: "ai" | "local" = "local";
    let validPlan = null;

    // 1. Try Gemini first
    const aiRaw = await planCommandsWithGemini(cleanText, artwork);
    if (aiRaw) {
      const check = validateCommandPlan(aiRaw, artwork);
      if (check.ok) {
        validPlan = check.plan;
        source = "ai";
      } else {
        console.warn("[Gemini ops rejected by Zod]", check.error);
      }
    }

    // 2. Fallback to deterministic local parser
    if (!validPlan) {
      const fallback = parseFallbackCommand(cleanText, artwork);
      if (fallback) {
        const check = validateCommandPlan(fallback, artwork);
        if (check.ok) {
          validPlan = check.plan;
          source = "local";
        }
      }
    }

    if (!validPlan) {
      return NextResponse.json(
        {
          error:
            'I did not understand that command yet. Try "Create a sunset over the mountains", "Add a river", or "Make the sky purple".',
          source: "local",
        },
        { status: 422 }
      );
    }

    const updated = applyCommandPlan(artworkId, validPlan);
    logMessage(artworkId, "assistant", validPlan.say);

    return NextResponse.json({
      artwork: updated,
      shapes: updated.shapes,
      background: updated.background,
      say: validPlan.say,
      source,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Command failed" },
      { status: 500 }
    );
  }
}
