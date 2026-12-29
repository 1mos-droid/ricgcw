# Frontend redesign + visitor privacy: shared brief

The user explicitly asked for a full frontend redesign done by several agents
in parallel, and for a privacy-first way of recording visitors. The GSD
workflow commands are not installed in this environment, so the work happens
directly under this brief, as on the earlier UI refinement.

## Hard rules for every agent

- **Production data.** The dev server (http://localhost:4000) talks to the
  real Firebase project. Never create, edit, approve or delete data through
  the UI or scripts. Browser use is for *looking* only. Never type or submit
  credentials. If a page needs sign-in and the tab is not signed in, skip the
  visual check.
- **Do not touch git state**: no commit, stash, checkout, reset or clean.
  There are uncommitted user changes (Login.jsx, Login.test.jsx,
  PasswordInput.jsx, RevealText.jsx, ContinuousTabs.jsx, design-system.css,
  .firebase/*). Preserve them; edit only the files you own.
- **Own only your files** (listed in your task). If you need a change in a
  file someone else owns, say so in your final report instead of editing it.
- **Preserve behaviour**: every Firestore read/write, service call, role
  check, route guard, validation, audit log and dual-custody rule stays
  intact unless your task says otherwise. Redesign is visual, structural and
  performance work, not a rewrite of business logic.
- **Verification you run**: `npx eslint <your files>` and
  `npx vitest run <related test files>`. Do **not** run `npm run build` or
  the full test suite (several agents share the machine; the lead runs those).
  Update tests that assert on copy/markup you deliberately changed; never
  delete a test to make it pass.
- Conventions from AGENTS.md: 2-space indent, single quotes, semicolons,
  default export for components, components under ~500 lines (split pages
  into `src/components/<domain>/` pieces), JSDoc on public utils.

## Design direction v2: "Sanctuary", a new identity (NOT a refinement)

The user rejected subtle refinement: "I asked you to redo the entire frontend.
Not little insignificant changes that no one would notice." Every screen must
look obviously, dramatically new. Do not preserve the old look (beige paper,
brass, Playfair serif, centred hero banners). Rebuild each screen's layout and
visual hierarchy from scratch; keep only its behaviour.

Reference quality bar: Linear, Vercel dashboard, Stripe dashboard, Arc. Modern,
crisp, confident SaaS, with warmth through colour, not ornament.

**Palette (tokens live in theme.jsx + CSS variables)**
- The owner rejected the original purple as looking like a generic template
  (December 2026). Colours now come from the church logo. No purple, violet or
  indigo anywhere, and greys lean green rather than blue.
- Light: app background `#F3F5F3` (shell), content canvas `#FFFFFF`, borders
  `#E3E7E3`, text `#101512` / secondary `#57605A` / tertiary `#848C87`.
- Dark (first-class, not an afterthought): shell `#0A0D0B`, canvas `#111412`,
  raised `#181C19`, borders `#272D29`, text `#F3F6F4` / `#A3ACA6`.
- Primary "Court green": `#0F6B43` (hover `#0B5434`, subtle bg `#E6F1EA`, dark-mode
  primary `#6DBB95`, dark subtle `#15291F`).
- Accent "Gold" for highlights, badges and celebratory moments only: `#F2B33D`.
- Semantic: success `#4A7F17`, warning `#D97706`, danger `#DC2626`, info
  `#0C6E9F`, each with a 10% tint background for chips.
- Chart series: Court green, Gold, `#1B86B8`, `#C2452F`, `#6B756F`.

**Type**: `Geist` (Google Fonts) for everything, `Geist Mono` for figures,
IDs and codes. No serif anywhere. Page title 26–30px/650, letter-spacing
-0.02em; KPI numbers 32–40px/600 tabular; section title 15px/600; body
14px; meta 12.5px secondary. Sentence case everywhere; no all-caps labels
except tiny 11px table headers.

**Shell**: the app sits on the grey shell background; a 240px sidebar
(collapsible to a 64px icon rail, state persisted) lives directly on the
shell, and the page content sits in a white rounded (14px) canvas panel with
a 1px border inset 8px from the window edges (Linear/Vercel style). Top of
canvas: breadcrumb + page actions; global search is a prominent command-bar
button in the sidebar header (Ctrl/Cmd+K). Mobile: no sidebar; iOS-style
large-title header that collapses on scroll; bottom tab bar with 4 tabs + a
centre raised primary action (Check-in), and a "More" sheet.

**Components**: radius 8 (inputs/buttons), 12 (cards), 14 (canvas), 16
(dialogs/sheets). Cards: 1px border, no shadow; hover lifts border colour
only. Buttons: solid Court green primary, white-with-border secondary, ghost
tertiary; 36px desktop / 44px touch. Inputs: 36–40px, subtle bg, Court green focus
ring. Chips: tinted pill with dot. Tables: no zebra, 44px rows, sticky
header, row hover, avatar+name primary cell, kebab row actions; card list
below md. Dialogs: centred 16px radius on desktop, bottom sheets on mobile.
Toasts bottom-right.

**Dashboards**: bento grid. KPI cards with big Geist Mono numbers, delta
chip, and a sparkline. Area/bar charts with a single gradient fill, no grid
clutter, custom tooltip. A "This Sunday" strip on the dashboard with live
attendance, visitors (anonymous counts) and giving.

**Icons**: `lucide-react` only, 18px, strokeWidth 1.75. Remove
`@mui/icons-material` from every file you touch.

**Motion**: 150–200ms, opacity/translate only; skeleton shimmer; no blocking
exit animations; honour reduced motion.

**Copy**: plain, warm, short. No "Official Portal", "Master Access",
"Cultivating the harvest", "System: healthy" filler.

## Shared primitives contract (implemented by the foundation agent)

Page agents code against this contract immediately, in parallel with its
implementation. Import from `src/components/page/<Name>` (default exports).

- `PageHeader({ title, description?, actions?, breadcrumbs?: [{label,to?}], meta?: node, tabs?: node })`
- `Section({ title?, description?, actions?, padding?: 'none'|'sm'|'md'|'lg' = 'md', children, sx? })` (bordered card)
- `Toolbar({ search?: { value, onChange(value), placeholder? }, filters?: node, actions?: node })`
- `StatCard({ label, value, delta?: number /* percent */, deltaLabel?, icon?: LucideComponent, footnote?, spark?: number[], loading?, tone?: 'default'|'brand'|'success'|'warning'|'danger', onClick? })`
- `EmptyState({ icon?: LucideComponent, title, description?, action?: node, compact? })`
- `DataList({ columns: [{ key, label, render?(row), align?: 'left'|'right'|'center', width?, hideBelow?: 'md'|'lg', mobile?: 'title'|'subtitle'|'meta'|'hidden' }], rows, getRowId?(row), loading?, onRowClick?(row), rowActions?(row) => node, empty?: node, dense? })` table on md+, card list below md
- `FormSection({ title, description?, columns?: 1|2 = 2, children })`
- `StatusChip({ tone: 'neutral'|'brand'|'success'|'warning'|'danger'|'info', label, dot? = true })`
- `UserAvatar` (existing atom) restyled: initials on tinted bg, sizes 24/32/40/56.
- `ResponsiveDialog({ open, onClose, title, description?, actions?, maxWidth?, children })` dialog on desktop, bottom sheet / full screen on mobile.

## Performance

- Route changes must be instant: no `AnimatePresence mode="wait"` delay.
- `xlsx` and `jspdf` are loaded with dynamic `import()` at the moment of
  export/import, never at module top level.
- Memoise derived lists; don't subscribe to the same collection twice on one
  page; unsubscribe listeners on unmount.
- Defer non-critical work (e.g. department sync) with `requestIdleCallback`
  or after first paint.

## Visitor privacy (owned by the visitor agent)

Ushers never type visitor names.

1. **Anonymous tally.** Each attendance record (`attendance/{date}_{service}`)
   may carry `visitors: { firstTime: number, returning: number }`. Staff
   adjust it with a stepper on the Attendance page; the public self check-in
   page offers "I'm visiting today" (first time or returning), which
   increments the counter by exactly 1 (`increment(1)`). No identity is
   stored.
2. **Opt-in connect card.** Visitors who *want* follow-up scan a QR and fill
   a short card on their own phone at `/welcome`. It goes to a separate
   collection, `visitor_connections`, never to `members` or
   `checkin_directory`. Fields: `firstName` (optional, first name only),
   `contact` (optional phone or email), `contactPreference`, `interests`
   (array from a fixed list), `prayerRequest` (optional), `visitType`
   (`first` | `returning`), `consent` (must be `true`), `status`
   (`new` on create), `createdAt`, `expiresAt` (createdAt + 90 days, for a
   Firestore TTL policy). Public may create only, with strict validation;
   staff read/update/delete.
3. **Follow-up inbox** for staff: list cards, mark followed up, delete.
4. **Membership type "Visitor" is removed** from Join and Add Member. Legacy
   member records whose `membershipType` is `Visitor` are excluded from the
   public `checkin_directory`.

## Polish pass: "Mac-level clean" on every device size

User request: "Now clean up the UI. Make it look incredible on all device
sizes and make it Mac-level clean." The v2 structure stays; this pass is
about restraint, rhythm and fit, as in macOS/iOS system apps (Settings,
Contacts, Calendar, Wallet).

Already fixed centrally by the lead, so don't redo it:
- Toolbar filters are compact pop-up buttons in one row (page.css).
- StatCard figures never wrap: they size to the card, and the sparkline moves
  under the figure on narrow cards.
- Figures use `--font-figures` (Geist with tabular digits), not mono.
- No guest-shell flash while auth loads.

Principles:
- **Less chrome.** Every border, background, label and button must earn its
  place. Prefer whitespace and type weight to boxes. Don't nest a card inside
  a card. Remove redundant helper text and duplicate titles.
- **One primary action per view.** Other actions are quiet (ghost or
  outlined) or go into a "⋯" menu. On phones, secondary actions always go into
  "⋯" (e.g. Import/Export).
- **Rhythm.** Use the 4/8 spacing scale consistently, and give every page the
  same header → toolbar → content gaps. Align edges to one grid; no ragged
  widths.
- **Phone (360–430px):** iOS-style grouped lists (inset rounded group, 44–56px
  rows, avatar + title + one secondary line + trailing value or chevron), no
  label/value stacks inside list rows, and no horizontal overflow at 360px.
  Sticky bottom actions sit above the tab bar. Text is never smaller than
  12px. Buttons in a row must not clip icons or labels; if they don't fit,
  collapse to icon buttons with aria-labels or a "⋯" menu.
- **Tablet (600–1024px):** use the width. Two columns where it helps, not a
  stretched phone layout, and not a squeezed desktop layout.
- **Desktop (1280–1920px):** content max-width as specified. KPIs in an even
  grid, so no lone orphan card in a row.
- **Numbers:** money is formatted consistently (`GHC 1,234.50`; compact
  `GHC 81.9k` only inside small KPI tiles, with the full value in a title
  attribute). Empty values show "—", never "0/0" or "NaN".
- **Empty, loading and error states** look intentional: a skeleton that
  matches the final layout, and a short friendly empty state.
- **Motion:** subtle; nothing bounces.
- **Dark mode** must look as considered as light mode.
