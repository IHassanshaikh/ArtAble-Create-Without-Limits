export type ShapeKind = "rect" | "ellipse" | "polygon" | "line";

export type Point = [number, number];

export interface Artwork {
  id: string;
  title: string;
  width: number;
  height: number;
  background: string;
  created_at: string;
  updated_at: string;
}

export interface Shape {
  id: string;
  artwork_id: string;
  kind: ShapeKind;
  label: string;
  x: number | null;
  y: number | null;
  w: number | null;
  h: number | null;
  points: Point[] | null;
  fill: string | null;
  stroke: string | null;
  stroke_width: number;
  z: number;
}

export interface ArtworkWithShapes extends Artwork {
  shapes: Shape[];
}

export interface ShapeInput {
  kind: ShapeKind;
  label: string;
  x?: number;
  y?: number;
  w?: number;
  h?: number;
  points?: Point[];
  fill?: string;
  stroke?: string;
  stroke_width?: number;
  z?: number;
}

export type CommandOp =
  | { op: "add"; shape: ShapeInput }
  | {
      op: "update";
      id: string;
      changes: {
        label?: string;
        fill?: string;
        stroke?: string;
        stroke_width?: number;
        z?: number;
        x?: number;
        y?: number;
        w?: number;
        h?: number;
        points?: Point[];
      };
    }
  | { op: "move"; id: string; dx: number; dy: number }
  | { op: "remove"; id: string }
  | { op: "background"; color: string };

export interface CommandPlan {
  ops: CommandOp[];
  say: string;
}

export const PALETTE: Record<string, string> = {
  violet: "#6D4AFF",
  purple: "#7C5CFF",
  lavender: "#B388FF",
  coral: "#FF5C6C",
  red: "#EF4444",
  sun: "#FFC93C",
  yellow: "#FFC93C",
  gold: "#FBBF24",
  orange: "#FF8C42",
  mint: "#14B8A6",
  teal: "#14B8A6",
  green: "#22C55E",
  sky: "#4CC9F0",
  blue: "#3B82F6",
  navy: "#1E3A8A",
  pink: "#FF8FD8",
  cream: "#FFF9F0",
  white: "#FFFFFF",
  black: "#1F2937",
  gray: "#6B7280",
  grey: "#6B7280",
  brown: "#92400E",
  sunset: "#FF9F68",
  dawn: "#FFF1B8",
  dusk: "#7C5CFF",
};

const HEX_NAMES: Array<[string, [number, number, number]]> = [
  ["yellow", [255, 201, 60]],
  ["orange", [255, 140, 66]],
  ["red", [239, 68, 68]],
  ["coral", [255, 92, 108]],
  ["pink", [255, 143, 216]],
  ["purple", [109, 74, 255]],
  ["lavender", [179, 136, 255]],
  ["blue", [59, 130, 246]],
  ["sky blue", [76, 201, 240]],
  ["teal", [20, 184, 166]],
  ["green", [34, 197, 94]],
  ["brown", [146, 64, 14]],
  ["dark gray", [31, 41, 55]],
  ["gray", [107, 114, 128]],
  ["cream", [255, 249, 240]],
  ["white", [255, 255, 255]],
];

export function resolveColor(input: string | undefined | null): string | null {
  if (!input) return null;
  const trimmed = input.trim().toLowerCase();
  if (/^#[0-9a-f]{6}$/i.test(trimmed)) return trimmed.toUpperCase();
  if (PALETTE[trimmed]) return PALETTE[trimmed].toUpperCase();
  return null;
}

export function describeColor(hex: string | null | undefined): string {
  if (!hex || !/^#[0-9a-f]{6}$/i.test(hex)) return "colored";
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  let best = "colored";
  let bestDist = Infinity;
  for (const [name, [cr, cg, cb]] of HEX_NAMES) {
    const d = (r - cr) ** 2 + (g - cg) ** 2 + (b - cb) ** 2;
    if (d < bestDist) {
      bestDist = d;
      best = name;
    }
  }
  return best;
}
