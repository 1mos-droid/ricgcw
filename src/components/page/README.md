# Page primitives (Sanctuary v2)

Every page is built from these. Import each from its own file (default export):

```jsx
import PageHeader from '../components/page/PageHeader';
import Section from '../components/page/Section';
import Toolbar from '../components/page/Toolbar';
import StatCard from '../components/page/StatCard';
import EmptyState from '../components/page/EmptyState';
import DataList from '../components/page/DataList';
import FormSection from '../components/page/FormSection';
import StatusChip from '../components/page/StatusChip';
import ResponsiveDialog from '../components/page/ResponsiveDialog';
import UserAvatar from '../components/atoms/UserAvatar';
```

Pages render inside the shell's white canvas panel, which already provides the
page gutter and max width (1280px). Do not add outer padding, a background,
or a second page title. Icons: `lucide-react`, 18px, `strokeWidth={1.75}`.

Typical anatomy:

```jsx
<>
  <PageHeader title="Members" description="Everyone in the registry." actions={<Button variant="contained">Add member</Button>} />
  <Toolbar search={{ value: q, onChange: setQ, placeholder: 'Search members' }} filters={<BranchSelect />} />
  <Section padding="none">
    <DataList columns={columns} rows={rows} loading={loading} onRowClick={open} />
  </Section>
</>
```

Buttons come from MUI and are themed: `variant="contained"` = Court green primary
(one per view), `variant="outlined"` = white secondary, `variant="text"` =
ghost. 36px on desktop, 44px on touch automatically.

---

## PageHeader

| prop | type | notes |
|---|---|---|
| `title` | node, required | Rendered as the page's only `<h1>` (28px/650; 30px bold on mobile, iOS large-title style). |
| `description` | node | One line, secondary text. |
| `actions` | node | Right-aligned on md+, wraps under the title below md (buttons stretch on phones). |
| `breadcrumbs` | `[{ label, to? }]` | Last crumb is the current page. Hidden below md. |
| `meta` | node | Inline after the title, e.g. `<StatusChip tone="success" label="Live" />`. |
| `tabs` | node | A MUI `<Tabs>` row under the header with a hairline. |
| `sx`, `className` | | Passed to the root. |

```jsx
<PageHeader
  title="Treasury"
  description="Contributions, expenses and deposits."
  breadcrumbs={[{ label: 'Finance', to: '/financials' }, { label: 'Treasury' }]}
  meta={<StatusChip tone="warning" label="2 awaiting approval" />}
  actions={<><Button variant="outlined">Export</Button><Button variant="contained">Record gift</Button></>}
  tabs={<Tabs value={tab} onChange={(_, v) => setTab(v)}><Tab label="Overview" /><Tab label="Ledger" /></Tabs>}
/>
```

## Section

Bordered white card (12px radius, no shadow).

| prop | type | notes |
|---|---|---|
| `title` | node | 15px/600 heading (`<h2>`). |
| `description` | node | 13px secondary line under the title. |
| `actions` | node | Top-right (small buttons, icon buttons, a select). |
| `padding` | `'none' \| 'sm' \| 'md' \| 'lg'` = `'md'` | `none` = flush body with a divider under the header: use it for `DataList`, lists, charts that bleed to the edge. |
| `children` | node | Body. |
| `sx`, `className`, `id`, `component` | | Root is a MUI `Box` (`component="section"` by default). |

```jsx
<Section title="Recent gifts" actions={<Button size="small">View all</Button>} padding="none">
  <DataList columns={cols} rows={gifts} dense />
</Section>
```

Bento layouts: put Sections/StatCards in a CSS grid, e.g.
`<Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', md: 'repeat(12, 1fr)' } }}>` and give children `sx={{ gridColumn: { md: 'span 8' } }}`.

## Toolbar

| prop | type | notes |
|---|---|---|
| `search` | `{ value, onChange(value: string), placeholder? }` | `onChange` gets the **string**, not the event. Includes a clear button. Debounce in the page if filtering is expensive (`useDeferredValue` works well). |
| `filters` | node | Selects / chips. Wrap on desktop, horizontal scroll row on phones. Use `size="small"` MUI Selects; they are sized to 36px here. |
| `actions` | node | Pushed to the right (full-width row on phones). |
| `children` | node | Extra items placed between filters and actions. |

```jsx
<Toolbar
  search={{ value: query, onChange: setQuery, placeholder: 'Search by name or phone' }}
  filters={<Select size="small" value={branch} onChange={(e) => setBranch(e.target.value)}>…</Select>}
  actions={<Button variant="outlined" startIcon={<Download size={16} />}>Export</Button>}
/>
```

## StatCard

| prop | type | notes |
|---|---|---|
| `label` | node, required | e.g. "Members". |
| `value` | node | Big Geist Mono number (34px). Pre-format it (`'GH₵ 12,400'`, `'1,204'`). `—` when null. |
| `delta` | number | Percent change: `12.5` renders `+12.5%` in a green chip, negative red, `0` neutral. |
| `invertDelta` | bool | When down is good (expenses). |
| `deltaLabel` | node | e.g. "vs last month". |
| `icon` | lucide component | e.g. `icon={Users}` (component, not element; an element also works). |
| `footnote` | node | Extra meta text in the footer row. |
| `spark` | `number[]` | Draws a sparkline (≥ 2 points). |
| `loading` | bool | Skeleton in place of value/footer. |
| `tone` | `'default' \| 'brand' \| 'success' \| 'warning' \| 'danger'` | Tints the icon tile and sparkline. |
| `onClick` | fn | Renders the card as a `<button>` with hover border. |

```jsx
<StatCard label="Attendance" value="1,204" delta={8.2} deltaLabel="vs last Sunday" icon={Users} tone="brand" spark={[820, 910, 1010, 980, 1204]} />
```

## EmptyState

| prop | type | notes |
|---|---|---|
| `icon` | lucide component | Defaults to `Inbox`. Shown in a green-tinted tile. |
| `title` | node, required | Short, plain. |
| `description` | node | One line. |
| `action` | node | e.g. `<Button variant="contained">Add member</Button>`. |
| `compact` | bool | Less padding, for use inside a Section or small card. |

```jsx
<EmptyState icon={CalendarDays} title="No events yet" description="Plan your first gathering." action={<Button variant="contained" onClick={create}>New event</Button>} />
```

The older `components/molecules/EmptyState` (props `actionLabel`, `onAction`) still works and renders this.

## DataList

Table on md+ (sticky 11px uppercase header, 44px rows, hover, no zebra), stacked card list below md.

| prop | type | notes |
|---|---|---|
| `columns` | `Column[]` | See below. |
| `rows` | array | |
| `getRowId` | `(row) => key` | Default `row => row.id`. |
| `loading` | bool | Skeleton rows. |
| `onRowClick` | `(row) => void` | Rows become focusable buttons (Enter/Space). |
| `rowActions` | `(row) => node` | Last cell / card side; clicks inside don't trigger `onRowClick`. Use a kebab `IconButton` (`MoreHorizontal`) + `Menu`. |
| `empty` | node | Shown when `rows` is empty and not loading (default: a compact EmptyState). |
| `dense` | bool | 36px rows. |
| `pageSize` | number = 100 | Rows rendered before a "Show more" button; `0` renders all. |
| `ariaLabel` | string | Table / list label. |

Column: `{ key, label, render?(row), align?: 'left'|'right'|'center', width?, hideBelow?: 'md'|'lg', mobile?: 'title'|'subtitle'|'meta'|'hidden' }`

- `render(row)` receives the **row** (not the value). Without it, `row[key]` is shown.
- Right-align numbers (`align: 'right'`) and wrap them in `<span className="mono">` for Geist Mono.
- `hideBelow: 'lg'` hides the column on narrower desktops; mobile placement is controlled by `mobile`.
- Mobile default: first column = `title`, others = `meta` (shown as "Label value" pairs).

```jsx
const columns = [
  { key: 'name', label: 'Name', render: (m) => (
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
        <UserAvatar name={m.name} size={32} />
        <span>{m.name}</span>
      </Box>) },
  { key: 'phone', label: 'Phone', mobile: 'subtitle', hideBelow: 'lg' },
  { key: 'status', label: 'Status', render: (m) => <StatusChip tone={m.active ? 'success' : 'neutral'} label={m.active ? 'Active' : 'Inactive'} /> },
  { key: 'giving', label: 'Giving', align: 'right', render: (m) => <span className="mono">{fmt(m.giving)}</span> },
];
<Section padding="none">
  <DataList columns={columns} rows={members} loading={loading} onRowClick={(m) => setSelected(m)} rowActions={(m) => <RowMenu member={m} />} />
</Section>
```

## FormSection

| prop | type | notes |
|---|---|---|
| `title` | node, required | 15px/600. |
| `description` | node | |
| `columns` | `1 \| 2` = `2` | Always 1 column on phones. |
| `children` | fields | Each child is a grid cell. Span both columns with `className="pg-span-full"` or `sx={{ gridColumn: '1 / -1' }}` (works on `TextField`). |

Consecutive FormSections are separated by a hairline. Put the submit row after
them: `<Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1, mt: 3 }}>` with the primary button last (use `ResponsiveDialog` `actions` inside dialogs).

```jsx
<FormSection title="Personal details" description="Only staff can see these.">
  <TextField label="First name" />
  <TextField label="Last name" />
  <TextField label="Address" sx={{ gridColumn: '1 / -1' }} />
</FormSection>
```

## StatusChip

`StatusChip({ tone = 'neutral', label, dot = true, icon?, title? })`
tones: `'neutral' | 'brand' | 'success' | 'warning' | 'danger' | 'info' | 'gold'` (gold = celebratory only).
Tinted 22px pill with a dot; `icon` (lucide component) replaces the dot.

```jsx
<StatusChip tone="success" label="Approved" />
<StatusChip tone="warning" label="Needs second signature" />
```

## ResponsiveDialog

Centred 16px-radius dialog on sm+; bottom sheet with a grabber on phones.

| prop | type | notes |
|---|---|---|
| `open`, `onClose` | | |
| `title` | node | |
| `description` | node | |
| `actions` | node | Footer buttons, primary **last**. Full-width on the sheet. |
| `maxWidth` | `'xs' \| 'sm' \| 'md' \| 'lg'` = `'sm'` | Desktop width. |
| `fullScreenOnMobile` | bool | Taller sheet (92dvh) for long forms. |
| `disableClose` | bool | Hides the X and ignores backdrop/Escape (e.g. while saving). |
| `PaperProps` | object | Forwarded to the Dialog/Drawer paper. |
| `children` | node | Scrollable body. |

```jsx
<ResponsiveDialog open={open} onClose={close} title="Record a gift" description="Gifts post to the ledger after approval."
  actions={<><Button onClick={close}>Cancel</Button><Button variant="contained" onClick={save}>Save gift</Button></>}>
  <FormSection title="Gift" columns={2}>…</FormSection>
</ResponsiveDialog>
```

## UserAvatar (atom)

`UserAvatar({ name, src?, size = 32 })` initials on a deterministic tinted background. Sizes 24 / 32 / 40 / 56.

## Tokens you can use in `sx` / CSS

CSS variables (light + dark aware): `--bg-canvas`, `--bg-subtle`, `--bg-hover`,
`--border-color`, `--border-strong`, `--text-primary`, `--text-secondary`,
`--text-tertiary`, `--color-primary`, `--color-primary-soft`,
`--color-primary-soft-text`, `--color-gold`, `--color-{success|warning|error|info}`
(+ `-soft`, `-text`), `--chart-1..5`, `--font-mono`, `--radius-sm|md|lg`.
Utility classes: `.mono` (Geist Mono tabular figures), `.shimmer`, `.visually-hidden`, `.kbd`.
MUI palette: `primary` (Court green), `secondary` (neutral ink), `gold`, `success`,
`warning`, `error`, `info`; each palette colour also has `.soft` / `.softText`.
Chart series colours: `theme.palette.chart` (array of 5).
