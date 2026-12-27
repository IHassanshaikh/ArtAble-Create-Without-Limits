# ArtAble — Create Without Limits

![ArtAble Thumbnail](public/thumbnail.jpg)

**ArtAble** is an accessibility-first creative studio that lets blind, low-vision, and motor-impaired artists **create**, **understand**, **experience**, and **export** digital art — all in one keyboard- and voice-complete workflow.

> **Core rule:** The AI never writes arbitrary drawing code. It outputs **Zod-validated JSON drawing ops** (`rect`, `ellipse`, `polygon`, `line`), rendered safely as vector SVG and converted directly into 3D-printable tactile STL reliefs.

---

## Three Core Capabilities

1. **VoiceCanvas (Create)** — Speak (`Space`) or type (`T`) natural-language commands (*"Create a sunset over the mountains"*, *"Add a river"*, *"Make the sky purple"*). Gemini (`gemini-2.5-flash`) plans layered JSON shapes, with a deterministic local fallback parser if AI is unavailable.
2. **AudioVision (Perceive)** — Press `D` to hear a warm spoken description of objects, colors, sizes, and positions via Gemini or the deterministic local spatial describer, powered by browser `SpeechSynthesis` (`0.7×`–`1.5×` speed).
3. **TouchArt (Experience)** — Press `E` to download a raised **3D-printable ASCII STL relief** (2 mm base plate + `z`-layered extruded shapes scaled to 150 mm wide), or click **Save SVG** for simplified high-contrast outlines.

---

## Screenshots

| Home | Studio (Desktop) | Studio (Mobile) |
|---|---|---|
| ![Home](public/screenshots/home.png) | ![Studio Desktop](public/screenshots/studio-desktop.png) | ![Studio Mobile](public/screenshots/studio-mobile.png) |

---

## Accessibility First

- **Atkinson Hyperlegible** typography, warm high-contrast palette (`#FFF9F0`, `#1F2937`, `#6D4AFF`, `#14B8A6`, `#4CC9F0`, `#FFC93C`)
- Large `≥48px` tap targets & 3px violet `:focus-visible` rings
- Full keyboard control: `Space` Speak · `D` Describe · `E` Export STL · `T` Type · `Esc` Stop
- `aria-live="polite"` announcements & `prefers-reduced-motion` support
- Speech ON/OFF toggle + speed slider (`0.7×`–`1.5×`)
- **Mobile responsive:** Canvas renders above controls on small screens

---

## Tech Stack

- **App:** Next.js 15 (App Router, TypeScript 5), Tailwind CSS v4
- **Database:** Local SQLite (`data/artable.db` via `better-sqlite3`)
- **AI:** Google Gemini (`gemini-2.5-flash` via `@google/genai`, server-side only) + local fallbacks
- **Validation:** Zod v3
- **Voice:** Web Speech API (input) & `SpeechSynthesis` (output)
- **Export:** Server-side ASCII STL triangulator/extruder + simplified SVG download

---

## Quick Start

```bash
npm install
```

Create `.env.local` (never commit this file):

```env
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-2.5-flash
```

Run the app:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in Chrome (required for Web Speech voice input).

---

## Upgradable Architecture

```text
app/
  page.tsx                 # Home (New Artwork, Demo Piece, Saved list)
  studio/[id]/page.tsx     # Responsive Studio (Canvas, Voice, Describe, STL, SVG, Undo)
  api/
    artworks/              # CRUD endpoints (SQLite)
    command/               # Gemini -> Zod validation -> SQLite ops (+ local fallback)
    describe/              # AI + local spatial AudioVision description
    export/stl/            # Raised ASCII STL relief generator
components/                # AccessBar, Canvas, CommandBox, MicButton, Narrator
lib/                       # db, commands, fallbackParser, gemini, describe, stl, speech, types
docs/                      # Product, architecture, schema, UI theme, demo script
```

---

## Roadmap / Future Upgrades

- Accessible gallery with audio descriptions
- Multi-user cloud storage (Supabase) & authentication
- Guided creative companion prompts
- Three.js in-browser 3D STL relief preview
