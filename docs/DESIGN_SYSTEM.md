# Team Aura Design System (`static/style.css`)

**Owner:** Roshani — Track PS-3 (*The Unproven Talent*), CodeBharat 2026, Team ID `CB26-020`  
**Goals:** Trustworthy, explainable, blind-first UI that runs smoothly on low-end phones (360 px+) and patchy networks with **zero external CDNs**.

---

## 1. Design Principles
1. **No external dependencies:** Pure CSS custom properties, system font stack, inline SVG only where needed.
2. **Evidence & explanation first:** Every badge, match bar, and status chip supports a short human-readable "why" line.
3. **Calm, non-accusatory status language:** Never use words like "cheating" or "fake". Always use the four PRD statuses:
   - `Verified` → green (`--verified`)
   - `Provisional` → amber (`--provisional`)
   - `Needs live verification` → info blue (`--live`)
   - `Invalid` → red (`--invalid`)
4. **Mobile-first at 360 px:** Single-column default grids, `40px` minimum touch targets, horizontally scrollable tab bars and tables.
5. **Blind by default:** Candidate views display aliases (e.g. `aura-dev-042`) — never names, colleges, marks, gender, country, or language in scoring or ranking cards.

## 2. Color Tokens
| Token | Hex | Usage |
| :--- | :--- | :--- |
| `--bg` | `#f4f5f7` | Page canvas |
| `--surface` | `#ffffff` | Cards, topbar, modals |
| `--surface-muted` | `#f8f9fb` | KPI tiles, secondary panels |
| `--surface-tint` | `#eef5fc` | Blind-mode & info notices |
| `--border` | `#d9dde3` | Hairline card & table dividers |
| `--text` | `#181a1f` | Primary high-contrast ink |
| `--text-muted` | `#59606d` | Secondary descriptions & labels |
| `--primary` | `#0a66c2` | Primary CTAs, active tabs, trust accents |
| `--verified` | `#137333` | `Verified` status, high match (>= 80%) |
| `--provisional` | `#9a5b00` | `Provisional` status, mid match (50–79%) |
| `--live` | `#174ea6` | `Needs live verification` status |
| `--invalid` | `#b3261e` | `Invalid` status, missing skill gaps (< 50%) |

## 3. Core Components
- **Layout:** `.container`, `.grid`, `.grid-2`, `.grid-3`, `.grid-4`, `.grid-sidebar`
- **Navigation:** `.topbar`, `.brand`, `.nav`, `.tabs` / `.tab-btn`
- **Cards & Metrics:** `.card`, `.card-muted`, `.card-interactive`, `.kpi`
- **Actions:** `.btn`, `.btn-primary`, `.btn-success`, `.btn-danger`, `.btn-sm`
- **Status Badges:** `.badge-verified`, `.badge-provisional`, `.badge-live`, `.badge-invalid`, `.badge-primary`
- **Skills & Match:** `.skill-tag`, `.skill-level`, `.meter` / `.meter-fill.{high,mid,low}`
- **Notices:** `.notice`, `.notice-verified`, `.notice-provisional`, `.notice-invalid`
- **Overlays:** `.modal-backdrop` / `.modal`, `.toast`

## 4. Usage
Include once per HTML page:
```html
<link rel="stylesheet" href="/static/style.css" />
```
For nested pages like `/static/industry/index.html`, use a relative path (`../style.css`) so pages work both over HTTP and directly from disk.
