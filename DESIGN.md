# SovereignSuite — Design Brief

> Institutional-grade B2B SaaS for compliance-heavy verticals. Deep slate/navy (#0B0F19), teal accent, enterprise precision.

---

## Direction

SovereignSuite is a zero-trust collaborative office platform replacing Google Workspace and Microsoft 365. The UI communicates absolute control, cryptographic trust, and regulatory confidence. Every surface feels like a secure vault — not a consumer app. Deep slate/navy as the foundation. Teal as the only accent color. Sharp borders. White text. No decoration.

## Tone

- **Authoritative** — every label, button, and heading implies institutional weight
- **Restrained** — no playful illustrations, no gradients for decoration, no superfluous motion
- **Precise** — alignment, spacing, typography exact; nothing feels accidental
- **Trustworthy** — dark surfaces with high-contrast accents signal security and focus

## Differentiation

- Zero-knowledge data isolation communicated visually through locked-down, enclosed card structures
- Compliance-grade UI patterns: audit trails, role badges, status indicators, immutable timestamps
- Teal glow on active states signals cryptographic validation and control

---

## Color Palette

| Token | OKLCH Value | Role |
|-------|-------------|------|
| `--background` | `0.145 0.008 250` | Deep slate/navy canvas (#0B0F19 equivalent) |
| `--foreground` | `0.95 0.01 250` | Off-white text on dark surfaces |
| `--card` | `0.18 0.01 250` | Elevated panels, header, footer (slightly lighter than background) |
| `--card-foreground` | `0.95 0.01 250` | Text on card surfaces |
| `--popover` | `0.22 0.01 250` | Menus, dropdowns, overlays |
| `--primary` | `0.52 0.22 169` | Teal accent — CTAs, active states, focus rings |
| `--primary-foreground` | `0.145 0.008 250` | Text on primary buttons |
| `--secondary` | `0.25 0.015 250` | Secondary buttons, muted actions |
| `--muted` | `0.25 0.015 250` | Disabled, placeholder backgrounds |
| `--muted-foreground` | `0.55 0.01 250` | Secondary text, timestamps, metadata |
| `--accent` | `0.52 0.22 169` | Same as primary — highlights, badges, selection |
| `--destructive` | `0.55 0.22 25` | Errors, destructive actions, revocations |
| `--border` | `0.28 0.01 250` | Dividers, input borders, card outlines |
| `--input` | `0.28 0.01 250` | Form field borders |
| `--ring` | `0.52 0.22 169` | Focus rings, keyboard navigation |

### Usage Rules
- **Background hierarchy**: `bg-background` (canvas) → `bg-card` (panels) → `bg-popover` (menus)
- **Text hierarchy**: `text-foreground` (primary) → `text-muted-foreground` (secondary) → `text-secondary-foreground` (labels)
- **Accent discipline**: Teal used sparingly for CTAs, active states, and focus rings only
- **Destructive discipline**: Reserved for irreversible actions only

---

## Typography

| Role | Font | Weight | Usage |
|------|------|--------|-------|
| Display | Space Grotesk | 600–700 | Page titles, section headers |
| Body | General Sans | 400–500 | Content, descriptions, form labels |
| Mono | system monospace | 400 | Timestamps, Principal IDs, audit hashes |

### Scale
- Display: `text-4xl` to `text-6xl` — page titles
- Heading: `text-2xl` to `text-3xl` — section headers
- Body: `text-base` to `text-lg` — primary content
- Label: `text-sm` bold uppercase — form labels, table headers, badges
- Caption: `text-xs` — metadata, timestamps

---

## Elevation & Depth

| Shadow | Value | Usage |
|--------|-------|-------|
| `shadow-subtle` | `0 1px 3px 0 oklch(0 0 0 / 0.08)` | Input fields, small badges |
| `shadow-card` | `0 2px 8px 0 oklch(0 0 0 / 0.12)` | Cards, panels, modals |
| `shadow-elevated` | `0 8px 16px 0 oklch(0 0 0 / 0.18)` | Floating toolbars, toasts |
| `shadow-glow` | `0 0 20px 0 oklch(0.52 0.22 169 / 0.25)` | Primary button hover, active nav |

### Strategy
- Flat by default — most surfaces sit at `z-0` with no shadow
- Cards and panels use `shadow-card` to separate from canvas
- Transient UI (toasts, popovers) use `shadow-elevated`
- Teal glow on primary interactive elements in active/focus states

---

## Structural Zones

| Zone | Background | Border | Purpose |
|------|------------|--------|----------|
| Canvas | `bg-background` | none | Root surface |
| Header | `bg-card` | `border-b` | Navigation, global actions |
| Sidebar | `bg-sidebar` | `border-r` | Persistent navigation |
| Content | `bg-background` | none | Primary workspace |
| Card/Panel | `bg-card` | `border-border` | Isolated content blocks |
| Modal | `bg-popover` | `border-border` | Overlays, forms |
| Toast | `bg-card` | `border-border` | Ephemeral feedback |

### Rules
- Every zone boundary must be visible
- Header and footer must contrast with content area
- Density: tables use `py-3` rows, data-heavy UI assumes seriousness

---

## Component Patterns

### Buttons
- **Primary**: `bg-primary text-primary-foreground` — verb-first labels
- **Secondary**: `bg-secondary text-secondary-foreground` — "Cancel", "Back"
- **Destructive**: `bg-destructive text-destructive-foreground` — irreversible actions
- **Ghost**: `hover:bg-accent hover:text-accent-foreground` — icon buttons, nav items

### Cards
- `bg-card border border-border shadow-card p-6 rounded-lg`
- Clickable: `hover:shadow-elevated transition-smooth`

### Tables
- Header: `bg-muted/50` with `text-label-sm`
- Rows: `border-b border-border hover:bg-muted/30`
- Sticky header: `sticky top-0 z-10`

### Badges
- **Status**: `bg-primary/10 text-primary border-primary/20`
- **Role**: `bg-secondary text-secondary-foreground`
- **Compliance**: `bg-accent/10 text-accent border-accent/20`

### Inputs
- Background: transparent
- Border: `border border-input`
- Focus: `ring-2 ring-ring`
- Error: `border-destructive` with `text-destructive` helper

---

## Motion

- Entrance: fade-in-up, `0.3s` ease-out
- Hover: smooth transition on buttons and cards
- Focus: instant `ring-2 ring-ring` (no animation)
- Loading: skeleton screens with `animate-pulse`
- Toast: slide from bottom-right, auto-dismiss `5s`

---

## Accessibility

- WCAG 2.1 AA contrast (4.5:1 normal, 3:1 large)
- Focus rings: visible `ring-2 ring-ring` on all interactive
- Keyboard navigation: full tab order, escape to close
- Screen readers: semantic HTML, `aria-label` on icon buttons
- Reduced motion: honor `prefers-reduced-motion`
- Touch targets: minimum `44px` on mobile

---

## Compliance-Grade Constraints

1. Every admin action shows timestamp and Principal ID
2. User roles visible at a glance
3. Deleted/suspended states visually distinct but preserved
4. Tenant boundaries visually reinforced
5. Empty states offer clear next steps
6. Errors explain what happened and what to do next
