# Alumni Tracking System (Alumly / CONNEXT) — Design System & Style Reference
> Editorial Academic Authority meets Modern iOS Glassmorphism

**Theme:** Light / Ambient Translucent  
**Palette Profile:** Pure Istanbul University Emerald Green (`#006B54`) + Refined Botanical Mint / Sage Spectrum (Zero Yellow, Zero Peach, Zero Pink)  
**Core Aesthetic:** The academic gravity and scholarly authority of **Source Serif 4**, the crisp UI neutrality of **Inter**, the developer-grade data precision of **JetBrains Mono**, and the tactile fluid depth of **Modern iOS Glassmorphism** (16px–20px backdrop blur, 1px crisp translucent white borders, `box-shadow: none !important`, 16px rounded form inputs, and 100px pill CTAs).

---

## 📌 Executive Philosophy

The Alumni Tracking System interface is designed as an **editorial career command center and academic social fabric**. It reconciles Istanbul University's historic 1453 heritage with cutting-edge iOS glassmorphism:

1. **Editorial Academic Authority:** Headings set in **Source Serif 4** convey institutional gravitas, rigorous scholarship, and timeless publication dignity. Body text set in **Inter** ensures effortless legibility across dense feeds and data tables. Eyebrows and metrics set in **JetBrains Mono** ground the platform with technical precision.
2. **Pure Emerald Green Palette (Zero Yellow):** The entire visual identity is anchored exclusively by **Istanbul University Emerald Green (`#006B54`)** and harmonious botanical mint/sage tints (`#52A88A`, `#A3D9C5`, `#D9F2E8`). All legacy neon lime, canary yellow, and warm peach tokens have been completely retired.
3. **Tactile iOS Glassmorphism:** Surfaces celebrate light refraction through frosted glass layers with `backdrop-filter: blur(16px - 20px)`, `1px solid rgba(255, 255, 255, 0.65 - 0.85)` perimeter hairlines, and flat elevation with `box-shadow: none !important;`.
4. **Seamless Ambient Canvas:** A continuous 5-stop ambient gradient canvas (`#A3D9C5` ➔ `#D9F2E8` ➔ `#FFFFFF` ➔ `#52A88A` ➔ `#006B54`) radiates beneath the interface, fixed to the viewport to provide subtle color depth behind translucent glass components.
5. **Architectural Deep Forest Footer:** Anchoring the base of every page, a full-bleed footer (`rgba(12, 31, 26, 0.96)`) creates a crisp, dark foundation for institutional links and copyright metadata.
6. **Dynamic Role-Based 3-Column Glass Navbar:** A mathematically balanced 3-column top navigation bar (`grid-template-columns: 1fr auto 1fr`) that keeps the center frosted pill menu perfectly centered while dynamically adapting options for guests, students, alumni, and administrators.

---

## 🎨 Tokens — Colors

The palette is strictly built from the **Emerald Green & Botanical Mint spectrum**:

| Token Name | CSS Variable | Hex / RGBA Value | Role & Usage |
|:---|:---|:---|:---|
| **Core Emerald Green** | `--ambient-emerald-deep` | `#006B54` | Official IU Heritage green; primary brand anchor and dominant CTA background. |
| **Mid Botanical Green** | `--ambient-emerald-mid` | `#52A88A` | Secondary green accent; active borders, icon accents, intermediate gradient node. |
| **Soft Mint / Seafoam** | `--ambient-emerald-soft` | `#A3D9C5` | Soft start gradient node; subtle badges, highlights, input hover outlines. |
| **Mint Tint Light** | `--ambient-emerald-light` | `#D9F2E8` | Ultra-soft background wash for cards, student badges, and notification strips. |
| **Deep Forest Ink Black**| `--color-ink-black` | `#0C1F1A` | Deep forest-tinted black for primary typography, titles, and high-emphasis controls. |
| **Primary Emerald CTA** | `--color-primary-cta` | `#006B54` | Dominant 100px pill CTA background (`Kayıt Ol`, `Giriş Yap`, `Başvur`). |
| **Primary CTA Hover** | `--color-primary-cta-hover` | `#00513F` | Darker emerald state upon button hover or active press. |
| **Muted Botanical Slate**| `--color-slate-body` | `#4A615B` | Secondary text, descriptive subheads, and 12px form input hints. |
| **Dark Slate Metadata** | `--color-slate-dark` | `#2B423C` | Eyebrow badges, metadata labels, and section tag headers. |
| **Accent Emerald** | `--color-accent-emerald` | `#008568` | Active tab pills, verified alumni badges, and focus borders. |
| **Architectural Footer** | `--footer-bg` | `rgba(12, 31, 26, 0.96)` | Deep architectural footer background with subtle translucent frosting. |
| **Pure White Canvas** | `--color-paper-canvas` | `#FFFFFF` | Base clean card surface and crisp icon fill. |

### Ambient Canvas Gradient (`body` background)

```css
body {
  background: linear-gradient(135deg, #A3D9C5 0%, #D9F2E8 28%, #FFFFFF 52%, #52A88A 78%, #006B54 100%);
  background-attachment: fixed;
  background-size: cover;
  background-repeat: no-repeat;
  color: var(--color-ink-black);
  font-family: var(--font-primary-sans);
  min-height: 100vh;
}
```

---

## 🔤 Tokens — Typography

A disciplined 3-family typographic hierarchy that pairs editorial authority with modern interface clarity:

```css
:root {
  /* Editorial Academic Serifs (Headings, Branding, Milestone Numbers) */
  --font-display-serif: 'Source Serif 4', Charter, 'Source Serif Pro', Georgia, serif;

  /* Primary UI & Body Sans (Controls, Forms, Feed Copy, Navigation) */
  --font-primary-sans: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;

  /* Monospace & Data (Parenthetical Eyebrows, Timestamps, System Badges) */
  --font-mono: 'JetBrains Mono', SFMono-Regular, Menlo, monospace;
}
```

### Type Scale & Hierarchy

| Role | Family | Weight | Size | Line Height | Letter Spacing | Purpose & Example |
|:---|:---|:---|:---|:---|:---|:---|
| **Display Hero** | Source Serif 4 | `800` | `48px – 64px` | `1.1` | `-0.02em` | `İSTANBUL ÜNİVERSİTESİ MEZUN VE ÖĞRENCİ AĞI` |
| **Section Title** | Source Serif 4 | `700` | `32px – 40px` | `1.2` | `-0.015em` | `Öne Çıkan İş & Staj Fırsatları` |
| **Section Eyebrow**| JetBrains Mono | `600` | `12px` | `1.0` | `+0.06em` | `(A)LUMNI • AKADEMİK PORTAL 2026` |
| **Card Heading** | Source Serif 4 | `700` | `20px – 24px` | `1.3` | `0` | `Kıdemli Yazılım Mühendisi` |
| **Subheading** | Inter | `600` | `16px – 18px` | `1.4` | `-0.01em` | Form başlıkları, modal alt başlıkları |
| **Body (Default)** | Inter | `400 / 500` | `15px` | `1.55` | `0` | Akıcı okuma, profil detayları |
| **Body Small / Hint** | Inter | `400` | `12px – 13px` | `1.45` | `0` | Form ipuçları, kart meta bilgileri |
| **Badges & Pills** | JetBrains Mono | `700` | `11px – 12px` | `1.2` | `+0.04em` | `ÖĞRENCİ`, `MEZUN`, `YÖNETİCİ` |

---

## 💧 Tokens — Modern iOS Glassmorphism

Every container, card, modal, and control adopts iOS-inspired fluid glass refraction:

| Glass Token | CSS Value | Visual Rationale |
|:---|:---|:---|
| `--glass-bg-card` | `rgba(255, 255, 255, 0.76)` | Dominant frosted white glass for cards and form containers. |
| `--glass-bg-card-hover` | `rgba(255, 255, 255, 0.90)` | Subtle illumination when hovering interactive cards. |
| `--glass-bg-nav` | `rgba(255, 255, 255, 0.72)` | Ultra-clean floating frosted navbar container. |
| `--glass-bg-pill` | `rgba(255, 255, 255, 0.60)` | Recessed frosted pill container for center navigation links. |
| `--glass-border-light` | `1px solid rgba(255, 255, 255, 0.75)` | Crisp perimeter highlight simulating refraction through beveled glass. |
| `--glass-border-subtle`| `1px solid rgba(255, 255, 255, 0.50)` | Secondary translucent dividers and nested borders. |
| `--glass-blur-default` | `blur(16px)` | Standard iOS backdrop frosting (paired with `-webkit-backdrop-filter`). |
| `--glass-blur-deep` | `blur(20px)` | Deep refraction for modals, floating navigation, and elevated sheets. |
| `--glass-shadow` | `none !important` | **Flat modern glass:** Zero drop shadow to emphasize crisp hairline borders. |

### Canonical Glass Card Recipe

```css
.glass-card, .card {
  background: rgba(255, 255, 255, 0.76);
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  border: 1px solid rgba(255, 255, 255, 0.75);
  border-radius: 20px;
  box-shadow: none !important;
  transition: all 0.25s cubic-bezier(0.16, 1, 0.3, 1);
}

.glass-card:hover, .card:hover {
  background: rgba(255, 255, 255, 0.90);
  border-color: rgba(0, 107, 84, 0.35);
  transform: translateY(-2px);
}
```

---

## 📐 Tokens — Shapes & Radii

| Element Type | Radius Value | Rationale |
|:---|:---|:---|
| **Buttons & Action CTAs** | `100px` (`--radius-pill`) | Tactile pill shape conforming to modern iOS touch targets. |
| **Navigation Floating Pill**| `100px` (`--radius-pill`) | Continuous pill floating 16px from top viewport. |
| **Form Controls & Inputs** | `16px` (`--radius-form`) | Approachable, rounded 16px input fields for effortless data entry. |
| **Standard Cards & Modals** | `20px` (`--radius-card`) | Ergonomic rounded rectangle for all modular cards. |
| **Brand Logo Box** | `10px` (`--radius-brand`) | 36px x 36px rounded square framing the IU graduation cap emblem. |
| **Status & Role Badges** | `100px` (`--radius-pill`) | Compact capsule badges with JetBrains Mono typography. |

---

## 🧭 Section 6.1: Dynamic Role-Based 3-Column Glass Navbar

The top navigation bar adopts a strict 3-column CSS Grid layout (`grid-template-columns: 1fr auto 1fr`) that keeps the center frosted pill menu **mathematically centered** across all screen sizes while seamlessly adapting to authentication state and system roles.

### 1. Structural Grid Architecture

```css
.connext-navbar {
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  gap: 1.5rem;
  max-width: 1280px;
  margin: 16px auto 0;
  padding: 0.55rem 1.25rem;
  background: rgba(255, 255, 255, 0.72);
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  border: 1px solid rgba(255, 255, 255, 0.75);
  border-radius: 100px;
  box-shadow: none !important;
}

.nav-col-left {
  display: flex;
  align-items: center;
  justify-content: flex-start;
}

.nav-col-center {
  display: flex;
  align-items: center;
  justify-content: center;
}

.nav-col-right {
  display: flex;
  align-items: center;
  justify-content: flex-end;
}
```

### 2. Left Column (1fr — Institutional Brand)
- **Emblem Box:** `36px` x `36px` rounded-square container (`border-radius: 10px; background: #006B54;`).
- **Icon:** Crisp white graduation cap icon (`🎓`).
- **Wordmark:** `Source Serif 4` typography, weight `800`, letter-spacing `-0.01em`, color `#0C1F1A`.
- **Subtitle / Badge:** Small `JetBrains Mono` label (`11px`, `#4A615B`): `İSTANBUL ÜNİVERSİTESİ`.

### 3. Center Column (auto — Floating Frosted Pill Menu)
A secondary frosted pill capsule (`background: rgba(255, 255, 255, 0.60); border: 1px solid rgba(255, 255, 255, 0.65); border-radius: 100px; padding: 4px 6px;`) that dynamically renders options based on user authentication and role:

- **State 1: Logged Out (Ziyaretçi / Guest):**
  - `Ana Sayfa` (`/`)
  - `Hakkında` (`/about`)
- **State 2: Logged In (`STUDENT` & `ALUMNI`):**
  - `Ana Sayfa` (`/`)
  - `Mezun Rehberi` (`/users`)
  - `Kariyer & İlanlar` (`/jobs`)
  - `Duyurular` (`/announcements`)
- **State 3: Logged In (`ADMIN`):**
  - `Ana Sayfa` (`/`)
  - `Mezun Rehberi` (`/users`)
  - `Kariyer & İlanlar` (`/jobs`)
  - `Duyurular` (`/announcements`)
  - `🛡️ Admin Panel` (`/admin`) — Highlighted pill with `#006B54` emerald accent background and white text.

### 4. Right Column (1fr — Contextual Auth Actions)
- **State 1: Logged Out:**
  - Ghost pill button: `Giriş Yap` (`/login`) — border `1px solid rgba(0, 107, 84, 0.25)`, color `#0C1F1A`.
  - Dominant CTA: `Kayıt Ol ↗` (`/register`) — `.btn-primary` (`background: #006B54; color: #FFFFFF; border-radius: 100px; padding: 0.5rem 1.25rem; font-weight: 700;`).
- **State 2: Logged In (Any Role):**
  - Compact frosted user pill:
    - User Name (`👤 Full Name` or email)
    - Role Badge in JetBrains Mono:
      - `ÖĞRENCİ`: Mint tint badge (`background: #D9F2E8; color: #006B54; border: 1px solid #A3D9C5;`)
      - `MEZUN`: Botanical badge (`background: rgba(82, 168, 138, 0.20); color: #0C1F1A; border: 1px solid #52A88A;`)
      - `ADMIN`: Deep emerald badge (`background: #006B54; color: #FFFFFF; border: 1px solid #00513F;`)
  - Clean Logout action: `Çıkış Yap ↗` wired to `POST /api/auth/logout`.
- Even on minimal pages without full actions, the empty `<div class="nav-col-right"></div>` retains `flex: 1` so the center pill remains mathematically centered at all times.

---

## 🧩 Component Anatomy & Design Patterns

### 1. Form Controls (`.form-control`, `.form-select`)
```css
.form-control, .form-select {
  width: 100%;
  padding: 0.75rem 1.15rem;
  font-size: 0.95rem;
  font-family: var(--font-primary-sans);
  color: var(--color-ink-black);
  background: rgba(255, 255, 255, 0.85);
  border: 1px solid rgba(82, 168, 138, 0.35);
  border-radius: 16px; /* Strict 16px radius */
  backdrop-filter: blur(8px);
  outline: none;
  transition: all 0.2s ease;
}

.form-control:focus, .form-select:focus {
  background: #FFFFFF;
  border-color: var(--ambient-emerald-deep);
  box-shadow: 0 0 0 3px rgba(0, 107, 84, 0.18) !important;
}
```

### 2. Pill Buttons (`.btn-primary`, `.pill-btn`)
```css
.btn-primary, .pill-btn-primary {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  background: var(--color-primary-cta) !important;
  color: #FFFFFF !important;
  font-family: var(--font-primary-sans);
  font-size: 0.92rem;
  font-weight: 700;
  padding: 0.65rem 1.5rem;
  border-radius: 100px !important; /* Strict 100px pill */
  border: 1px solid rgba(255, 255, 255, 0.3) !important;
  box-shadow: none !important;
  cursor: pointer;
  text-decoration: none;
  transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1);
}

.btn-primary:hover, .pill-btn-primary:hover {
  background: var(--color-primary-cta-hover) !important;
  transform: translateY(-1px);
}
```

### 3. Role & Status Badges
```css
.badge {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.3rem 0.8rem;
  border-radius: 100px;
  font-family: var(--font-mono);
  font-size: 0.72rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  box-shadow: none !important;
}

.badge-student {
  background: #D9F2E8;
  color: var(--ambient-emerald-deep);
  border: 1px solid #A3D9C5;
}

.badge-alumni {
  background: rgba(82, 168, 138, 0.22);
  color: var(--color-ink-black);
  border: 1px solid #52A88A;
}

.badge-admin {
  background: var(--ambient-emerald-deep);
  color: #FFFFFF;
  border: 1px solid #00513F;
}
```

### 4. Architectural Deep Forest Footer
```css
footer.architectural-footer {
  background: var(--footer-bg); /* rgba(12, 31, 26, 0.96) */
  color: #D9F2E8;
  border-top: 1px solid rgba(255, 255, 255, 0.12);
  padding: 2.5rem 2rem;
  margin-top: auto;
  backdrop-filter: blur(16px);
}
```

---

## ✅ Do's and Don'ts

### Do
- **Do** use **Emerald Green (`#006B54`)** as the primary chromatic action color across all CTAs, highlights, and institutional branding.
- **Do** pair **Source Serif 4** (headings) with **Inter** (UI controls & body) and **JetBrains Mono** (eyebrows & badges).
- **Do** enforce `border-radius: 16px` on all form inputs and `border-radius: 100px` on all buttons and pills.
- **Do** enforce `backdrop-filter: blur(16px)` and `1px solid rgba(255, 255, 255, 0.65 - 0.85)` on frosted glass cards.
- **Do** strictly apply `box-shadow: none !important;` to keep glass surfaces flat, translucent, and clean.
- **Do** maintain the 3-column grid navbar (`1fr auto 1fr`) to keep the center pill menu mathematically centered.

### Don't
- **Don't** use Voltage Lime (`#d3fb52`), Canary Yellow (`#facc15`), or Highlighter Yellow (`#f9f5a2`) anywhere — the palette is **Pure Emerald Green**.
- **Don't** use peach, pink, or orange on primary surfaces or action buttons.
- **Don't** use heavy multi-layer box shadows on glass cards — depth is generated by the ambient canvas gradient and translucent frosting.
- **Don't** use sharp rectangular corners for interactive buttons or form fields.
- **Don't** break the 3-column symmetry of the top navigation bar.

---

[⬅️ Ana Dokümantasyona Dön (README.md)](./README.md) • [🎨 Marka Kılavuzuna Git (brand.md)](./brand.md)
