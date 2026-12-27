# ArtAble: Full Plan

**Create Without Limits.**
An accessibility-first creative studio. Blind and low-vision artists and people with limited motor ability can create art by voice, hear it described, and feel it as a 3D-printable relief.

---

## 1. Summary

| Item | Decision |
|---|---|
| Product | Voice-first art studio with spoken description and STL tactile export |
| Primary user | Visually impaired artist (demo lead) |
| Secondary user | People with limited motor ability |
| Stack | **Next.js** (App Router, TypeScript), one project, no separate backend |
| Database | **SQLite** local file `data/artable.db` (better-sqlite3) |
| AI | **Gemini free tier** (`gemini-2.5-flash`), server-side only |
| Voice in / out | Web Speech API / SpeechSynthesis (browser) |
| Canvas | SVG rendered by React |
| Styling | Tailwind CSS, light and colorful theme |
| Validation | Zod |
| Timeline | Dec 27 (plan) to Jan 2 (submit) |
| Cost | $0 to run |

---

## 2. Problem and Gap

- Creative software assumes you can see the canvas and point precisely.
- Voice assistants can't give the precision needed for composition.
- Accessibility tools help people *navigate* software, not *become creators*.
- Almost no tool lets a blind artist **hear** or **feel** their own work.

**ArtAble's position:** make the creative process accessible. Integrate three things in one workflow: **Create** (language to art), **Perceive** (art to sound), **Experience** (art to touch).

Do not claim to be the first accessible art platform.

---

## 3. Features

### 3.1 MVP (must ship)

| ID | Feature | Acceptance check |
|---|---|---|
| F1 | Create artwork (title, size, background) | New artwork appears in the list and opens |
| F2 | Canvas shows shapes: rect, ellipse, polygon, line | Shapes render from the database |
| F3 | VoiceCanvas: speak a command, shape is added or edited | "Draw a sun" adds an ellipse in ≤ 3 s |
| F4 | Typed command box (same path as voice) | Typed command gives the same result |
| F5 | Commands: add, update color, move, remove, background | Each of the 5 works, validated |
| F6 | AudioVision: local spatial description | Describes each shape's label, color, position, size |
| F7 | AudioVision: AI description via Gemini | Richer text; falls back to F6 if AI fails |
| F8 | Narration via SpeechSynthesis, with on/off and speed | Speed 0.7x to 1.5x works |
| F9 | TouchArt: export ASCII STL | File opens in a slicer or 3D viewer |
| F10 | Keyboard shortcuts and focus management | Full flow works with no mouse |
| F11 | Demo seed artwork | One click loads a demo piece |

### 3.2 Access layer (MVP, lightweight)

- Keyboard: Space = voice, D = describe, E = export, T = type box, Esc = stop.
- Large targets (≥ 48 px), visible focus ring.
- Speech on/off, speech speed.
- Every change announced via `aria-live`.
- Reduced-motion support.

### 3.3 Later (not in hackathon)

Gallery, login, social features, multiple users, cloud sync, full creative companion, hardware printer integration, Fabric.js editing, image upload analysis.

### 3.4 Cut rules

If time runs short, cut in this order: F11 seed → F7 AI description (keep F6) → F4 typed box polish → Access extras. Never cut F3, F6, F9.

---

## 4. User Journeys

**J1: Blind artist creates a sunset (demo lead)**
1. Opens ArtAble, presses Space.
2. Says "Create a sunset over the mountains."
3. Scene appears; narrator confirms aloud.
4. Says "Add a river in front" and "Make the sky purple."
5. Presses D: hears full description.
6. Presses E: downloads STL.

**J2: Motor-impaired artist works voice-only**
1. Turns on voice mode from first screen.
2. Builds a composition by voice; uses arrow keys to select if needed.
3. Saves (auto-save on every change).

**J3: Keyboard-only user**
1. Tab to type box, enter command, Enter.
2. Tab to Describe, Export.

---

## 5. Screens

| Screen | Route | Contents |
|---|---|---|
| Home | `/` | Big "New artwork" button, "Open demo piece", list of saved artworks |
| Studio | `/studio/[id]` | Canvas, mic button, type box, narrator bar, Describe, Export STL, title |

Two screens only. Keep it that way for the hackathon.

### Studio layout
```
┌─────────────────────────────────────────────────────┐
│ ArtAble · [Title]                    Speech ▢ Speed │
├───────────────┬─────────────────────────────────────┤
│  (  MIC  )    │                                     │
│  listening…   │             CANVAS                  │
│               │      (large, high-contrast)         │
│  [type box  ] │                                     │
│  [Describe  ] │                                     │
│  [Export STL] │                                     │
├───────────────┴─────────────────────────────────────┤
│ Last spoken: "Added a purple mountain."             │
└─────────────────────────────────────────────────────┘
```

---

## 6. Theme (light and colorful)

| Token | Hex | Use |
|---|---|---|
| bg | `#FFF9F0` | Page |
| surface | `#FFFFFF` | Cards |
| ink | `#1F2937` | Text (14:1 on bg) |
| violet | `#6D4AFF` | Primary buttons |
| coral | `#FF5C6C` | Listening, danger |
| sun | `#FFC93C` | Highlights |
| mint | `#14B8A6` | Success, export |
| sky | `#4CC9F0` | Info, narrator |
| pink | `#FF8FD8` | Decorative |

Artwork shape colors: sun `#FFC93C`, mountain `#6D4AFF`, river `#4CC9F0`, flower `#FF8FD8`, tree `#14B8A6`, heart `#FF5C6C`, sky `#FFF1B8`.

Font: Atkinson Hyperlegible. Body 18 px, buttons 20 px, headings 28 to 40 px, line height 1.6.

Accessibility: contrast ≥ 4.5:1 text, ≥ 3:1 icons. Color is never the only signal. Shapes always carry labels.

---

## 7. Architecture

### 7.1 Folder structure
```
artable/
├─ app/
│  ├─ layout.tsx
│  ├─ page.tsx                      # Home
│  ├─ studio/[id]/page.tsx          # Studio
│  └─ api/
│     ├─ artworks/route.ts          # GET list, POST create
│     ├─ artworks/[id]/route.ts     # GET artwork with shapes
│     ├─ command/route.ts           # POST voice/typed text → ops
│     ├─ describe/route.ts          # POST → description
│     └─ export/stl/route.ts        # GET → STL file
├─ components/
│  ├─ Canvas.tsx
│  ├─ MicButton.tsx
│  ├─ CommandBox.tsx
│  ├─ Narrator.tsx
│  └─ AccessBar.tsx
├─ lib/
│  ├─ db.ts                         # SQLite connection, migrations, seed
│  ├─ gemini.ts                     # Gemini client (server only)
│  ├─ commands.ts                   # Zod schema, apply ops
│  ├─ fallbackParser.ts             # Local regex-style command parser
│  ├─ describe.ts                   # Local spatial description
│  ├─ stl.ts                        # Shapes → ASCII STL
│  └─ speech.ts                     # Web Speech + SpeechSynthesis wrappers
├─ data/artable.db                  # auto-created, gitignored
├─ .env.local                       # GEMINI_API_KEY, gitignored
└─ package.json
```

### 7.2 Runtime rules
- Route handlers that use SQLite set `export const runtime = 'nodejs';`.
- Gemini is only imported in server files.
- The database module is a singleton; migrations run on first import.

### 7.3 Data flow
```
Voice → Web Speech → text
      → POST /api/command {artworkId, text}
      → Gemini (JSON ops)  ──fails──► fallbackParser
      → Zod validate
      → apply to SQLite
      → return {shapes, say}
      → Canvas re-renders, SpeechSynthesis says `say`
```

---

## 8. Data

### 8.1 SQLite schema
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
  label TEXT,                    -- sun, mountain, river, sky…
  x REAL, y REAL, w REAL, h REAL,
  points TEXT,                   -- JSON [[x,y],…] for polygon/line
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

### 8.2 API

| Method | Route | Body / Query | Returns |
|---|---|---|---|
| GET | `/api/artworks` | — | list |
| POST | `/api/artworks` | `{title?, width?, height?}` | new artwork |
| GET | `/api/artworks/[id]` | — | artwork + shapes |
| POST | `/api/command` | `{artworkId, text}` | `{shapes, say, source}` |
| POST | `/api/describe` | `{artworkId, mode: "local"\|"ai"}` | `{text, source}` |
| GET | `/api/export/stl` | `?artworkId=` | `.stl` file |

`source` tells the UI whether the result came from `ai` or `local`, so the demo can show it.

### 8.3 AI command contract
Gemini must return only this JSON:
```json
{
  "ops": [
    { "op": "add", "shape": { "kind": "polygon", "label": "mountain",
      "points": [[100,500],[300,200],[500,500]], "fill": "#6D4AFF" } },
    { "op": "update", "id": "shape_12", "changes": { "fill": "#B388FF" } },
    { "op": "move", "id": "shape_3", "dx": -120, "dy": 0 },
    { "op": "remove", "id": "shape_7" },
    { "op": "background", "color": "#E0F7FA" }
  ],
  "say": "Added a purple mountain."
}
```

**Validation (reject whole batch on any failure):**
- ≤ 20 ops per request.
- All coordinates inside canvas bounds.
- Colors are `#RRGGBB` or a palette name.
- `kind` ∈ {rect, ellipse, polygon, line}.
- `update`, `move`, `remove` ids must exist.
- `say` ≤ 140 characters, no markup.

**Gemini system prompt (summary):** "You plan drawing commands. Reply with JSON only, matching the schema. Use only the listed kinds and palette. Never output code, markup, or text outside the JSON."

**Input to Gemini:** current shapes (compact JSON), canvas size, palette, user's sentence.

### 8.4 Fallback parser (no AI)
| Pattern | Op |
|---|---|
| `draw/add a <label>` | add shape from a preset for that label |
| `make the <label> <color>` | update fill |
| `move the <label> left/right/up/down` | move |
| `remove the <label>` | remove |
| `make the sky <color>` | update sky fill |

Presets exist for: sun, mountain, river, tree, flower, sky, cloud.

### 8.5 Local description
Sort shapes by z. For each: label, color name, position (upper/middle/lower × left/center/right), size (small/large by area). Example:
> "A large yellow sun in the upper right. Two purple mountains in the middle left. A blue river through the center."

---

## 9. Feature Details

### 9.1 VoiceCanvas
- Mic button toggles Web Speech recognition (`lang` default `en-US`).
- Interim text shown in the command box; final text is sent.
- Stops automatically after a pause; Space also stops.
- Error states: no permission, no speech heard, network. Each shows text and is spoken.

### 9.2 AudioVision
- Describe button (D). Mode: Local (instant) or AI (Gemini). Default AI, auto-switch to Local on failure.
- Output shown in the narrator bar and spoken.
- Replay button repeats the last description.

### 9.3 TouchArt (STL export)
- Each shape becomes a raised prism: base outline extruded to a height from its z value (sky lowest, sun and mountains higher).
- Circles and ellipses are sampled to 24-point polygons.
- Rect becomes a 4-point polygon.
- Output: ASCII STL, units in mm, scaled to fit 150 mm wide.
- Known limit: overlaps are not merged; complex curves look coarse. Acceptable for demo.

### 9.4 Speech settings
- Toggle: speech on/off (stored in localStorage on the client only; no server data).
- Rate slider 0.7 to 1.5.

---

## 10. Non-functional Requirements

| Area | Target |
|---|---|
| Command latency | ≤ 3 s with Gemini, ≤ 0.3 s fallback |
| Accessibility | Keyboard-complete, contrast ≥ 4.5:1, focus visible, `aria-live` on changes |
| Privacy | Voice processed by the browser; only text goes to Gemini; no images stored |
| Reliability | Every AI feature has a local path |
| Browser | Chrome (voice). Other browsers: typed box only |
| Data | Local file only; reset by deleting `data/artable.db` |

---

## 11. Risks

| Risk | Likelihood | Mitigation |
|---|---|---|
| Gemini quota or outage | Medium | Fallback parser and local description; show `source` |
| Web Speech fails on venue audio | Medium | Typed box with the same path; pre-recorded video |
| better-sqlite3 install fails on demo machine | Low | Install and test on the demo laptop on Dec 31 |
| STL export slow or invalid | Low | Test with a slicer early (Dec 31); limit shape count |
| Scope creep | High | Cut rules in §3.4; no new features after Jan 1 |
| Model name changes | Medium | Check AI Studio on Dec 28; keep model name in one env var |

---

## 12. Roadmap and Tasks

| Day | Goal | Tasks | Done when |
|---|---|---|---|
| **Dec 27** | Plan | Finish this document | Plan approved |
| **Dec 28** | Foundation | Scaffold Next.js + Tailwind; install better-sqlite3, zod, @google/genai; `db.ts` with schema and seed; Home page lists and creates artworks; Studio renders shapes from DB | Create artwork, open it, see seeded shapes |
| **Dec 29** | Create by voice | `/api/command` with Gemini + Zod validation + apply ops; fallback parser; Mic button with Web Speech; Command box; live canvas update | "Draw a sun" by voice adds a shape; typed command works |
| **Dec 30** | Perceive | Local description; `/api/describe` with Gemini and fallback; Narrator bar; SpeechSynthesis with on/off and speed | Press D and hear an accurate description |
| **Dec 31** | Experience | `stl.ts`; `/api/export/stl`; Export button; test file in a slicer on the demo laptop | STL opens and shows raised shapes |
| **Jan 1** | Polish and access | Keyboard map; focus rings; contrast check; reduced motion; error toasts; demo seed; full run with no mouse; fix bugs | Demo runs start to finish, no mouse |
| **Jan 2** | Submit | Record demo video; Devpost write-up; slides; screenshots; submit | Submitted before deadline |

### Daily checklist
- [ ] Start: run app, fix anything broken yesterday.
- [ ] Build only the day's goal. Park new ideas in a "later" list.
- [ ] End: commit, note blockers, check the next day's goal is realistic.

### Task list for Dec 28 (first coding day)
1. `npx create-next-app@latest artable --typescript --tailwind --app --eslint`
2. `npm i better-sqlite3 zod @google/genai` and `npm i -D @types/better-sqlite3`
3. Add `GEMINI_API_KEY` to `.env.local`; add `data/` to `.gitignore`.
4. Write `lib/db.ts`: open `data/artable.db`, run schema, insert demo artwork if empty.
5. Write `/api/artworks` GET and POST.
6. Build Home page and Studio page; render SVG from shapes.
7. Apply theme tokens and Atkinson Hyperlegible font.

---

## 13. Testing

| Test | How | Pass |
|---|---|---|
| Command validation | Send bad ops (out of bounds, bad color, unknown id) | Rejected, DB unchanged |
| Fallback | Remove key, run 5 demo commands | All 5 applied |
| Gemini path | Key set, run 5 demo commands | All 5 applied, `source: ai` |
| Description | Compare spoken text with canvas by eye | Positions and colors correct |
| STL | Open in a slicer (e.g., Cura or any online STL viewer) | Loads, no errors, shapes raised |
| Keyboard | Unplug mouse, complete J1 | Completed |
| Screen reader | NVDA or VoiceOver, navigate Studio | Labels read correctly |
| Contrast | Browser devtools checker | All text passes AA |
| Full demo | Run the 3-minute script twice | Under 3 minutes, no errors |

---

## 14. Demo (3 minutes)

| Time | Action | Say |
|---|---|---|
| 0:00 | Show screen, no mouse | "ArtAble is a studio you can use entirely by voice." |
| 0:20 | Space, "Draw a sunset over the mountains" | Scene builds |
| 0:50 | "Add a river in front", "Make the sky purple" | Live edits |
| 1:15 | Press D | Narrator describes the scene |
| 1:45 | Press E | STL downloads |
| 2:05 | Open STL in viewer, then show printed relief | "This is art a blind artist can feel." |
| 2:35 | Close | Impact and next steps |

**Backup:** recorded video and pre-loaded demo artwork.

**Award mapping:** Grand Prize (full loop), Innovation (voice-to-art and art-to-STL), Social Impact (tested without a mouse), Creativity (sound and touch), Entrepreneurship (free to run, clear users).

**Don't claim:** first accessible art tool; hardware printer integration.

---

## 15. Setup

### Free Gemini key
1. Open https://aistudio.google.com/apikey
2. Sign in, click **Create API key**, copy it.
3. Put it in `.env.local` as `GEMINI_API_KEY=...`. Never commit it.

### Install and run
```bash
npx create-next-app@latest artable --typescript --tailwind --app --eslint
cd artable
npm i better-sqlite3 zod @google/genai
npm i -D @types/better-sqlite3
npm run dev
```
Open http://localhost:3000 in Chrome.

### Pre-demo checklist
- [ ] `GEMINI_API_KEY` set
- [ ] Mic permission granted
- [ ] Speaker volume up
- [ ] Demo artwork loaded
- [ ] Fallback tested (key removed)
- [ ] STL tested in a viewer
- [ ] Backup video ready

### Deployment
Demo runs locally. SQLite needs a persistent disk, so a serverless host like Vercel will not keep the database between requests. If a public link is needed, run on any VM or small server with `npm run build && npm start`.

---

## 16. Submission Checklist (Jan 2)

- [ ] Public code repository with README (setup in §15)
- [ ] 3-minute demo video
- [ ] Devpost text: problem, solution, how it works, accessibility decisions, what's next
- [ ] Screenshots (light theme)
- [ ] Team and contact info
- [ ] Submitted before deadline
