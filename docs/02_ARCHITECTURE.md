# 02 · Architecture

## Stack
| Layer | Choice |
|---|---|
| App | **Next.js** (App Router, TypeScript), one project, no separate backend |
| Server logic | Next.js Route Handlers (`app/api/...`) |
| Database | **SQLite** local file `data/artable.db` via `better-sqlite3` |
| AI | **Gemini free tier** (`gemini-2.5-flash`), called only from server routes |
| Voice in | Web Speech API (browser) |
| Voice out | SpeechSynthesis (browser) |
| Canvas | SVG rendered by React (no Fabric.js needed for MVP) |
| Styles | Tailwind CSS |
| Validation | Zod |
| 3D export | Server route generates ASCII STL |

## Folder structure
```
artable/
├─ app/
│  ├─ page.tsx                 # Studio (canvas + voice + describe + export)
│  ├─ layout.tsx
│  └─ api/
│     ├─ artworks/route.ts     # create / list
│     ├─ artworks/[id]/route.ts# get / save
│     ├─ command/route.ts      # voice text -> Gemini -> validated ops -> apply
│     ├─ describe/route.ts     # shapes -> spoken description (Gemini + fallback)
│     └─ export/stl/route.ts   # shapes -> STL file
├─ components/
│  ├─ Canvas.tsx
│  ├─ VoiceButton.tsx
│  ├─ Narrator.tsx
│  └─ AccessBar.tsx
├─ lib/
│  ├─ db.ts                    # SQLite connection + migrations
│  ├─ gemini.ts                # Gemini client (server only)
│  ├─ commands.ts              # Zod schema + apply ops
│  ├─ describe.ts              # deterministic spatial description
│  └─ stl.ts                   # shapes -> STL
├─ data/artable.db             # created automatically
└─ .env.local                  # GEMINI_API_KEY
```

## Data flow
1. User speaks → Web Speech API → text.
2. Client sends text + current artwork to `POST /api/command`.
3. Server asks Gemini for JSON ops only.
4. Server validates with Zod, applies ops to SQLite, returns new state.
5. Canvas re-renders; SpeechSynthesis confirms the change aloud.
6. "Describe" → `POST /api/describe` → Gemini text, or the local description if AI is unavailable.
7. "Export" → `GET /api/export/stl` → file download.

## Key rules
- **AI never writes code.** It returns validated JSON ops only.
- **Gemini key stays on the server.** Never sent to the browser.
- **Every AI feature has a local fallback** (demo safety if quota runs out).
- **One app, one process.** `npm run dev` runs everything.
