---
name: kirana-ui-primitives
description: Use and build headless UI components with Kirana Primitives (@kirana-ui/react, /vue, /svelte, /solid, /angular, /web, on @kirana-ui/core). Use when adding a dialog, menu, select, combobox, form control, date picker or any other component from these packages, when styling one by its data attributes and CSS variables, when a component "does nothing" or looks wrong, or when building a component of your own on the library's services.
---

# Kirana Primitives

Headless components: behaviour, accessibility and state, with no styles. The same
components, parts, attributes and behaviour on React, Vue, Svelte, Solid, Angular and as
custom elements, from one core. The package for a framework is all a project installs.

## Read first

- **`node_modules/@kirana-ui/<framework>/llms.txt`**: everything the installed version has.
  Each component with its import, its parts, the element each part draws and each part's own
  props (which are required, what they default to), each part's attributes and CSS
  variables; the positioner's options; every type a prop names; everything else the package
  exports; the agent bridge and the testing kit. The custom elements' file
  (`@kirana-ui/web`) has each element's attributes, properties, events and parts, and leaves
  the types, the agent bridge and the testing kit to a framework's file, where they are the
  same. Read the section for the component before writing it. Never guess a part, a prop or
  an import path: what is not in that file is not in the package. Its "Components" (or
  "Elements") heading lists every component; this skill names only some.
- **`@kirana-ui/vocabulary`** (its own package: install it): the same attributes and
  variables as data (`vocabulary.json`) and as typed selectors (`keys`), for a design
  system.
- **The reference of the family the task touches**, listed at the end of this file.

## Using a component

1. Import it from its own entry, as its section of `llms.txt` writes it (an entry per
   component, `@kirana-ui/react/dialog`, on every package but Angular's, which has one
   entry: a template's component imports every directive the template uses).
2. Compose its parts as its section's "Anatomy" draws them: each part is written inside the
   part it is indented under (`Tabs.Tab` in `Tabs.List`, a select's `Value` in its
   `Trigger`), `(optional)` marks a wrapper that may be left out and `(repeated)` a part
   written once per entry. Write a part nowhere else. A part that draws no element (a
   `Portal`, a root that only holds state) takes no attributes. A popup placed against its
   trigger is `Portal > Positioner > Popup`; a dialog, an alert dialog and a drawer have no
   positioner (`references/overlays.md`).
3. Style by attributes and variables, never by guessing class names:
   - a boolean state is present or absent: `[data-open]`, never `[data-open="true"]`;
   - an entrance starts from `[data-starting-style]`, an exit ends at `[data-ending-style]`:
     write the hidden style under both and add a `transition`;
   - a part `llms.txt` says is hidden at times (an editable's preview while editing, a
     step's content, a filtered item) has the `hidden` attribute then: a `display` set on it
     shows it all the time, so set it under `:not([hidden])`.
4. A value is controlled when given (`value` + `onValueChange`) and the component's own
   otherwise (`defaultValue`). A callback beside a value the component holds is
   `(value, details)`, and `details.cancel()` keeps the value as it was. Some carry
   `details` but are told once the change is made (`onValueCommitted`, `onAtBottomChange`, a
   panel's `onResize`): there `cancel()` does nothing, their details are a `ChangeNotice`,
   and "Using it" in `llms.txt` lists them. `details.reason` is typed with the reasons that
   callback is told (`ChangeDetails<DialogOpenChangeReason>`, each listed under "Types" in
   `llms.txt` and in `@kirana-ui/vocabulary`): compare it with those, never with a reason
   guessed, and use `isDismissal(details.reason)` for Escape, a press outside, focus leaving
   or a swipe ("Discard changes?"). A handler typed `(value, details: ChangeDetails)` fits
   every callback. A callback that reports something that happened (`onClearErrors`,
   `onFilesReject`) takes only that. The names are Base UI's: `loopFocus`,
   `disablePointerDismissal`, a multiple Select's or Combobox's list in `value`, One-Time
   Code's `validationType` and `onValueComplete`, a toast's `timeout`. The older names still
   work, are marked `@deprecated` (an editor strikes them through) and are not in
   `llms.txt`: never write them.
5. A root that lists `actionsRef` among its props is also moved and followed from outside
   its parts: `references/actions.md`.

## On each framework

- **React** takes `render` for another element.
- **Vue** takes `as` / `as-child`, binds with `v-model:value` and names props in kebab case.
- **Svelte** takes a `child` snippet and `bind:value`.
- **Solid** (2, with `@solidjs/web`) takes `as` and `render`.
- Angular's parts are directives on your own elements (`<button kpDialogTrigger>`), bound
  with `[(value)]`, with `[kpId]` for an id, and a part that comes and goes is structural
  (`*kpDialogPortal`, `*kpTabsPanel`: the list is in `llms.txt`); a root's value is typed by
  what its template binds (a combobox's and a select's by `[items]`; `llms.txt` says which
  input decides it, and where nothing does it is `any`).
- Custom elements name each part with `kui-part` inside `<kui-dialog>`.

A part on an element that has a `disabled` of its own (a button, an input) takes what that
element takes: on Vue `disabled="false"` disables it, as it does a `<button>`; on Svelte
`null` is absent; on Solid `""` is present.

Composing a part with another element: with React's `render={<a … />}` and Vue's `as-child`
the element's own props lie over the props given to the part, and the part's own (role,
ARIA, state, handlers) over both; classes join, styles are merged, every handler runs (the
part's caller's, the element's, the part's) and `event.preventKiranaHandler()` in a caller's
stops the part's. With Solid's `render={(props, state) => …}` and Svelte's
`{#snippet child({ props, state })}` the caller spreads `props` on its own element.

The part's state comes with it (`state.open`, `state.side`, from its `data-*` attributes; a
carousel's root adds `index`, `count`, `atStart`, `atEnd`, `canPrevious`, `canNext` and
`playing`): the second argument of React's function `render`, an accessor in Solid,
`child`'s `state` in Svelte (a Svelte part's `children` snippet is given nothing, save on
the parts `llms.txt` names: a list's entries, a written value), `v-slot="{ state }"` in Vue.

A part's element is its `ref` on React and Solid, an `{@attach}` on Svelte, and on Vue
`elementOf(ref.value)` from `@kirana-ui/vue/runtime`: a template ref on a part is its
component instance.

On Angular a part a template draws by (a password's indicator, a step, a rating's item, a
dropzone: `llms.txt` lists them) gives it as `state()`, a signal reached through its
`exportAs`: `<div kpFileUpload #upload="kpFileUpload">`, then
`@if (upload.state().empty) { … }`; a directive of your own that hosts one reads
`inject(KpPasswordInputIndicator, { self: true }).state()`.

## When something is wrong

- **An exit never finishes**: the part waits for its own transitions and animations to end.
  An animation that never ends on the part itself keeps it in the page.
- **A controlled value does not change**: the callback must write the value back.
- **Nothing happens on a server**: nothing should. A controller touches no DOM until its
  element exists; popups appear once the page has hydrated.
- **An import does not resolve**: the entry is not one of the package's. `llms.txt` lists
  them all ("Install and entries") and writes every import whole.
- **Anything of one family**: its reference has what goes wrong there.

## The references

Read the one the task touches, before writing. For a component named in none of them, this
file and its section of `llms.txt` are what there is to read.

- `references/overlays.md`: Popover, Dialog, Alert Dialog, Drawer, Tooltip, Hover Card,
  Navigation Menu, and the popup of a menu, a select or a combobox: placing it, its arrow
  and measures, what is modal, a popup unstyled or too wide.
- `references/menus-and-lists.md`: Menu, Select, Listbox, Combobox, Autocomplete, Command
  and Trigger Menu (`@` and `/` in a text field): group labels, the highlighted item, long
  lists with a virtualizer.
- `references/data-grid-and-sortable.md`: Data Grid and Sortable List: sorting, choosing
  rows, dragging.
- `references/form-controls.md`: any control in a form or a `Field`, validation, a Slider or
  Color Picker, Calendar, and every date, month and year picker.
- `references/tabs-and-carousels.md`: Tabs, Segmented Control, Carousel and Steps: the mark
  that moves to what is chosen, counts on a server.
- `references/actions.md`: opening, moving, scrolling, validating or following a component
  from outside its parts (`actionsRef`), a message scroller, a carousel and a resizable
  group included.
- `references/design-system.md`: wrapping the parts in components of a design system: what a
  part keeps in its element, typed handlers, `useRender` and `Primitive`, Angular's
  `hostDirectives`.
- `references/authoring.md`: building a component of your own on
  `@kirana-ui/core/authoring`.
- `references/agent.md`: letting an agent read and use the page
  (`@kirana-ui/<framework>/agent`).
- `references/testing.md`: testing in a browser (`@kirana-ui/<framework>/testing`).
