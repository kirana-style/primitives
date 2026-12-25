# Moving and following a component from outside its parts

A root that lists `actionsRef` among its props is also moved and followed from outside its
parts: what opens takes `open` and `close`, a carousel `goTo`, `goToNext`, `play` …, a
message scroller `scrollToItem`, `scrollToBottom` …, a resizable group `collapse`, `expand`
and `resize` by a panel's id.

`actionsRef` is an object whose `current` the root fills with its handle while it is in the
page and sets back to `null` when it leaves: React's `useRef(null)`, a plain
`{ current: null }` elsewhere (`[actionsRef]` on Angular, the `actionsRef` property of the
custom element). Read `current` in a handler or an effect, never while drawing. A change an
action makes reaches the same callbacks, with `details.reason === "imperative-action"`.

Every handle also has `state()`, the component's state now, and `subscribe(listener)`,
called with the state at each change (a person's too) and returning the stop: follow a
component from outside with it rather than mirroring its callbacks, and call the stop when
the page no longer needs it.
