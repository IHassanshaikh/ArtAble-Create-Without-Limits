# 03 · Data, API, and AI Commands

## SQLite schema (`lib/db.ts` creates these on first run)
```sql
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
  kind TEXT NOT NULL,            -- rect | ellipse | polygon | line
  label TEXT,                    -- "mountain", "sun", "river"
  x REAL, y REAL,                -- top-left or center (see kind)
  w REAL, h REAL,
  points TEXT,                   -- JSON array for polygon/line
  fill TEXT, stroke TEXT,
  stroke_width REAL DEFAULT 2,
  z INTEGER DEFAULT 0
);

CREATE TABLE IF NOT EXISTS messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  artwork_id TEXT REFERENCES artworks(id) ON DELETE CASCADE,
  role TEXT,                     -- user | assistant
  content TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);
```

## API routes
| Method | Route | Purpose |
|---|---|---|
| POST | `/api/artworks` | Create artwork |
| GET | `/api/artworks` | List artworks |
| GET | `/api/artworks/[id]` | Load artwork with shapes |
| POST | `/api/command` | `{artworkId, text}` → apply AI ops |
| POST | `/api/describe` | `{artworkId}` → description text |
| GET | `/api/export/stl?artworkId=` | Download STL file |

## Allowed shape kinds
`rect`, `ellipse`, `polygon`, `line`. Nothing else.
Sun = `ellipse`. Mountain = `polygon`. River = `polygon` (wavy). Sky = `rect` (background band).

## AI output contract (Zod-validated)
```json
{
  "ops": [
    { "op": "add", "shape": { "kind": "polygon", "label": "mountain",
      "points": [[100,500],[300,200],[500,500]], "fill": "#8E7CFF" } },
    { "op": "update", "id": "shape_12", "changes": { "fill": "#B388FF" } },
    { "op": "move", "id": "shape_3", "dx": -120, "dy": 0 },
    { "op": "remove", "id": "shape_7" },
    { "op": "background", "color": "#E0F7FA" }
  ],
  "say": "Added a purple mountain."
}
```

## Validation rules (reject the whole batch if any fail)
- Max 20 ops per request.
- Coordinates inside canvas bounds (0 to width/height).
- Colors must be `#RRGGBB` or a name from the palette.
- Shape ids must exist for `update`, `move`, `remove`.
- `say` is max 140 characters, plain text.

## Gemini prompt (summary)
System: "You are a drawing command planner. Reply with JSON only, matching the schema. Use only the listed shape kinds and palette. Never output code."
Input: current shapes (JSON), canvas size, user's sentence.

## Fallback command parser
If Gemini is unavailable, match simple patterns locally: `draw a <label>`, `make the <label> <color>`, `move the <label> left|right|up|down`, `remove the <label>`. Enough for the demo's five scripted commands.

## Local description (no AI needed)
Sorted by z, each shape gives: label, color name, position (upper/middle/lower + left/center/right), size (small/large). Example: "A large yellow sun in the upper right. Two purple mountains in the middle left. A blue river through the center."
