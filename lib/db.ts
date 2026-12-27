import Database from "better-sqlite3";
import crypto from "crypto";
import fs from "fs";
import path from "path";
import type { Artwork, ArtworkWithShapes, Point, Shape, ShapeKind } from "./types";

const IS_SERVERLESS = Boolean(
  process.env.VERCEL ||
  process.env.AWS_LAMBDA_FUNCTION_NAME ||
  process.env.NETLIFY
);
const DATA_DIR = IS_SERVERLESS ? "/tmp/artable-data" : path.join(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "artable.db");

let dbInstance: Database.Database | null = null;

export const DEMO_ARTWORK_ID = "demo-sunset";

interface ShapeRow {
  id: string;
  artwork_id: string;
  kind: ShapeKind;
  label: string | null;
  x: number | null;
  y: number | null;
  w: number | null;
  h: number | null;
  points: string | null;
  fill: string | null;
  stroke: string | null;
  stroke_width: number;
  z: number;
}

function rowToShape(row: ShapeRow): Shape {
  let parsedPoints: Point[] | null = null;
  if (row.points) {
    try {
      parsedPoints = JSON.parse(row.points) as Point[];
    } catch {
      parsedPoints = null;
    }
  }
  return {
    id: row.id,
    artwork_id: row.artwork_id,
    kind: row.kind,
    label: row.label ?? "shape",
    x: row.x,
    y: row.y,
    w: row.w,
    h: row.h,
    points: parsedPoints,
    fill: row.fill,
    stroke: row.stroke,
    stroke_width: row.stroke_width ?? 3,
    z: row.z ?? 0,
  };
}

function migrate(db: Database.Database) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS artworks (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL DEFAULT 'Untitled',
      width INTEGER NOT NULL DEFAULT 800,
      height INTEGER NOT NULL DEFAULT 600,
      background TEXT NOT NULL DEFAULT '#FFF9F0',
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS shapes (
      id TEXT PRIMARY KEY,
      artwork_id TEXT NOT NULL REFERENCES artworks(id) ON DELETE CASCADE,
      kind TEXT NOT NULL,
      label TEXT,
      x REAL,
      y REAL,
      w REAL,
      h REAL,
      points TEXT,
      fill TEXT,
      stroke TEXT,
      stroke_width REAL DEFAULT 3,
      z INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      artwork_id TEXT REFERENCES artworks(id) ON DELETE CASCADE,
      role TEXT,
      content TEXT,
      created_at TEXT DEFAULT (datetime('now'))
    );
  `);
}

function seedDemo(db: Database.Database) {
  const existing = db
    .prepare("SELECT id FROM artworks WHERE id = ?")
    .get(DEMO_ARTWORK_ID);
  if (existing) return;

  const tx = db.transaction(() => {
    db.prepare(
      `INSERT INTO artworks (id, title, width, height, background)
       VALUES (?, ?, 800, 600, '#FDE6B8')`
    ).run(DEMO_ARTWORK_ID, "Sunset Mountains");

    const insertShape = db.prepare(
      `INSERT INTO shapes (id, artwork_id, kind, label, x, y, w, h, points, fill, stroke, stroke_width, z)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );

    const add = (
      id: string,
      kind: ShapeKind,
      label: string,
      x: number | null,
      y: number | null,
      w: number | null,
      h: number | null,
      points: Point[] | null,
      fill: string,
      stroke: string,
      sw: number,
      z: number
    ) => {
      insertShape.run(
        id,
        DEMO_ARTWORK_ID,
        kind,
        label,
        x,
        y,
        w,
        h,
        points ? JSON.stringify(points) : null,
        fill,
        stroke,
        sw,
        z
      );
    };

    // Warm sunset sky bands
    add("demo_sky_1", "rect", "sky", 0, 0, 800, 150, null, "#6D5CAE", "none", 0, 0);
    add("demo_sky_2", "rect", "sky", 0, 150, 800, 120, null, "#C86D8E", "none", 0, 1);
    add("demo_sky_3", "rect", "sky", 0, 270, 800, 130, null, "#F9A26C", "none", 0, 2);

    // Glowing sun + outer halo
    add("demo_sun_halo", "ellipse", "sun glow", 590, 210, 210, 210, null, "#FFD88A", "none", 0, 3);
    add("demo_sun", "ellipse", "sun", 590, 210, 128, 128, null, "#FFE57A", "#F4A261", 2, 4);

    // Soft layered clouds
    add("demo_cloud_1a", "ellipse", "cloud", 185, 118, 110, 42, null, "#FBE5D6", "none", 0, 5);
    add("demo_cloud_1b", "ellipse", "cloud", 225, 102, 78, 46, null, "#FFF4EC", "none", 0, 5);
    add("demo_cloud_2a", "ellipse", "cloud", 435, 92, 95, 34, null, "#F7D9D1", "none", 0, 5);
    add("demo_cloud_2b", "ellipse", "cloud", 468, 80, 62, 34, null, "#FFF1EB", "none", 0, 5);

    // Distant hazy mountain range
    add(
      "demo_mtn_far",
      "polygon",
      "distant mountains",
      null, null, null, null,
      [[0, 390], [130, 250], [270, 340], [410, 235], [560, 345], [700, 260], [800, 355], [800, 420], [0, 420]],
      "#8B6BAE", "none", 0, 6
    );

    // Main left mountain + sunlit face + snow cap
    add(
      "demo_mtn_1",
      "polygon",
      "mountain",
      null, null, null, null,
      [[-20, 420], [215, 165], [460, 420]],
      "#4F3B78", "#2E2348", 2, 7
    );
    add(
      "demo_mtn_1_lit",
      "polygon",
      "mountain highlight",
      null, null, null, null,
      [[215, 165], [320, 280], [460, 420], [250, 420]],
      "#7354A6", "none", 0, 8
    );
    add(
      "demo_mtn_1_snow",
      "polygon",
      "snow cap",
      null, null, null, null,
      [[215, 165], [162, 224], [192, 218], [215, 240], [242, 220], [270, 226]],
      "#FFF5EE", "none", 0, 9
    );

    // Main right mountain + sunlit face + snow cap
    add(
      "demo_mtn_2",
      "polygon",
      "mountain",
      null, null, null, null,
      [[300, 430], [520, 200], [770, 430]],
      "#3E2F63", "#261C3D", 2, 10
    );
    add(
      "demo_mtn_2_lit",
      "polygon",
      "mountain highlight",
      null, null, null, null,
      [[520, 200], [645, 315], [770, 430], [545, 430]],
      "#694E96", "none", 0, 11
    );
    add(
      "demo_mtn_2_snow",
      "polygon",
      "snow cap",
      null, null, null, null,
      [[520, 200], [472, 250], [500, 246], [520, 266], [548, 246], [572, 252]],
      "#FFF5EE", "none", 0, 12
    );

    // Rolling valley hills
    add(
      "demo_hill_left",
      "polygon",
      "hill",
      null, null, null, null,
      [[0, 395], [140, 375], [310, 405], [400, 440], [400, 600], [0, 600]],
      "#21A68E", "#167A68", 2, 13
    );
    add(
      "demo_hill_right",
      "polygon",
      "hill",
      null, null, null, null,
      [[360, 440], [540, 385], [700, 378], [800, 400], [800, 600], [360, 600]],
      "#188E7A", "#12695A", 2, 14
    );

    // Foreground meadow
    add("demo_ground", "rect", "meadow", 0, 435, 800, 165, null, "#29B89A", "none", 0, 15);

    // Winding river with soft banks & sparkle
    add(
      "demo_river_bank",
      "polygon",
      "river bank",
      null, null, null, null,
      [[372, 415], [412, 415], [462, 470], [568, 600], [228, 600], [330, 480]],
      "#157B69", "none", 0, 16
    );
    add(
      "demo_river",
      "polygon",
      "river",
      null, null, null, null,
      [[378, 415], [406, 415], [450, 472], [546, 600], [250, 600], [344, 480]],
      "#4CC9F0", "none", 0, 17
    );
    add(
      "demo_river_glow",
      "polygon",
      "sun reflection",
      null, null, null, null,
      [[386, 430], [400, 430], [428, 495], [458, 600], [380, 600], [392, 500]],
      "#A5E9FF", "none", 0, 18
    );

    // Pine trees on left bank
    add("demo_tree_1_trunk", "rect", "tree trunk", 84, 430, 18, 56, null, "#6B4226", "none", 0, 19);
    add("demo_tree_1_b", "polygon", "pine tree", null, null, null, null, [[48, 444], [93, 368], [138, 444]], "#146B5C", "none", 0, 20);
    add("demo_tree_1_t", "polygon", "pine tree", null, null, null, null, [[58, 408], [93, 344], [128, 408]], "#1E8E78", "none", 0, 21);

    add("demo_tree_2_trunk", "rect", "tree trunk", 156, 448, 16, 46, null, "#6B4226", "none", 0, 19);
    add("demo_tree_2_b", "polygon", "pine tree", null, null, null, null, [[124, 460], [164, 392], [204, 460]], "#146B5C", "none", 0, 20);
    add("demo_tree_2_t", "polygon", "pine tree", null, null, null, null, [[132, 428], [164, 372], [196, 428]], "#22A388", "none", 0, 21);

    // Pine tree on right bank
    add("demo_tree_3_trunk", "rect", "tree trunk", 688, 438, 18, 58, null, "#6B4226", "none", 0, 19);
    add("demo_tree_3_b", "polygon", "pine tree", null, null, null, null, [[650, 452], [697, 370], [744, 452]], "#125E51", "none", 0, 20);
    add("demo_tree_3_t", "polygon", "pine tree", null, null, null, null, [[662, 412], [697, 348], [732, 412]], "#1B8570", "none", 0, 21);
  });

  tx();
}

export function getDb(): Database.Database {
  if (!dbInstance) {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      dbInstance = new Database(DB_PATH);
      dbInstance.pragma("journal_mode = WAL");
    } catch (err) {
      console.warn(
        "[DB fallback to in-memory SQLite]",
        err instanceof Error ? err.message : err
      );
      dbInstance = new Database(":memory:");
    }
    dbInstance.pragma("foreign_keys = ON");
    migrate(dbInstance);
    seedDemo(dbInstance);
  }
  return dbInstance;
}

export function makeId(prefix: string): string {
  return `${prefix}_${crypto.randomBytes(4).toString("hex")}`;
}

export function listArtworks(): Artwork[] {
  const db = getDb();
  return db
    .prepare("SELECT * FROM artworks ORDER BY updated_at DESC, created_at DESC")
    .all() as Artwork[];
}

export function getArtworkWithShapes(id: string): ArtworkWithShapes | null {
  const db = getDb();
  const artwork = db
    .prepare("SELECT * FROM artworks WHERE id = ?")
    .get(id) as Artwork | undefined;
  if (!artwork) return null;
  const rows = db
    .prepare("SELECT * FROM shapes WHERE artwork_id = ? ORDER BY z ASC, rowid ASC")
    .all(id) as ShapeRow[];
  return { ...artwork, shapes: rows.map(rowToShape) };
}

export function createArtwork(opts: {
  title?: string;
  width?: number;
  height?: number;
  background?: string;
}): ArtworkWithShapes {
  const db = getDb();
  const id = makeId("art");
  const title = (opts.title ?? "Untitled Artwork").trim().slice(0, 80) || "Untitled Artwork";
  const width = Math.max(200, Math.min(1600, Math.round(opts.width ?? 800)));
  const height = Math.max(200, Math.min(1200, Math.round(opts.height ?? 600)));
  const background = /^#[0-9a-f]{6}$/i.test(opts.background ?? "")
    ? (opts.background as string).toUpperCase()
    : "#FFF9F0";

  db.prepare(
    `INSERT INTO artworks (id, title, width, height, background)
     VALUES (?, ?, ?, ?, ?)`
  ).run(id, title, width, height, background);

  return getArtworkWithShapes(id)!;
}

export function updateArtworkMeta(
  id: string,
  changes: { title?: string; background?: string }
): Artwork | null {
  const db = getDb();
  const existing = db.prepare("SELECT * FROM artworks WHERE id = ?").get(id) as
    | Artwork
    | undefined;
  if (!existing) return null;

  const title =
    changes.title !== undefined
      ? changes.title.trim().slice(0, 80) || existing.title
      : existing.title;
  const background =
    changes.background && /^#[0-9a-f]{6}$/i.test(changes.background)
      ? changes.background.toUpperCase()
      : existing.background;

  db.prepare(
    `UPDATE artworks SET title = ?, background = ?, updated_at = datetime('now') WHERE id = ?`
  ).run(title, background, id);

  return db.prepare("SELECT * FROM artworks WHERE id = ?").get(id) as Artwork;
}

export function deleteArtwork(id: string): boolean {
  const db = getDb();
  const info = db.prepare("DELETE FROM artworks WHERE id = ?").run(id);
  return info.changes > 0;
}

export function logMessage(
  artworkId: string,
  role: "user" | "assistant",
  content: string
) {
  const db = getDb();
  db.prepare(
    "INSERT INTO messages (artwork_id, role, content) VALUES (?, ?, ?)"
  ).run(artworkId, role, content.slice(0, 1000));
}
