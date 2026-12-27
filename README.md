# Kirana Primitives

Headless components for React, Vue, Svelte, Solid and Angular, and as custom elements where there
is no framework: one framework-free core that holds every behaviour, and a thin adapter per
framework that renders it in that framework's idiom.

> **Status: before 1.0.** On npm as `@kirana-ui/*`, one version for every package. The API may still
> change between versions.

[Documentation](https://ui.kirana.style/docs/primitives) · [Get started](https://ui.kirana.style/docs/primitives/installation) ·
[Changelog](CHANGELOG.md)

Install the package for your framework, which brings the core with it:

```bash
npm install @kirana-ui/react
```

| Package              | For                           |
| -------------------- | ----------------------------- |
| `@kirana-ui/react`   | React 18 or 19                |
| `@kirana-ui/vue`     | Vue 3.5 or later              |
| `@kirana-ui/svelte`  | Svelte 5.29 or later          |
| `@kirana-ui/solid`   | Solid 2                       |
| `@kirana-ui/angular` | Angular 20 or later           |
| `@kirana-ui/web`     | no framework: custom elements |

## Components

Sixty-five, the same on every adapter:

| Kind             | Components                                                                                                                                                                 |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Popups           | Alert Dialog, Context Menu, Dialog, Drawer, Hover Card, Menu, Menubar, Navigation Menu, Popover, Toast, Tooltip, Tour, Trigger Menu (the `@` and `/` list of a text field) |
| Choosing         | Autocomplete, Checkbox, Checkbox Group, Combobox, Command, Listbox, Radio Group, Rating, Segmented Control, Select, Slider, Switch, Toggle, Toggle Group                   |
| Text and numbers | Autosize (a text area that grows), Editable, Input, Number Field, One-Time Code (`Otp`), Password Input, Tags Input                                                        |
| Dates and times  | Calendar, Date Field, Date Picker, Month Picker, Time Field, Year Picker                                                                                                   |
| Forms            | Button, Color Picker, Field, Fieldset, File Upload, Form, Label                                                                                                            |
| Lists and data   | Data Grid, Message Scroller, Pagination, Sortable List, Tree                                                                                                               |
| Layout           | Accordion, Carousel, Collapsible, Resizable, Scroll Area, Separator, Steps, Tabs, Toolbar                                                                                  |
| Showing          | Avatar, Meter, Progress, QR Code                                                                                                                                           |

A Direction provider says the reading direction where no page can be asked.

## What it is

- **The same on every framework.** One set of scenarios runs on every adapter in a real browser,
  and the DOM of every state is compared across them: the same attributes, the same variables,
  the same elements.
- **No styles, no lock-in.** Every state is a data attribute (`data-open`, `data-highlighted`,
  `data-starting-style`), every measure a CSS variable (`--anchor-width`,
  `--collapsible-panel-height`). Style it with plain CSS, Tailwind, Kirana or anything else. The
  vocabulary follows Base UI's, and is published as data (`@kirana-ui/vocabulary`).
- **Motion is CSS.** A panel or popup enters from its `data-starting-style` and leaves through its
  `data-ending-style`, so a design animates with transitions that reverse mid-flight. A closed
  panel leaves the page.
- **Forms work as forms.** A checkbox, a switch and a radio hold a hidden native input: a form
  submits it and a `<label>` reaches it, with no extra wiring. A form's `reset` takes every
  control back to the value it began with, a `<fieldset disabled>` disables what is inside it,
  and `form="id"` puts a control in a form it is not inside, as each does for a native control.
  A read-only control keeps its focus and its place in the form, and takes no change; a
  checkbox group holds its boxes' values, with a parent box that checks them all.
- **Faults are held out by checks, not by care.** Every state of every component, on every
  framework, is read for the faults this library and others have had: a state written as
  `="false"`, a reference to an id that is not in the page, an id used twice, an attribute the
  vocabulary does not name. What each one cost is in [docs/pitfalls.md](docs/pitfalls.md).
- **Yours to build on.** What the components are made from is public
  (`@kirana-ui/core/authoring`, and each adapter's `runtime` entry; Angular's are in its one
  entry): presence, popups, placement,
  lists, roving focus, forms. [docs/authoring.md](docs/authoring.md) builds a component with
  them end to end, and its example is one of the tests.
- **Written down for models too.** Each adapter ships an `llms.txt`: every component, each
  part with the element it draws and its own props, every attribute and CSS variable, the
  types the props name, and everything else the package exports, generated from the adapter's
  own source and checked against it (every import it writes resolves in the package's
  `exports`). The core ships one of its own, for a framework with no adapter: how a controller
  is driven by hand, and what makes each component. Each adapter also ships a skill for an agent
  (`skills/kirana-ui-primitives`).
- **One package is enough.** An adapter's `./agent` and `./testing` entries are the core's, so
  an application imports nothing from a package it did not install. The vocabulary's data
  and typed selectors are their own package (`@kirana-ui/vocabulary`).
- **An agent can use what you build.** `@kirana-ui/<framework>/agent` is a bridge: it lists a
  page's components (what each is, is called, holds and can be asked to do) and asks through
  each component's own handlers, so its change callback runs with `details.source ===
  "agent"` and may refuse. It reads what every part writes on its element, so one bridge
  serves every adapter. `allow` (a policy), `data-agent-confirm` with `confirm` (a person's
  answer, which no policy stands in for), `data-agent-hidden` and
  `data-agent-secret` say what an agent may do and see; `registerTools` gives it to a
  browser's own agent (WebMCP) where there is one. `history()`, `undo()` and `redo()` keep
  what an agent changed, and take it back through the same handlers.
- **Its checks are yours.** `@kirana-ui/<framework>/testing` reads a page for the faults every
  component here is held out of, writes it as text two frameworks can be compared by, and
  waits for motion to end: for a design system built on these, or a component of your own.
- **Right to left without setup.** Arrow keys and a slider follow the `dir` the element is laid
  out in, and a popup moved to the end of the page keeps the direction of its trigger. A
  Direction provider states it where no page can be asked, on a server.
- **With no framework too.** `@kirana-ui/web` is every component as a custom element. The
  element (`<kui-dialog>`) holds the component and draws nothing; its parts are the page's
  own elements (`<button kui-part="trigger">`), with no shadow root, so the page is the page
  the other adapters draw. A list the component draws (a calendar's weeks, a toast for each
  message) is written once as a `<template kui-each="weeks">` and stamped for each entry.
  The conformance run plays them, and compares their DOM with the frameworks' state by state,
  in every scenario but these: a part drawn as another element (`composition`), a design
  system's own parts (`design`), the direction provider (`direction`), handles read from
  another component (`handles`), virtualized lists (`virtual`, `command-virtual`), a portal's container
  (`container`), and the second page (`ids`, `open-popup`, `late`). `WEB` in
  `tests/conformance/run.ts` lists what they play.
- **Small.** The core has one dependency (`@floating-ui/dom`), and the calendar, the month
  picker and the year picker a second of their own (`@internationalized/date`): a page that
  draws none of them carries none of it.
- **Renders on a server.** A controller touches no DOM until its element exists, so the page a
  server sends is the page at rest, and hydration finds nothing to correct (tested on all five).
  Ids nobody gave are the same on the server and in the browser, and a popup that is open from
  the start appears once the page is in the browser.

## Layout

| Path                                                  | Holds                                                                                                                                                                                                                                           |
| ----------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `packages/core`                                       | `@kirana-ui/core`: reactivity, services (presence, the popup layer over layers, focus, scroll lock and position, hover, roving focus, list navigation, typeahead, form control), a controller per component, the vocabulary, a plain-DOM binder |
| `packages/react`, `vue`, `svelte`, `solid`, `angular` | the adapters: a signal bridge, the framework's composition, a few lines per part                                                                                                                                                                |
| `packages/web`                                        | `@kirana-ui/web`: every component as a custom element whose parts are the page's own elements                                                                                                                                                   |
| `packages/vocabulary`                                 | `@kirana-ui/vocabulary`: every part's place, states and CSS variables as data and as typed selector keys, generated from the core ([REFERENCE.md](packages/vocabulary/REFERENCE.md))                                                            |
| `fixtures/<adapter>`                                  | the page every adapter draws, element for element, the same page rendered on a server and hydrated, and a bench page; `fixtures/shared/styles.css` styles them all with plain CSS                                                               |
| `tests/conformance`                                   | the scenarios and the cross-adapter comparison                                                                                                                                                                                                  |
| `docs/pitfalls.md`                                    | what cost debugging time, and the check that now holds each one out                                                                                                                                                                             |
| `docs/authoring.md`                                   | how a component is built, with one built end to end from the public services                                                                                                                                                                    |
| `packages/*/llms.txt`                                 | each adapter and the core for a model to read: generated from the package's own source (`bun scripts/llms.ts`, `scripts/reference.ts`), and held current and to its rules by `vp run llms`                                                      |
| `tests/core`                                          | the core's services on their own, with no framework, in a browser                                                                                                                                                                               |
| `bench`, `scripts/budgets.ts`, `budgets.json`         | mount time, memory and interaction; gzip per component                                                                                                                                                                                          |

## How a component is built

```ts
import { createCollapsible } from "@kirana-ui/core/collapsible"

const collapsible = createCollapsible(props) // props: a signal of the caller's props
collapsible.open // a signal
collapsible.trigger.props // a signal of what goes on the element: attributes and handlers
collapsible.panel.attach(el) // DOM work for the element; returns the cleanup
```

An adapter reads `props` into its framework and calls `attach` when the element exists:

```tsx
// React: import { Collapsible } from "@kirana-ui/react/collapsible"
<Collapsible.Root>
  <Collapsible.Trigger>Details</Collapsible.Trigger>
  <Collapsible.Panel className="panel">…</Collapsible.Panel>
</Collapsible.Root>
```

```vue
<!-- Vue: import { Collapsible } from "@kirana-ui/vue/collapsible" -->
<Collapsible.Root>
  <Collapsible.Trigger>Details</Collapsible.Trigger>
  <Collapsible.Panel class="panel">…</Collapsible.Panel>
</Collapsible.Root>
```

```svelte
<!-- Svelte: import { Collapsible } from "@kirana-ui/svelte/collapsible" -->
<Collapsible.Root>
  <Collapsible.Trigger>Details</Collapsible.Trigger>
  <Collapsible.Panel class="panel">…</Collapsible.Panel>
</Collapsible.Root>
```

```html
<!-- Angular: KpCollapsible, KpCollapsibleTrigger and KpCollapsiblePanel from "@kirana-ui/angular" -->
<div kpCollapsible>
  <button kpCollapsibleTrigger>Details</button>
  <div *kpCollapsiblePanel class="panel">…</div>
</div>
```

A part renders as the caller's own element in each framework's idiom, and its attributes still
win: `render` on React and Solid, `as-child` on Vue, a `child` snippet on Svelte, and on Angular
the directive simply sits on the caller's element. A caller's handler runs first and can call
`event.preventKiranaHandler()` to keep the part's own out of that event.

Where the part draws the caller's element itself (React's `render` element, Vue's `as-child`)
there are three layers of props, lowest first: what was handed to the part, the element's own,
the part's. A higher layer wins an attribute, classes join, styles are merged property by
property, and every handler runs, lowest first. Where the caller draws it (Solid's `render`,
Svelte's `child`) it spreads the part's props on its element and decides the rest. Either way
the caller can read the part's state, taken from its `data-*` attributes (`state.open`,
`state.side`; a carousel's root adds where it is, `state.index` and `state.count`): the second
argument of `render`, `{ props, state }` in a `child` snippet, `v-slot="{ state }"` in Vue. A
design system's own element gets the same composition from `@kirana-ui/react/use-render`
(`useRender`, `mergeProps`), `@kirana-ui/vue/primitive` (`Primitive`), and
`@kirana-ui/svelte/primitive` and `@kirana-ui/solid/primitive` (`Primitive`, `mergeProps`);
each adapter's `llms.txt` states the rule in full.

Many roots can also be moved from outside their parts: a dialog opened by a key of the page's, a
carousel sent to a slide, a resizable panel collapsed. Such a root takes `actionsRef`, an object
whose `current` it fills, while it is in the page, with its actions (`open`, `goTo`,
`collapse` …) and with its state, which a caller reads (`state()`) and follows (`subscribe()`).
Each adapter's `llms.txt` says which roots take one.

What a part keeps in its element goes with it to the caller's: a control's hidden input,
and the text a part writes (a meter's value, a select's chosen label). React's and Vue's
parts put both in the element asked for; Solid hands them as `props().children`; a Svelte
`child` snippet is given them to render inside its element (`{ props, state, input }`,
`{ props, state, text }`).

Every part is typed: its element's attributes and events (a handler's event is a
`PartEvent`, with `preventKiranaHandler()`), its own props, the type of its value from what
the caller passed (`useState("bottom")` with `onValueChange={setPosition}`; a slider tells a
number where it was given a number and a list for a range), and its state where the caller
is handed it. Each part's props are a named export of its entry
(`import type { TriggerProps } from "@kirana-ui/react/dialog"`).

```css
.panel {
  overflow: hidden;
  height: var(--collapsible-panel-height);
  transition: height 150ms ease-out;
}
.panel[data-starting-style],
.panel[data-ending-style] {
  height: 0;
}
```

## Commands

The toolchain is Vite+ (`vp`) with Bun as the package manager.

```bash
vp install            # first, and after bun.lock changes
vp run check          # format, lint with types, type check; warnings fail
vp run types          # Vue's and Svelte's templates: vue-tsc and svelte-check
vp run test           # what needs no browser: the core's reactivity, the types, each adapter on a server
vp run browser        # the core's services with no framework, and the Solid, Vue, Svelte and Angular adapters, in Chromium and Firefox (BROWSERS=… for others)
vp run vocabulary     # packages/vocabulary from the core's part definitions
vp run build          # each adapter's fixture, with its server-rendered page
vp run build:vue      # one adapter's fixture (react, vue, svelte, solid, angular, web)
vp run conformance    # the scenarios on every adapter (Chromium), the DOM compared across them
bun tests/conformance/run.ts --browser firefox   # or chromium,firefox,webkit: once in each
vp run bench          # mount, memory, interaction against Base UI, Ark UI and ng-primitives
vp run budgets        # gzip per component, against the limits in budgets.json
vp run parity         # every adapter exports the same components, parts, part props and entries
vp run llms           # each adapter's and the core's llms.txt is current and keeps its rules (bun scripts/llms.ts writes it)
vp run rehearse       # the release path against a registry of its own; nothing reaches npm
vp run pack           # the packages as published (dist-packages/), then used from an empty project
vp run prepush        # the checks a pull request is held to, then the conformance run
```

## Licence

MIT.
