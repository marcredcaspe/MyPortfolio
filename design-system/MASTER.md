# Design System — Marc Red M. Caspe · IT Portfolio

Global source of truth for every screen (public site and the separate editor app).
Page-specific overrides, if ever needed, go in `design-system/pages/<page>.md` and win over this file.

Generated with the **ui-ux-pro-max** skill. The combined `--design-system` query returned
off-target results (a documentation pattern, then brutalism with a handwritten font), so this
master is assembled from the skill's *verified* focused matches:

| Decision | Skill source |
|---|---|
| Style: **Glassmorphism** over a vibrant background | `--domain style "glassmorphism dark"` → `glassmorphism` (active, light + dark supported) |
| Dark-first principles (deep black, high contrast, visible focus) | `--design-system` → *Dark Mode (OLED)* |
| Palette base: cinema dark + crimson accent `#E11D48` | `--domain color "red crimson dark"` → *Video Streaming / OTT* |
| Fonts: **Space Grotesk / DM Sans** (+ JetBrains Mono for labels) | `--domain typography` → *Tech Startup*; mono from *Developer* pairing |
| Contrast, reduced motion, motion sensitivity | `--domain ux` → *Color Contrast*, *Reduced Motion*, *Motion Sensitivity* (all High) |

---

## 1. Style

**Glassmorphism, professional — not gimmicky.**

- Frosted cards (`backdrop-filter: blur(16px) saturate(140%)`) with a 1px hairline border and a faint top highlight.
- They float over a **soft animated red mesh gradient** on near-black, with a faint 48px technical grid fading out from the top.
- Depth comes from layering (background → glass → strong glass for overlays), not from heavy shadows.
- Corners: cards `rounded-3xl` (24px), controls `rounded-full` or `rounded-xl`, chips `rounded-full`.
- Icons: **SVG only** (Lucide set via `react-icons/lu`; brand marks via Simple Icons / Font Awesome 6). No emoji icons.

## 2. Color tokens

Dark is the default (`<html class="dark">`). Light mode is a toggle and is stored in `localStorage.theme`.

| Token | Dark | Light | Use |
|---|---|---|---|
| `--bg` | `#0A0A0C` | `#FBF7F7` | Page background |
| `--fg` | `#F5F5F6` | `#17141A` | Body + headings |
| `--muted` | `#A8A8B3` | `#57535E` | Secondary text |
| `--line` | `rgb(255 255 255 / .09)` | `rgb(23 20 26 / .10)` | Hairlines, dividers |
| `--glass` | `rgb(20 18 23 / .70)` | `rgb(255 255 255 / .72)` | Card surface |
| `--glass-strong` | `rgb(20 18 23 / .86)` | `rgb(255 255 255 / .88)` | Navbar, modals, drawers |
| `--accent` | `#E11D48` | `#E11D48` | Fills, dots, progress lines (never small text on dark) |
| `--accent-text` | `#FF6B7A` | `#BE123C` | Accent-colored **text** and links |
| `--ring` | `#FF6B7A` | `#BE123C` | Focus rings |
| `--grad-button` | `#E11D48 → #BE123C → #881337` | same | Primary buttons (white text) |
| `--grad-text` | `#FF8A94 → #FF4D5E → #E11D48` | `#E11D48 → #9F1239` | Large display text only |
| Mesh blobs | `#E11D48`, `#991B1B`, `#7F1D1D` @ 30% | `#FB7185`, `#FCA5A5`, `#FDA4AF` @ 35% | Background only |

### Measured contrast (WCAG 2.x)

Glass is measured over the **worst case** behind it (brightest mesh point), not over flat background.

| Pair | Ratio | Passes |
|---|---|---|
| Dark: `--fg` on glass | 16.5 : 1 | AAA |
| Dark: `--muted` on glass | 7.6 : 1 | AAA |
| Dark: `--accent-text` on glass | 6.5 : 1 | AA |
| Dark: `#E11D48` as text on glass | 3.8 : 1 | **Fails for body text** → only fills / large display text |
| White on `#E11D48` (button start) | 4.7 : 1 | AA |
| Light: `--fg` on glass | 16.5 : 1 | AAA |
| Light: `--muted` on glass | 6.8 : 1 | AA |
| Light: `--accent-text` on glass | 5.7 : 1 | AA |

Rule: **all text sits on a glass tint** (≥ 70% opacity dark / 72% light). Never put body text directly on the mesh.
If `backdrop-filter` is unsupported, glass falls back to `--glass-strong` so contrast still holds.

## 3. Typography

| Role | Font | Weights | Notes |
|---|---|---|---|
| Display / headings | **Space Grotesk** | 500, 600, 700 | `tracking-tight`; hero name 48–80px |
| Body / UI | **DM Sans** | 400, 500, 700 | Base 16px, line-height 1.6 |
| Labels / eyebrows / tags | **JetBrains Mono** | 400, 500 | 11–12px uppercase, `tracking-[0.2em]` |

Scale (rem): 0.75 · 0.875 · 1 · 1.125 · 1.25 · 1.5 · 1.875 · 2.25 · 3 · 3.75 · 4.5.
Body text never below 14px; never below 16px for paragraphs.

## 4. Spacing & layout (density 4/10 — standard)

- 4px base unit. Scale: 4 · 8 · 12 · 16 · 24 · 32 · 48 · 64 · 96.
- Container: `max-w-6xl`, gutters `px-4 sm:px-6 lg:px-8`.
- Section rhythm: `py-20 sm:py-28`. Card padding: `p-5 sm:p-6`. Grid gaps: 16–24px.
- **Mobile-first**. Breakpoints: 390 (base) · 640 · 768 · 1024 · 1440. No horizontal scroll at 390px.
- Touch targets ≥ 44×44px on coarse pointers (`pointer-coarse:size-11`), ≥ 36px on fine pointers, 8px+ apart.

## 5. Motion rules (motion 6/10 — standard)

Library: **Framer Motion**. Global `<MotionConfig reducedMotion="user">`.

| Pattern | Spec |
|---|---|
| Easing | `[0.16, 1, 0.3, 1]` (expo-out) for entrances; springs for interactive feedback |
| Scroll reveal | `opacity 0→1, y 24→0`, 600ms, once, when 15% in view |
| Stagger | children 70–80ms apart, max ~8 staggered items per group |
| Hover lift | cards `-translate-y-1` + border brightens, 300ms; never on non-interactive cards |
| Nav pill | shared-layout spring (stiffness 420, damping 34) |
| Timeline | progress line scales with scroll (spring-smoothed) |
| Micro-interactions | 150–250ms; exits ~30% faster than entrances |
| Background mesh | 26s drift loop, CSS only, transform-only (GPU) |

**Reduced motion** (`prefers-reduced-motion: reduce`): no mesh drift, no scroll-linked line, no video autoplay,
no smooth scrolling; reveals become opacity-only; everything renders in its final readable state.
Animate `transform` and `opacity` only — never width/height/top/left.

## 6. Components

- **Navbar**: floating glass pill, morphing active pill (adapted from 21st.dev *Floating Glassmorphic Navbar*), section tracking, mobile menu panel, theme toggle.
- **Hero**: name, gradient headline, intro, CTAs (gradient primary + glass secondary), socials; avatar or monogram in a slowly rotating gradient ring.
- **GlassCard**: base surface for everything.
- **Project card**: video preview → **"View on GitHub" button bar directly below the video** → title, role, description, tech tags. Featured projects span two columns.
- **Timeline**: scroll-drawn red progress line (adapted from 21st.dev *Experience Timeline*), glass entry cards.
- **Skill grid**: grouped by category; proficiency as text label + 4-step meter (the meter is decorative; the text is what's announced).
- **Modals / drawers**: strong glass, focus trapped, Esc closes, focus returns to the trigger.

## 7. Accessibility checklist

- [ ] Text contrast ≥ 4.5:1 on glass (measured above)
- [ ] Visible focus ring on every interactive element (`outline: 2px solid var(--ring)`)
- [ ] Icon-only buttons have `aria-label`; decorative icons `aria-hidden`
- [ ] Skip link to main content
- [ ] Keyboard: nav, modals, video player, drag-and-drop (dnd-kit keyboard sensor)
- [ ] No hover-only affordances (touch devices autoplay previews in view instead)
- [ ] `prefers-reduced-motion` respected
- [ ] Images have alt text; video previews are muted, and sound only plays after a click

## 8. Anti-patterns (avoid)

- Light mode as default
- Emoji as icons
- Crimson `#E11D48` as small text on dark
- Body text directly on the mesh with no glass tint
- Animating layout properties; one duration for every transition
- Gimmicks: cursor trails, parallax scroll-jacking, auto-playing sound

---

## 9. Layout v2: editorial (inspired by Bryl Lim's portfolio)

Added after the first review ("too static and empty").

- **Desktop (≥1024px):** fixed 18rem left sidebar (photo + name, numbered section links with icons and a sliding active pill, theme toggle, socials, "reach me at" email). Content is a focused `max-w-3xl` reading column.
- **Phones/tablets:** the floating glass navbar (photo as brand mark) with a slide-down menu.
- **Hero:** cut-out photo on a red radial card with dot texture → name, gradient headline, intro sentence with **inline chips** (`{{icon:label}}` in the intro text), mono quick-links row (`github ↗`), compact CTAs, then a **facts strip** (location + live counts) with hairline dividers, and an **endless tech strip** of skill logos (appears at 4+ skills; pauses on hover; static under reduced motion).
- **Section labels:** mono `01 — projects` with a hairline that draws in on scroll.
- **Experience / Education / Seminars:** compact rows `year · title · organization`; rows with details expand in place (native `<details>`).
- **Skills:** logo chips grouped by category, with a 4-step proficiency bar (text kept for screen readers).
- **Certifications:** centered cards with issuer logo, mono issuer, and `( verify )`.
- **Texture:** dot-grid corners plus the red mesh (opacity lowered to 0.24 dark / 0.30 light so plain text on the page keeps ≥ 6:1 contrast).
- Fixed: the page background was painted over the fixed mesh layer (body background removed; `html` carries it).
