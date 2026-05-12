# Headless Date Picker

A Vue 3 date picker written in pure TypeScript using the **Temporal API**.

## Architecture

```
src/
├── engine/                    # Pure TS, zero framework dependencies
│   ├── CalendarEngine.ts      # Class that owns calendar state
│   ├── types.ts               # Public interfaces (ICalendarEngine, …)
│   └── index.ts               # Barrel export for engine module
├── composables/
│   └── useCalendarEngine.ts   # Bridges the engine into Vue reactivity
├── components/
│   └── DatePicker.vue         # UI wrapper (input + popover)
├── styles/
│   └── design.css             # CSS custom properties (design tokens)
├── App.vue                    # Root component
├── main.ts                    # Application entry point
└── shims-vue.d.ts             # TypeScript declarations for .vue files
```

## Technical Notes

### State Management between Engine and Component

The **engine is the single source of truth** for all calendar logic:

- It holds the displayed `cursor` (year/month) and the `selected` date.
- It exposes a `getState()` snapshot containing the current month, the
  selected ISO date and a precomputed `weeks` grid of `CalendarDay` objects.
- It implements an observer pattern via `subscribe(listener)`.

The Vue layer never re-implements calendar math. The
`useCalendarEngine` composable creates an instance, mirrors its
state into a `ref`, and re-emits engine methods. The `DatePicker.vue`
component reads `state.value` and dispatches mutations by calling
`engine.goToNextMonth()`, `engine.selectDate(iso)`, etc.

### Notes on Temporal API Usage

The engine uses [`Temporal.PlainDate`](https://tc39.es/proposal-temporal/docs/plaindate.html)
(via `@js-temporal/polyfill`) for **every** date operation. Compared with
the legacy `Date` object, Temporal offers:

- **Immutability** — `add({ months: 1 })` returns a new instance, removing
  an entire class of mutation bugs.
- **Calendar-day semantics without time-zones** — `PlainDate` represents
  a wall-clock date with no hidden UTC offset, which is exactly what a
  date picker needs.
- **Human-friendly indexing** — months are `1..12`, weekdays are `1..7`,
  matching ISO 8601 conventions instead of `Date`'s `0..11`.
- **Built-in helpers** — `daysInMonth`, `dayOfWeek`, `with({ day: 1 })`,
  `subtract({ days: n })` make grid construction concise and obviously
  correct.

The polyfill is the only runtime dependency outside of Vue itself; no
third-party date libraries (Moment, Day.js, date-fns) are used.

## Getting started

Requirements: Node.js 18+.

```bash
npm install
npm run dev          # start the Vite dev server
npm run build        # type-check and build for production
```

