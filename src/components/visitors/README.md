# Visitor components

Visitors are counted, never named. Nothing here writes to `members` or
`checkin_directory`.

- **Anonymous tally:** `attendance/{YYYY-MM-DD}_{branch}.visitors = { firstTime, returning }`
  (numbers). Staff change it with `VisitorTally`. The public `/checkin` page
  adds exactly 1 through "I am visiting today".
- **Opt-in connect cards:** `visitor_connections`, created by visitors at the
  public `/welcome` page. Staff read them, mark them followed up and delete
  them in `VisitorFollowUpInbox`. Each card has `expiresAt` (about 90 days).
  A TTL policy on `visitor_connections.expiresAt` must be enabled (Firebase
  console > Firestore > Time-to-live, or deploy the field override in
  `firestore.indexes.json`).

Services: `src/services/attendanceService.js` (tally) and
`src/services/visitorService.js` (cards).

## `VisitorTally`

Two big tiles (first-time, returning) with 56px minus/plus buttons for one
attendance record. Taps show at once and are saved one after another, so an
usher can tap quickly. Saves through `adjustVisitorTally` (transaction, clamps at 0, creates
the record with the usual id when missing).

| Prop | Type | Notes |
| --- | --- | --- |
| `recordId` | `string \| null` | `{YYYY-MM-DD}_{branch}`, same id the Attendance page saves under: `` `${selectedDate}_${branch \|\| 'All'}` ``. `null` disables the stepper. |
| `visitors` | `{ firstTime?, returning? }` | The record's current `visitors` field. Missing counts read as 0. |
| `onChange` | `(visitors) => void` | Optional. Called with the saved counts; use it to update the record in page state. |
| `onError` | `(message) => void` | Optional, e.g. `showNotification(msg, 'error')`. Without it the error shows inline. |
| `disabled` | `boolean` | Optional. |
| `hideHeading` | `boolean` | Optional. Leaves out the "Visitors" title row. |

```jsx
<VisitorTally
  recordId={`${selectedDate}_${selectedBranch || 'All'}`}
  visitors={currentRecord?.visitors}
  onChange={(visitors) => patchRecordInState(recordId, { visitors })}
  onError={(msg) => showNotification(msg, 'error')}
/>
```

## `VisitorFollowUpInbox`

Staff list of connect cards, newest first, with New / Done / All filters,
"Mark followed up" and delete (asks first through `ConfirmationDialog`). It
loads its own data with `listConnectCards()`. Staff only: the rules deny the
read for anyone else.

| Prop | Type | Notes |
| --- | --- | --- |
| `staffEmail` | `string` | Saved as `followedUpBy`. Pass `user.email` from `useAuth()`. |
| `onNotify` | `(message, severity) => void` | Optional. Pass `showNotification` from `useWorkspace()`. |

## `WelcomeQrCard`

QR code for `${window.location.origin}/welcome`, with copy-link and
download-PNG buttons. Flat paper card, 12px radius.

| Prop | Type | Default |
| --- | --- | --- |
| `size` | `number` | `200` |
| `title` | `string` | `'Visitor connect card'` |
| `description` | `string` | One line saying no member record is created. |
| `showActions` | `boolean` | `true` |
| `variant` | `'card' \| 'plain'` | `'card'`; `plain` drops the border (inside dialogs). |

## Totals for dashboards and reports

```js
import { getVisitorTotals, getVisitorCounts } from '../../services/attendanceService';
getVisitorTotals(records); // { firstTime, returning, total }
getVisitorCounts(record);  // { firstTime, returning } for one record
```
