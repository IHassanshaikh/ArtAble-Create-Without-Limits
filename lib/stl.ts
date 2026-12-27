import type { ArtworkWithShapes, Point, Shape } from "./types";

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

function normal(a: Vec3, b: Vec3, c: Vec3): Vec3 {
  const ux = b.x - a.x,
    uy = b.y - a.y,
    uz = b.z - a.z;
  const vx = c.x - a.x,
    vy = c.y - a.y,
    vz = c.z - a.z;
  const nx = uy * vz - uz * vy;
  const ny = uz * vx - ux * vz;
  const nz = ux * vy - uy * vx;
  const len = Math.hypot(nx, ny, nz) || 1;
  return { x: nx / len, y: ny / len, z: nz / len };
}

function facet(a: Vec3, b: Vec3, c: Vec3): string {
  const n = normal(a, b, c);
  return `  facet normal ${n.x.toFixed(4)} ${n.y.toFixed(4)} ${n.z.toFixed(4)}
    outer loop
      vertex ${a.x.toFixed(3)} ${a.y.toFixed(3)} ${a.z.toFixed(3)}
      vertex ${b.x.toFixed(3)} ${b.y.toFixed(3)} ${b.z.toFixed(3)}
      vertex ${c.x.toFixed(3)} ${c.y.toFixed(3)} ${c.z.toFixed(3)}
    endloop
  endfacet\n`;
}

function signedArea(poly: Point[]): number {
  let area = 0;
  for (let i = 0; i < poly.length; i++) {
    const [x1, y1] = poly[i];
    const [x2, y2] = poly[(i + 1) % poly.length];
    area += x1 * y2 - x2 * y1;
  }
  return area / 2;
}

function ensureCCW(poly: Point[]): Point[] {
  return signedArea(poly) < 0 ? [...poly].reverse() : poly;
}

function pointInTri(p: Point, a: Point, b: Point, c: Point): boolean {
  const cross = (o: Point, p1: Point, p2: Point) =>
    (p1[0] - o[0]) * (p2[1] - o[1]) - (p1[1] - o[1]) * (p2[0] - o[0]);
  return cross(a, b, p) >= 0 && cross(b, c, p) >= 0 && cross(c, a, p) >= 0;
}

// Simple ear-clipping triangulator for 2D simple polygons (CCW)
function triangulate(poly: Point[]): Array<[Point, Point, Point]> {
  if (poly.length < 3) return [];
  if (poly.length === 3) return [[poly[0], poly[1], poly[2]]];
  const verts = [...poly];
  const tris: Array<[Point, Point, Point]> = [];
  let guard = 0;
  while (verts.length > 3 && guard < 500) {
    guard++;
    let clipped = false;
    for (let i = 0; i < verts.length; i++) {
      const a = verts[(i - 1 + verts.length) % verts.length];
      const b = verts[i];
      const c = verts[(i + 1) % verts.length];
      const cross = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
      if (cross <= 0) continue;
      let contains = false;
      for (let j = 0; j < verts.length; j++) {
        if (j === i || j === (i - 1 + verts.length) % verts.length || j === (i + 1) % verts.length) continue;
        if (pointInTri(verts[j], a, b, c)) {
          contains = true;
          break;
        }
      }
      if (!contains) {
        tris.push([a, b, c]);
        verts.splice(i, 1);
        clipped = true;
        break;
      }
    }
    if (!clipped) break;
  }
  if (verts.length === 3) tris.push([verts[0], verts[1], verts[2]]);
  return tris;
}

function shapeToPolygon(s: Shape): Point[] | null {
  if (s.kind === "rect") {
    const x = s.x ?? 0,
      y = s.y ?? 0,
      w = s.w ?? 0,
      h = s.h ?? 0;
    if (w <= 0 || h <= 0) return null;
    return [
      [x, y],
      [x + w, y],
      [x + w, y + h],
      [x, y + h],
    ];
  }
  if (s.kind === "ellipse") {
    const cx = s.x ?? 0,
      cy = s.y ?? 0,
      rx = (s.w ?? 0) / 2,
      ry = (s.h ?? 0) / 2;
    if (rx <= 0 || ry <= 0) return null;
    const pts: Point[] = [];
    const segs = 24;
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      pts.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]);
    }
    return pts;
  }
  if (s.kind === "polygon" && s.points && s.points.length >= 3) {
    return s.points;
  }
  if (s.kind === "line" && s.points && s.points.length >= 2) {
    const [a, b] = [s.points[0], s.points[s.points.length - 1]];
    const dx = b[0] - a[0],
      dy = b[1] - a[1];
    const len = Math.hypot(dx, dy) || 1;
    const t = Math.max(4, s.stroke_width || 4);
    const nx = (-dy / len) * t,
      ny = (dx / len) * t;
    return [
      [a[0] + nx, a[1] + ny],
      [b[0] + nx, b[1] + ny],
      [b[0] - nx, b[1] - ny],
      [a[0] - nx, a[1] - ny],
    ];
  }
  return null;
}

function extrudePrism(polyMM: Point[], z0: number, z1: number): string {
  const ccw = ensureCCW(polyMM);
  const tris = triangulate(ccw);
  let out = "";

  // Top & bottom caps
  for (const [a, b, c] of tris) {
    out += facet({ x: a[0], y: a[1], z: z1 }, { x: b[0], y: b[1], z: z1 }, { x: c[0], y: c[1], z: z1 });
    out += facet({ x: c[0], y: c[1], z: z0 }, { x: b[0], y: b[1], z: z0 }, { x: a[0], y: a[1], z: z0 });
  }

  // Side walls
  for (let i = 0; i < ccw.length; i++) {
    const a = ccw[i];
    const b = ccw[(i + 1) % ccw.length];
    const p0: Vec3 = { x: a[0], y: a[1], z: z0 };
    const p1: Vec3 = { x: b[0], y: b[1], z: z0 };
    const p2: Vec3 = { x: b[0], y: b[1], z: z1 };
    const p3: Vec3 = { x: a[0], y: a[1], z: z1 };
    out += facet(p0, p1, p2);
    out += facet(p0, p2, p3);
  }
  return out;
}

export function generateAsciiStl(artwork: ArtworkWithShapes): string {
  const targetWidthMM = 150;
  const scale = targetWidthMM / Math.max(1, artwork.width);
  const heightMM = artwork.height * scale;
  const baseThickness = 2.0;

  let body = "";

  // Solid base plate (0 to 2mm)
  body += extrudePrism(
    [
      [0, 0],
      [targetWidthMM, 0],
      [targetWidthMM, heightMM],
      [0, heightMM],
    ],
    0,
    baseThickness
  );

  // Extrude each shape as a tactile raised relief (flip Y so STL matches visual canvas)
  const sorted = [...artwork.shapes].sort((a, b) => a.z - b.z);
  sorted.forEach((shape, idx) => {
    const poly = shapeToPolygon(shape);
    if (!poly) return;
    const polyMM: Point[] = poly.map(([x, y]) => [x * scale, (artwork.height - y) * scale]);
    const label = shape.label.toLowerCase();
    const isBackdrop = label === "sky" || label === "ground" || label === "grass";
    const reliefHeight = isBackdrop
      ? 1.2
      : Math.min(9.0, 2.6 + idx * 0.9 + Math.max(0, shape.z) * 0.3);
    body += extrudePrism(polyMM, baseThickness, baseThickness + reliefHeight);
  });

  const safeName = artwork.title.replace(/[^a-z0-9_-]/gi, "_").slice(0, 32) || "artable";
  return `solid ${safeName}\n${body}endsolid ${safeName}\n`;
}
