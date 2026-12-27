import { z } from "zod";
import { getArtworkWithShapes, getDb, makeId } from "./db";
import { resolveColor, type ArtworkWithShapes, type CommandPlan, type Point, type Shape } from "./types";

const ColorString = z
  .string()
  .min(1)
  .max(30)
  .transform((val, ctx) => {
    const resolved = resolveColor(val);
    if (!resolved) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `Invalid color: ${val}`,
      });
      return z.NEVER;
    }
    return resolved;
  });

const PointSchema = z.tuple([z.number().finite(), z.number().finite()]);

const ShapeInputSchema = z.object({
  kind: z.enum(["rect", "ellipse", "polygon", "line"]),
  label: z.string().min(1).max(40).default("shape"),
  x: z.number().finite().optional(),
  y: z.number().finite().optional(),
  w: z.number().finite().positive().optional(),
  h: z.number().finite().positive().optional(),
  points: z.array(PointSchema).min(2).max(60).optional(),
  fill: ColorString.optional(),
  stroke: ColorString.optional(),
  stroke_width: z.number().finite().min(0).max(24).optional(),
  z: z.number().finite().min(-10).max(100).optional(),
});

const OpSchema = z.discriminatedUnion("op", [
  z.object({ op: z.literal("add"), shape: ShapeInputSchema }),
  z.object({
    op: z.literal("update"),
    id: z.string().min(1),
    changes: z.object({
      label: z.string().min(1).max(40).optional(),
      fill: ColorString.optional(),
      stroke: ColorString.optional(),
      stroke_width: z.number().finite().min(0).max(24).optional(),
      z: z.number().finite().min(-10).max(100).optional(),
      x: z.number().finite().optional(),
      y: z.number().finite().optional(),
      w: z.number().finite().positive().optional(),
      h: z.number().finite().positive().optional(),
      points: z.array(PointSchema).min(2).max(60).optional(),
    }),
  }),
  z.object({
    op: z.literal("move"),
    id: z.string().min(1),
    dx: z.number().finite(),
    dy: z.number().finite(),
  }),
  z.object({ op: z.literal("remove"), id: z.string().min(1) }),
  z.object({ op: z.literal("background"), color: ColorString }),
]);

export const CommandPlanSchema = z.object({
  ops: z.array(OpSchema).min(1).max(40),
  say: z.string().min(1).max(140),
});

function inBounds(x: number, y: number, w: number, h: number): boolean {
  return x >= -1 && x <= w + 1 && y >= -1 && y <= h + 1;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function validateCommandPlan(
  raw: unknown,
  artwork: ArtworkWithShapes
): { ok: true; plan: CommandPlan } | { ok: false; error: string } {
  const parsed = CommandPlanSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; "),
    };
  }

  const plan = parsed.data;
  const { width, height } = artwork;
  const knownIds = new Set(artwork.shapes.map((s) => s.id));
  const pendingIds = new Set<string>(knownIds);

  for (const op of plan.ops) {
    if (op.op === "add") {
      const s = op.shape;
      if (s.kind === "rect" || s.kind === "ellipse") {
        if (s.x === undefined || s.y === undefined || s.w === undefined || s.h === undefined) {
          return { ok: false, error: `${s.kind} requires x, y, w, h` };
        }
        if (!inBounds(s.x, s.y, width, height)) {
          return { ok: false, error: `${s.label} coordinates out of canvas bounds` };
        }
      } else {
        if (!s.points || s.points.length < (s.kind === "polygon" ? 3 : 2)) {
          return { ok: false, error: `${s.kind} requires valid points array` };
        }
        for (const [px, py] of s.points) {
          if (!inBounds(px, py, width, height)) {
            return { ok: false, error: `${s.label} point [${px},${py}] out of canvas bounds` };
          }
        }
      }
      // Track placeholder count isn't known before insert, so skip adding fake id
    } else if (op.op === "update" || op.op === "move" || op.op === "remove") {
      if (!pendingIds.has(op.id)) {
        return { ok: false, error: `Unknown shape id: ${op.id}` };
      }
      if (op.op === "update" && op.changes.points) {
        for (const [px, py] of op.changes.points) {
          if (!inBounds(px, py, width, height)) {
            return { ok: false, error: `Updated point [${px},${py}] out of canvas bounds` };
          }
        }
      }
      if (op.op === "update" && op.changes.x !== undefined && op.changes.y !== undefined) {
        if (!inBounds(op.changes.x, op.changes.y, width, height)) {
          return { ok: false, error: `Updated coordinates out of canvas bounds` };
        }
      }
      if (op.op === "remove") {
        pendingIds.delete(op.id);
      }
    }
  }

  // Strip any accidental markup from say
  const cleanSay = plan.say.replace(/<[^>]*>/g, "").trim().slice(0, 140) || "Canvas updated.";
  return { ok: true, plan: { ops: plan.ops, say: cleanSay } };
}

export function applyCommandPlan(
  artworkId: string,
  plan: CommandPlan
): ArtworkWithShapes {
  const db = getDb();
  const artwork = getArtworkWithShapes(artworkId);
  if (!artwork) throw new Error("Artwork not found");

  const { width, height } = artwork;
  const maxZ = artwork.shapes.reduce((m, s) => Math.max(m, s.z), 0);
  let nextZ = maxZ + 1;

  const tx = db.transaction(() => {
    const byId = new Map<string, Shape>(artwork.shapes.map((s) => [s.id, s]));

    for (const op of plan.ops) {
      if (op.op === "add") {
        const s = op.shape;
        const id = makeId("shp");
        const z = s.z !== undefined ? Math.round(s.z) : nextZ++;
        db.prepare(
          `INSERT INTO shapes (id, artwork_id, kind, label, x, y, w, h, points, fill, stroke, stroke_width, z)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        ).run(
          id,
          artworkId,
          s.kind,
          s.label.trim().slice(0, 40),
          s.x ?? null,
          s.y ?? null,
          s.w ?? null,
          s.h ?? null,
          s.points ? JSON.stringify(s.points) : null,
          s.fill ?? "#6D4AFF",
          s.stroke ?? "#1F2937",
          s.stroke_width ?? 3,
          z
        );
      } else if (op.op === "update") {
        const existing = byId.get(op.id);
        if (!existing) continue;
        const c = op.changes;
        const updated: Shape = {
          ...existing,
          label: c.label ?? existing.label,
          fill: c.fill ?? existing.fill,
          stroke: c.stroke ?? existing.stroke,
          stroke_width: c.stroke_width ?? existing.stroke_width,
          z: c.z !== undefined ? Math.round(c.z) : existing.z,
          x: c.x ?? existing.x,
          y: c.y ?? existing.y,
          w: c.w ?? existing.w,
          h: c.h ?? existing.h,
          points: c.points ?? existing.points,
        };
        db.prepare(
          `UPDATE shapes
           SET label=?, fill=?, stroke=?, stroke_width=?, z=?, x=?, y=?, w=?, h=?, points=?
           WHERE id=? AND artwork_id=?`
        ).run(
          updated.label,
          updated.fill,
          updated.stroke,
          updated.stroke_width,
          updated.z,
          updated.x,
          updated.y,
          updated.w,
          updated.h,
          updated.points ? JSON.stringify(updated.points) : null,
          op.id,
          artworkId
        );
        byId.set(op.id, updated);
      } else if (op.op === "move") {
        const existing = byId.get(op.id);
        if (!existing) continue;
        if (existing.kind === "rect" || existing.kind === "ellipse") {
          const nx = clamp((existing.x ?? 0) + op.dx, 0, width);
          const ny = clamp((existing.y ?? 0) + op.dy, 0, height);
          db.prepare("UPDATE shapes SET x=?, y=? WHERE id=? AND artwork_id=?").run(
            nx,
            ny,
            op.id,
            artworkId
          );
          byId.set(op.id, { ...existing, x: nx, y: ny });
        } else if (existing.points) {
          const shifted: Point[] = existing.points.map(([px, py]) => [
            clamp(px + op.dx, 0, width),
            clamp(py + op.dy, 0, height),
          ]);
          db.prepare("UPDATE shapes SET points=? WHERE id=? AND artwork_id=?").run(
            JSON.stringify(shifted),
            op.id,
            artworkId
          );
          byId.set(op.id, { ...existing, points: shifted });
        }
      } else if (op.op === "remove") {
        db.prepare("DELETE FROM shapes WHERE id=? AND artwork_id=?").run(
          op.id,
          artworkId
        );
        byId.delete(op.id);
      } else if (op.op === "background") {
        db.prepare(
          "UPDATE artworks SET background=?, updated_at=datetime('now') WHERE id=?"
        ).run(op.color, artworkId);
      }
    }

    db.prepare("UPDATE artworks SET updated_at=datetime('now') WHERE id=?").run(
      artworkId
    );
  });

  tx();
  return getArtworkWithShapes(artworkId)!;
}
