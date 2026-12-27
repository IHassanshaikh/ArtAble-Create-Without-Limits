"use client";

import type { ArtworkWithShapes, Shape } from "@/lib/types";

interface CanvasProps {
  artwork: ArtworkWithShapes;
  showLabels?: boolean;
}

function getLabelAnchor(s: Shape): { x: number; y: number } {
  if (s.kind === "rect") {
    return { x: (s.x ?? 0) + (s.w ?? 0) / 2, y: (s.y ?? 0) + 28 };
  }
  if (s.kind === "ellipse") {
    return { x: s.x ?? 0, y: s.y ?? 0 };
  }
  if (s.points && s.points.length > 0) {
    const avgX = s.points.reduce((sum, p) => sum + p[0], 0) / s.points.length;
    const avgY = s.points.reduce((sum, p) => sum + p[1], 0) / s.points.length;
    return { x: avgX, y: avgY };
  }
  return { x: 400, y: 300 };
}

export function Canvas({ artwork, showLabels = false }: CanvasProps) {
  const sorted = [...artwork.shapes].sort((a, b) => a.z - b.z);
  const shapeSummary =
    sorted.length === 0
      ? "Empty canvas"
      : `${sorted.length} shapes: ${sorted.map((s) => s.label).join(", ")}`;

  return (
    <div className="bg-white rounded-3xl shadow-lg border-4 border-[#1F2937]/10 p-3 sm:p-4 w-full">
      <svg
        id="artable-svg-canvas"
        role="img"
        aria-label={`Artwork canvas titled ${artwork.title}. ${shapeSummary}.`}
        viewBox={`0 0 ${artwork.width} ${artwork.height}`}
        className="w-full h-auto rounded-2xl block border-2 border-[#1F2937]/15"
        style={{ backgroundColor: artwork.background }}
      >
        <title>{artwork.title}</title>
        <desc>{shapeSummary}</desc>

        {sorted.map((s) => {
          const fill = s.fill ?? "#6D4AFF";
          const sw = s.stroke_width ?? 2;
          const stroke = sw <= 0 || s.stroke === "none" ? "none" : (s.stroke ?? "#1F2937");

          if (s.kind === "rect") {
            return (
              <rect
                key={s.id}
                x={s.x ?? 0}
                y={s.y ?? 0}
                width={s.w ?? 0}
                height={s.h ?? 0}
                fill={fill}
                stroke={stroke}
                strokeWidth={sw}
              >
                <title>{s.label}</title>
              </rect>
            );
          }

          if (s.kind === "ellipse") {
            return (
              <ellipse
                key={s.id}
                cx={s.x ?? 0}
                cy={s.y ?? 0}
                rx={(s.w ?? 0) / 2}
                ry={(s.h ?? 0) / 2}
                fill={fill}
                stroke={stroke}
                strokeWidth={sw}
              >
                <title>{s.label}</title>
              </ellipse>
            );
          }

          if (s.kind === "polygon" && s.points && s.points.length >= 3) {
            const pts = s.points.map(([px, py]) => `${px},${py}`).join(" ");
            return (
              <polygon
                key={s.id}
                points={pts}
                fill={fill}
                stroke={stroke}
                strokeWidth={sw}
                strokeLinejoin="round"
              >
                <title>{s.label}</title>
              </polygon>
            );
          }

          if (s.kind === "line" && s.points && s.points.length >= 2) {
            const [p1, p2] = [s.points[0], s.points[s.points.length - 1]];
            return (
              <line
                key={s.id}
                x1={p1[0]}
                y1={p1[1]}
                x2={p2[0]}
                y2={p2[1]}
                stroke={s.fill ?? stroke}
                strokeWidth={Math.max(4, sw)}
                strokeLinecap="round"
              >
                <title>{s.label}</title>
              </line>
            );
          }

          return null;
        })}

        {showLabels &&
          sorted.map((s) => {
            const pos = getLabelAnchor(s);
            return (
              <g key={`${s.id}-label`} pointerEvents="none">
                <rect
                  x={pos.x - 42}
                  y={pos.y - 14}
                  width={84}
                  height={26}
                  rx={13}
                  fill="#FFFFFF"
                  fillOpacity={0.92}
                  stroke="#1F2937"
                  strokeWidth={2}
                />
                <text
                  x={pos.x}
                  y={pos.y + 4}
                  textAnchor="middle"
                  fontSize="14"
                  fontWeight="700"
                  fill="#1F2937"
                >
                  {s.label}
                </text>
              </g>
            );
          })}

        {sorted.length === 0 && (
          <text
            x={artwork.width / 2}
            y={artwork.height / 2}
            textAnchor="middle"
            fontSize="26"
            fontWeight="700"
            fill="#4B5563"
          >
            Press Space or type to draw your first shape
          </text>
        )}
      </svg>
    </div>
  );
}
