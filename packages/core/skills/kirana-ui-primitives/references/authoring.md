# Building a component of your own

Use the library's own services rather than writing focus, dismissal or form handling again:
`@kirana-ui/core/authoring` (presence, popups, placement, lists, roving focus, a grid's
cells by row and by column, typeahead, form controls, direction, `defineComponent`; each is
listed in `llms.txt`, "Building a component of your own") and the adapter's runtime: the
`runtime` entry of every package but Angular's (`@kirana-ui/react/runtime`,
`@kirana-ui/web/runtime` …), and Angular's one entry, `@kirana-ui/angular`.

A component of your own is built on the core itself: add `@kirana-ui/core` to the project's
dependencies for it, at the adapter's version.

The shape:
`createX(props: ReadonlySignal<Props>, around?) => { ...signals, ...parts, mount() }`.
`around` is what the component is inside, found by its adapter in context and given once
(`{ field }`, `{ direction }`); a controller that is inside nothing takes none. A part is
`{ props, attach }`: `props` a signal of attributes (HTML names) and handlers (`onClick`);
`attach(element)` does DOM work and returns its undo. Make no DOM call when the controller
is made.

A part that holds what another part draws through a portal (a popup around a content drawn
from elsewhere) listens on its element in `attach`: React hands a portal's events to the
components around it, not to the elements around it in the page.

Hold a value in `bindable`, and decide from `details.canceled`, never by reading the value
back.

On a framework, or a version of one, that no adapter runs on, a component is driven from the core
directly: the `llms.txt` of `@kirana-ui/core` has it whole, with an example to copy, under "On a
framework without an adapter". Hold the options a part is given in a signal of the core's: a
getter that reads another framework's state is not read again when that state changes.
