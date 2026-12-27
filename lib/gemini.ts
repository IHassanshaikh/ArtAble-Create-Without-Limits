import { GoogleGenAI } from "@google/genai";
import { type ArtworkWithShapes } from "./types";

const DEFAULT_MODEL = process.env.GEMINI_MODEL || "gemini-2.5-flash";

function getClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({ apiKey });
}

export async function planCommandsWithGemini(
  userText: string,
  artwork: ArtworkWithShapes
): Promise<unknown | null> {
  const ai = getClient();
  if (!ai) return null;

  const compactShapes = artwork.shapes.map((s) => ({
    id: s.id,
    kind: s.kind,
    label: s.label,
    x: s.x,
    y: s.y,
    w: s.w,
    h: s.h,
    points: s.points,
    fill: s.fill,
    z: s.z,
  }));

  const systemInstruction = `You are an expert vector illustrator and drawing command planner for ArtAble, an accessible art studio.
Your job is to create charming, recognizable, well-proportioned storybook vector illustrations — NEVER crude 4-shape blobs.

Reply with ONLY valid JSON matching this schema:
{
  "ops": [
    { "op": "add", "shape": { "kind": "rect|ellipse|polygon|line", "label": "descriptive name", "x": 600, "y": 140, "w": 120, "h": 120, "fill": "#FFC93C", "stroke": "#1F2937", "stroke_width": 2, "z": 2 } },
    { "op": "update", "id": "existing_id", "changes": { "fill": "#7C5CFF" } },
    { "op": "move", "id": "existing_id", "dx": -80, "dy": 0 },
    { "op": "remove", "id": "existing_id" },
    { "op": "background", "color": "#FFF1B8" }
  ],
  "say": "Short friendly confirmation under 120 chars."
}

Strict Schema Rules:
- Never output code, markdown, or text outside JSON.
- Only use kinds: rect, ellipse, polygon, line.
- All coordinates MUST stay within 0..${artwork.width} (x) and 0..${artwork.height} (y).
- For rect: x,y is top-left, w,h are width and height.
- For ellipse: x,y is CENTER, w,h are full diameter width and height.
- For polygon: points is [[x,y], ...] with 3 to 16 points.
- For line: points is [[x1,y1], [x2,y2]].
- Max 35 ops per request.
- Any valid 6-digit hex color "#RRGGBB" is allowed.
- For update/move/remove, ONLY use ids that exist in Current Shapes.

Illustration Quality Rules (CRITICAL):
- Use 12 to 28 layered shapes when drawing a new subject or scene so it looks rich, cute, and immediately recognizable.
- NO FLOATING OR DISCONNECTED PARTS: legs, arms, neck, ears, tail, branches, and roofs MUST overlap smoothly into the main body/structure.
- Layer properly with z-order:
  - z 0–1: sky, background bands, distant hills
  - z 2–3: ground, grass, water, shadows
  - z 4–6: back legs, tail, back wings/leaves (slightly darker shade for depth)
  - z 7–10: main torso, body, trunk, house walls, mountain peaks
  - z 11–18: front legs, neck, head, ears, snout/beak, hair/mane, roof, foliage puffs
  - z 19–30: eyes, white eye highlights, nose, mouth/smile, hooves, spots, windows, flowers, details
- Animals: ALWAYS include all 4 legs (back pair darker, overlapping torso, with hooves/paws touching the ground), connected neck + head, ears, snout/muzzle, expressive eyes with white glint, tail, and subtle markings/shading.
- Landscapes: include sky band, sun/clouds, layered hills/mountains (front darker or richer), trees made of trunk + multi-ellipse foliage, foreground flowers/grass/river.
- Styling: use harmonious, warm, storybook hex palettes (soft shading tints, not garish primaries). Use stroke_width 0 or 1 for inner details (eyes, highlights, spots, shading, distant layers) and stroke_width 2 to 3 with a dark tinted stroke (e.g. #2D2A32) for main outlines. Never use heavy black 4px outlines on every tiny piece.
- When editing an existing drawing, keep existing shapes unless asked to remove/replace them.
- CRITICAL Z-ORDER FOR NEW FOREGROUND SUBJECTS: always check the highest z value in Current Shapes and place new foreground objects (animals, people, trees, houses, flowers) at z > max(existing z) so they are NEVER hidden behind mountains or background bands!`;

  try {
    const response = await ai.models.generateContent({
      model: DEFAULT_MODEL,
      contents: `Canvas: ${artwork.width}x${artwork.height}, background: ${artwork.background}
Current Shapes: ${JSON.stringify(compactShapes)}
User request: ${userText}`,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        temperature: 0.3,
      },
    });

    const text = response.text?.trim();
    if (!text) return null;
    const cleaned = text.replace(/^```json\s*/i, "").replace(/```$/i, "").trim();
    return JSON.parse(cleaned) as unknown;
  } catch (err) {
    console.warn("[Gemini command fallback]", err instanceof Error ? err.message : err);
    return null;
  }
}

export async function describeArtworkWithGemini(
  artwork: ArtworkWithShapes
): Promise<string | null> {
  const ai = getClient();
  if (!ai) return null;

  const compactShapes = artwork.shapes.map((s) => ({
    kind: s.kind,
    label: s.label,
    x: s.x,
    y: s.y,
    w: s.w,
    h: s.h,
    points: s.points,
    fill: s.fill,
    z: s.z,
  }));

  try {
    const response = await ai.models.generateContent({
      model: DEFAULT_MODEL,
      contents: `Artwork title: "${artwork.title}" (${artwork.width}x${artwork.height}), background: ${artwork.background}.
Shapes (sorted back to front): ${JSON.stringify(compactShapes)}`,
      config: {
        systemInstruction:
          "You describe digital artwork aloud to a blind artist. Write 2 to 4 vivid, concise, warm sentences stating what objects are present, where they sit (upper/middle/lower, left/center/right), their colors, and how the composition feels. Plain text only, no markdown or bullet lists.",
        temperature: 0.4,
      },
    });

    const text = response.text?.trim();
    return text && text.length > 0 ? text : null;
  } catch (err) {
    console.warn("[Gemini describe fallback]", err instanceof Error ? err.message : err);
    return null;
  }
}
