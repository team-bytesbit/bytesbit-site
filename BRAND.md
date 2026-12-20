# BIT BYTES — Brand Guidelines (`bytesbit.tech`)

Official visual identity, mascot direction, typography, and color system for **Bit Bytes** (CTFtime `#457983` · Bangladesh).

---

## 1. Brand Identity

- **Name:** `BIT BYTES`
- **Alias:** `bit_bytes`
- **Domain:** `bytesbit.tech`
- **Tagline:** `LEARN · EXPLOIT · DOCUMENT · REPEAT`
- **Bengali Tagline:** `নিয়মিত শেখা, শৃঙ্খলাবদ্ধ চর্চা এবং নৈতিক সিকিউরিটি গবেষণা।`
- **Personality:** Sharp, disciplined, minimalist, tactical, curious — zero noisy "hacker matrix" clichés.

---

## 2. Logo System

| Asset                         | Path                       | Usage                                               |
| ----------------------------- | -------------------------- | --------------------------------------------------- |
| Primary Geometric Mark (`BB`) | `public/logo.svg`          | Navbar, CTFtime avatar, GitHub Org icon, dark cards |
| Full Horizontal Wordmark      | `public/logo-wordmark.svg` | Headers, README, presentations, press kits          |
| Favicon                       | `public/favicon.svg`       | Browser tab icon (`16px`–`64px`)                    |

### Logo Construction Rules

- Dual-bit `BB` geometric monogram inside a sharp `0px`-radius crimson frame (`#FF1E27`).
- Keep **minimum clear space** equal to the height of the white corner bit pixel (`6px` on a `64px` grid).
- Never distort, skew, round the outer corners, or apply drop shadows / glows.

---

## 3. Mascot: **BYTE-0** (`ip-as-logo` System)

- **File:** `public/images/mascot.jpg` (generated via Nano Banana following the `ip-as-logo` spec).
- **Metaphor:** A chubby, compact rounded baby cyber-bot with two blunt rounded nub ears and a clean horizontal visor band — symbolizing curiosity, learning, and disciplined teamwork.
- **Composition:** Upright, emerging from the **lower-left corner**, occupying `85–95%` of the square canvas; readable even at `32 × 32`.
- **Strict 3-Color Semantic Palette (Mascot):**
  - Body (Primary IP Color): **Bone White** `#F4F2EE`
  - Visor / Eyes Band (Secondary IP Color): **Charcoal Ink** `#141316`
  - Solid Background: **Muted Wine-Crimson** `#4B1D21`

---

## 4. Website Color Palette

| Token          | Hex                      | Role                                                                    |
| -------------- | ------------------------ | ----------------------------------------------------------------------- |
| `background`   | `#000000`                | Primary full-bleed void canvas                                          |
| `surface`      | `#0A0A0C`                | Cards, panels, inputs, vault callouts                                   |
| `gray`         | `#16161A`                | Hover states, subtle raised bands                                       |
| `gray-light`   | `#26262B`                | Secondary dividers                                                      |
| `border`       | `rgba(255,255,255,0.10)` | 1px hairline tactical structure                                         |
| **`primary`**  | **`#FF1E27`**            | **Signal Crimson — brand accent, active state, CTAs, `BIT BYTES` hero** |
| `primary-dark` | `#B80F18`                | Pressed/darkened crimson state                                          |
| `wine`         | `#4B1D21`                | Mascot surface & deep crimson accents                                   |
| `foreground`   | `#F5F5F4`                | Primary high-contrast Bone White text                                   |
| `gray-text`    | `#8E8E93`                | Secondary metadata & labels                                             |
| `status-live`  | `#22C55E`                | Used **only** for verified online/active status dots                    |

---

## 5. Typography System

| Role             | Family           | Weight    | Usage                                                                               |
| ---------------- | ---------------- | --------- | ----------------------------------------------------------------------------------- |
| **Display & UI** | `Space Grotesk`  | `600–700` | Hero wordmark (`tracking-tighter`), page titles, nav (`tracking-widest`, uppercase) |
| **Bengali Body** | `Hind Siliguri`  | `400–600` | Private Obsidian vault notes (`line-height: 1.85`)                                  |
| **Mono / Data**  | `JetBrains Mono` | `400–600` | Roster indices (`#01`–`#03`), CTFtime metrics, tags, code blocks, timestamps        |

---

## 6. Motion & Interaction Rules

- **Sharp tactical easing:** `cubic-bezier(0.23, 1, 0.32, 1)` (fast response, zero sluggish ease-in).
- **Press feedback:** `transform: scale(0.97)` on `:active` for buttons (`140ms`).
- **Accessibility:** Full `prefers-reduced-motion` support and crisp `2px solid #FF1E27` `:focus-visible` outlines.
