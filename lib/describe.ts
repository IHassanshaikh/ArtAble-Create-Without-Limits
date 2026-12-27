import { describeColor, type ArtworkWithShapes, type Shape } from "./types";

function getShapeBounds(s: Shape): { cx: number; cy: number; area: number } {
  if (s.kind === "rect") {
    const w = s.w ?? 0;
    const h = s.h ?? 0;
    return { cx: (s.x ?? 0) + w / 2, cy: (s.y ?? 0) + h / 2, area: w * h };
  }
  if (s.kind === "ellipse") {
    const w = s.w ?? 0;
    const h = s.h ?? 0;
    return { cx: s.x ?? 0, cy: s.y ?? 0, area: Math.PI * (w / 2) * (h / 2) };
  }
  if (s.points && s.points.length > 0) {
    let minX = Infinity,
      maxX = -Infinity,
      minY = Infinity,
      maxY = -Infinity;
    for (const [px, py] of s.points) {
      if (px < minX) minX = px;
      if (px > maxX) maxX = px;
      if (py < minY) minY = py;
      if (py > maxY) maxY = py;
    }
    return {
      cx: (minX + maxX) / 2,
      cy: (minY + maxY) / 2,
      area: Math.max(1, (maxX - minX) * (maxY - minY) * 0.6),
    };
  }
  return { cx: 400, cy: 300, area: 1000 };
}

function positionPhrase(cx: number, cy: number, width: number, height: number): string {
  const rx = cx / width;
  const ry = cy / height;
  const v = ry < 0.35 ? "upper" : ry > 0.68 ? "lower" : "middle";
  const h = rx < 0.35 ? "left" : rx > 0.65 ? "right" : "center";
  if (v === "middle" && h === "center") return "in the center";
  return `in the ${v} ${h}`;
}

function sizeWord(area: number, canvasArea: number): string {
  const ratio = area / canvasArea;
  if (ratio > 0.14) return "large";
  if (ratio < 0.025) return "small";
  return "medium";
}

export function describeArtworkLocally(artwork: ArtworkWithShapes): string {
  if (artwork.shapes.length === 0) {
    const bgColor = describeColor(artwork.background);
    return `Your canvas "${artwork.title}" is currently empty with a ${bgColor} background. Say or type a command like "Create a sunset over the mountains" to begin.`;
  }

  const canvasArea = Math.max(1, artwork.width * artwork.height);
  const sorted = [...artwork.shapes].sort((a, b) => a.z - b.z);
  const sentences: string[] = [];

  for (const s of sorted) {
    const { cx, cy, area } = getShapeBounds(s);
    const color = describeColor(s.fill);
    const label = s.label || s.kind;
    if (label === "sky" || label === "ground" || label === "grass") {
      sentences.push(`A ${color} ${label} spans across the ${cy < artwork.height / 2 ? "top" : "bottom"} of the scene.`);
    } else {
      const pos = positionPhrase(cx, cy, artwork.width, artwork.height);
      const size = sizeWord(area, canvasArea);
      sentences.push(`A ${size} ${color} ${label} sits ${pos}.`);
    }
  }

  return sentences.join(" ");
}
