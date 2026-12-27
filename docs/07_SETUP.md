# 07 · Setup

## 1. Get a free Gemini key
1. Open https://aistudio.google.com/apikey
2. Sign in with a Google account.
3. Click **Create API key**, copy it.
4. Free tier needs no billing. Limits are per minute and per day; check the AI Studio rate-limit page if calls fail.

## 2. Create the project (Dec 28)
```bash
npx create-next-app@latest artable --typescript --tailwind --app --eslint
cd artable
npm i better-sqlite3 zod @google/genai
npm i -D @types/better-sqlite3
```

## 3. Environment
Create `.env.local`:
```
GEMINI_API_KEY=your_key_here
```
Never commit this file. Add it to `.gitignore` (create-next-app already does this).

## 4. Local database
The app creates `data/artable.db` on first run. Add `data/` to `.gitignore`.
To reset: delete `data/artable.db`.

## 5. Run
```bash
npm run dev
```
Open http://localhost:3000. Use Chrome for voice input.

## 6. Checks before demo
- [ ] `GEMINI_API_KEY` set
- [ ] Mic permission granted in Chrome
- [ ] Speaker volume up
- [ ] Demo artwork seeded
- [ ] Fallback tested with key removed

## Notes
- Model name: use `gemini-2.5-flash` and confirm it is still available in AI Studio on the day you build.
- Voice input needs HTTPS or localhost. Localhost is fine for the demo.
