# 05 · Roadmap (Dec 27 to Jan 2)

| Day | Goal | Done when |
|---|---|---|
| **Dec 27** | Planning docs (this folder) | Docs approved |
| **Dec 28** | Next.js scaffold, Tailwind, theme tokens, SQLite setup, canvas renders shapes | Create artwork, see shapes on canvas |
| **Dec 29** | Gemini command route, Zod validation, Web Speech input, fallback parser | "Draw a sun" by voice adds a shape |
| **Dec 30** | Local describe, Gemini describe, SpeechSynthesis, speech controls | Narrator reads the scene |
| **Dec 31** | STL export, download, export button | STL opens in a slicer |
| **Jan 1** | Accessibility pass (keyboard, focus, contrast, reduced motion), bug fixes, seed demo artwork | Demo runs with no mouse |
| **Jan 2** | Record demo, Devpost submission, slides | Submitted |

## Daily checklist
- [ ] Morning: run the app, fix anything broken from yesterday.
- [ ] Build the day's goal only. Park new ideas in a "later" list.
- [ ] End of day: commit and note blockers.

## Risk plan
| Risk | Fallback |
|---|---|
| Gemini quota or outage | Local fallback parser and local description |
| Web Speech unreliable on venue Wi-Fi | Type box with same command path |
| STL too slow | Export fewer shapes, or only the outlines |
| Time runs short | Cut Access Layer extras, keep the 3 core modules |
