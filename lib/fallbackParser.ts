import {
  PALETTE,
  resolveColor,
  type ArtworkWithShapes,
  type CommandOp,
  type CommandPlan,
  type ShapeInput,
} from "./types";

function presetFor(label: string, colorOverride?: string | null): ShapeInput | null {
  const c = (fallback: string) => colorOverride ?? fallback;
  switch (label) {
    case "sky":
      return {
        kind: "rect",
        label: "sky",
        x: 0,
        y: 0,
        w: 800,
        h: 390,
        fill: c("#FFF1B8"),
        stroke: "#1F2937",
        stroke_width: 2,
        z: 0,
      };
    case "ground":
    case "grass":
      return {
        kind: "rect",
        label,
        x: 0,
        y: 390,
        w: 800,
        h: 210,
        fill: c("#14B8A6"),
        stroke: "#1F2937",
        stroke_width: 3,
        z: 1,
      };
    case "sun":
      return {
        kind: "ellipse",
        label: "sun",
        x: 610,
        y: 145,
        w: 130,
        h: 130,
        fill: c("#FFC93C"),
        stroke: "#1F2937",
        stroke_width: 4,
        z: 2,
      };
    case "moon":
      return {
        kind: "ellipse",
        label: "moon",
        x: 620,
        y: 130,
        w: 100,
        h: 100,
        fill: c("#FFF9F0"),
        stroke: "#1F2937",
        stroke_width: 4,
        z: 2,
      };
    case "mountain":
    case "mountains":
      return {
        kind: "polygon",
        label: "mountain",
        points: [
          [120, 420],
          [320, 175],
          [520, 420],
        ],
        fill: c("#6D4AFF"),
        stroke: "#1F2937",
        stroke_width: 4,
        z: 3,
      };
    case "river":
      return {
        kind: "polygon",
        label: "river",
        points: [
          [360, 410],
          [420, 410],
          [475, 500],
          [555, 600],
          [265, 600],
          [340, 500],
        ],
        fill: c("#4CC9F0"),
        stroke: "#1F2937",
        stroke_width: 4,
        z: 6,
      };
    case "tree":
      return {
        kind: "polygon",
        label: "tree",
        points: [
          [130, 490],
          [175, 340],
          [220, 490],
        ],
        fill: c("#14B8A6"),
        stroke: "#1F2937",
        stroke_width: 4,
        z: 7,
      };
    case "cloud":
      return {
        kind: "ellipse",
        label: "cloud",
        x: 240,
        y: 120,
        w: 180,
        h: 72,
        fill: c("#FFFFFF"),
        stroke: "#1F2937",
        stroke_width: 3,
        z: 5,
      };
    case "flower":
      return {
        kind: "ellipse",
        label: "flower",
        x: 160,
        y: 500,
        w: 64,
        h: 64,
        fill: c("#FF8FD8"),
        stroke: "#1F2937",
        stroke_width: 3,
        z: 8,
      };
    case "house":
      return {
        kind: "rect",
        label: "house",
        x: 560,
        y: 410,
        w: 120,
        h: 95,
        fill: c("#FF5C6C"),
        stroke: "#1F2937",
        stroke_width: 4,
        z: 7,
      };
    case "star":
      return {
        kind: "ellipse",
        label: "star",
        x: 420,
        y: 95,
        w: 36,
        h: 36,
        fill: c("#FFC93C"),
        stroke: "#1F2937",
        stroke_width: 2,
        z: 5,
      };
    default:
      return null;
  }
}

function extractColor(text: string): string | null {
  const words = text.toLowerCase().split(/[^a-z#0-9]+/);
  for (const w of words) {
    if (/^#[0-9a-f]{6}$/i.test(w)) return w.toUpperCase();
    if (PALETTE[w]) return PALETTE[w];
  }
  return null;
}

function findShapesByLabel(artwork: ArtworkWithShapes, label: string) {
  const target = label.toLowerCase().replace(/s$/, "");
  return artwork.shapes.filter((s) =>
    s.label.toLowerCase().replace(/s$/, "").includes(target)
  );
}

export function parseFallbackCommand(
  input: string,
  artwork: ArtworkWithShapes
): CommandPlan | null {
  const text = input.trim().toLowerCase();
  if (!text) return null;

  // Sunset scene preset
  if (text.includes("sunset") && (text.includes("mountain") || text.includes("create") || text.includes("draw"))) {
    const ops: CommandOp[] = [
      { op: "background", color: "#FFF1B8" },
      { op: "add", shape: presetFor("sky", "#FF9F68")! },
      { op: "add", shape: presetFor("sun", "#FFC93C")! },
      { op: "add", shape: presetFor("ground", "#14B8A6")! },
      {
        op: "add",
        shape: {
          kind: "polygon",
          label: "mountain",
          points: [
            [40, 420],
            [240, 170],
            [440, 420],
          ],
          fill: "#6D4AFF",
          stroke: "#1F2937",
          stroke_width: 4,
          z: 3,
        },
      },
      {
        op: "add",
        shape: {
          kind: "polygon",
          label: "mountain",
          points: [
            [300, 430],
            [510, 210],
            [720, 430],
          ],
          fill: "#7C5CFF",
          stroke: "#1F2937",
          stroke_width: 4,
          z: 4,
        },
      },
    ];
    return {
      ops,
      say: "Created a warm sunset with two purple mountains.",
    };
  }

  // Clear canvas
  if (text === "clear" || text.includes("clear canvas") || text.includes("remove everything")) {
    if (artwork.shapes.length === 0) return null;
    return {
      ops: artwork.shapes.slice(0, 20).map((s) => ({ op: "remove" as const, id: s.id })),
      say: "Cleared the canvas.",
    };
  }

  // Make / change color: "make the sky purple", "change sun to orange"
  const colorMatch = text.match(/(?:make|change|turn|color|paint)\s+(?:the\s+)?([a-z]+)\s+(?:to\s+)?(#?[a-z0-9]+)$/);
  if (colorMatch) {
    const label = colorMatch[1];
    const color = resolveColor(colorMatch[2]) ?? extractColor(text);
    if (color) {
      if (label === "background") {
        return { ops: [{ op: "background", color }], say: `Changed background to ${colorMatch[2]}.` };
      }
      const matches = findShapesByLabel(artwork, label);
      if (matches.length > 0) {
        return {
          ops: matches.map((s) => ({ op: "update" as const, id: s.id, changes: { fill: color } })),
          say: `Made the ${label} ${colorMatch[2]}.`,
        };
      }
      if (label === "sky") {
        return {
          ops: [{ op: "add", shape: presetFor("sky", color)! }],
          say: `Added a ${colorMatch[2]} sky.`,
        };
      }
    }
  }

  // Move: "move the sun left/right/up/down"
  const moveMatch = text.match(/move\s+(?:the\s+)?([a-z]+)\s+(left|right|up|down)/);
  if (moveMatch) {
    const [, label, dir] = moveMatch;
    const matches = findShapesByLabel(artwork, label);
    if (matches.length > 0) {
      const step = 80;
      const dx = dir === "left" ? -step : dir === "right" ? step : 0;
      const dy = dir === "up" ? -step : dir === "down" ? step : 0;
      return {
        ops: matches.map((s) => ({ op: "move" as const, id: s.id, dx, dy })),
        say: `Moved the ${label} ${dir}.`,
      };
    }
  }

  // Remove: "remove/delete the river"
  const removeMatch = text.match(/(?:remove|delete|erase)\s+(?:the\s+|a\s+|an\s+)?([a-z]+)/);
  if (removeMatch) {
    const label = removeMatch[1];
    const matches = findShapesByLabel(artwork, label);
    if (matches.length > 0) {
      return {
        ops: [{ op: "remove", id: matches[matches.length - 1].id }],
        say: `Removed the ${label}.`,
      };
    }
  }

  // Draw / add shape: "draw a sun", "add a blue river in front"
  const knownLabels = [
    "mountain",
    "mountains",
    "river",
    "sun",
    "moon",
    "tree",
    "cloud",
    "flower",
    "sky",
    "ground",
    "grass",
    "house",
    "star",
  ];
  const color = extractColor(text);
  for (const label of knownLabels) {
    if (text.includes(label)) {
      const shape = presetFor(label, color);
      if (shape) {
        return {
          ops: [{ op: "add", shape }],
          say: `Added a ${color ? "" : ""}${shape.label} to your canvas.`,
        };
      }
    }
  }

  return null;
}
