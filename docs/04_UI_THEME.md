# 04 · UI and Theme

## Direction
Light, bright, friendly, colorful. Feels like a playful art studio, not a dark pro tool. Clear and calm for accessibility.

## Palette
| Token | Hex | Use |
|---|---|---|
| `--bg` | `#FFF9F0` | Page background (warm cream) |
| `--surface` | `#FFFFFF` | Cards, panels |
| `--ink` | `#1F2937` | Body text (contrast 14:1 on cream) |
| `--violet` | `#6D4AFF` | Primary buttons (white text, 5.9:1) |
| `--coral` | `#FF5C6C` | Record / danger accents |
| `--sun` | `#FFC93C` | Highlights, sun shapes |
| `--mint` | `#14B8A6` | Success, export |
| `--sky` | `#4CC9F0` | Info, voice active |
| `--pink` | `#FF8FD8` | Decorative accents |

Shape palette for artwork (kids-friendly, distinct): `#FFC93C` sun, `#6D4AFF` mountain, `#4CC9F0` river, `#FF8FD8` flower, `#14B8A6` tree, `#FF5C6C` heart, `#FFF1B8` sky.

## Typography
- Font: **Atkinson Hyperlegible** (designed for low vision). Fallback: system sans.
- Body 18px minimum. Buttons 20px. Headings 28 to 40px.
- Line height 1.6.

## Layout (studio screen)
```
┌───────────────────────────────────────────────┐
│  ArtAble  ·  Title              [Settings]   │
├──────────────┬────────────────────────────────┤
│  Big MIC     │                                │
│  (voice)     │          CANVAS                │
│              │   (large, high-contrast)       │
│  Type box    │                                │
│  Describe    │                                │
│  Export STL  │                                │
├──────────────┴────────────────────────────────┤
│  Last spoken line · Speech ON/OFF · Speed     │
└───────────────────────────────────────────────┘
```

## Accessibility rules (non-negotiable)
- Every control has a visible label and an `aria-label`.
- Tap/click targets at least 48×48 px.
- Focus ring: 3px solid `--violet` with offset. Never removed.
- Contrast at least 4.5:1 for text, 3:1 for icons.
- Every state change is announced (`aria-live="polite"`) and spoken if speech is on.
- Keyboard: `Space` starts/stops voice, `D` describe, `E` export, `T` focus typing box, `Esc` cancel.
- Respect `prefers-reduced-motion`: no animations if set.
- Color is never the only signal: shapes also have labels.
- Speech rate slider: 0.7x to 1.5x.

## Components
| Component | Visual |
|---|---|
| Mic button | Big circle, violet idle, coral + pulse when listening |
| Canvas | White card, soft shadow, thick outlines for shapes |
| Narrator bar | Sky-blue strip showing last spoken line |
| Toast | Mint for success, coral for error, always with text |
