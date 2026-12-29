# Overlays and popups

## Placed against its trigger

A popup that is placed against its trigger (a popover, a menu, a select, a combobox, a
tooltip, a hover card) is `Portal > Positioner > Popup`: the `Positioner` takes `side` (also
`inline-start` and `inline-end`, which turn with the reading direction, and which
`data-side` then says), `align`, `sideOffset` and `alignOffset` (a number, or a function of
the anchor's and the positioner's sizes), `collisionPadding` (a number, or one a side),
`collisionBoundary`, `collisionAvoidance`, `sticky`, `arrowPadding`, `positionMethod`, and
`anchor` for another element than its trigger to be placed against (an element, the
framework's own ref to one, or a function that gives one).

An `Arrow` is given `position: absolute` and its offsets; the popup that holds it is not
positioned by the library: give it `position: relative` in the design, or the arrow is
placed in whatever box is positioned around it, which a scaled entrance changes.

A popover may have a `Backdrop` in its portal, is `modal` (`true`: the page is inert and
does not scroll; `"trap-focus"`: only Tab is kept inside), and its trigger's `openOnHover`
lets the pointer open it too.

A placed popup's measures are on its positioner: `--anchor-width`, `--available-height`,
`--transform-origin`, written once it is placed, a moment after it opens. Give a
`max-height` that reads `--available-height` a fallback (`var(--available-height, 100dvh)`),
or a virtualizer that measures the list as it is drawn draws every row.

Tooltips need no provider on any framework: a design system passes `delay` on its own
tooltip root (`hostInputs` on Angular).

## Placed by the design

A dialog, an alert dialog and a drawer have no positioner: `Portal > Backdrop` and `Popup`,
placed by the design.

## Over a modal popup

While a modal popup is open the page around it is inert: no press, no focus, out of what a
screen reader reads. What speaks stays usable, wherever the page keeps it: a live region
(`aria-live` but `"off"`, `role="status"`, `role="alert"`, an `<output>`). So one toaster
mounted in the app's root works over every dialog: its buttons are pressed, F6 goes to it,
and a press on it does not close the dialog.

Give `data-over-modal` to an element of the page's own that is to stay usable too: a chat
widget, or a toaster that is no live region. The library draws nothing over anything: the
design gives such an element a `z-index` above the backdrop. A `role="log"` is not kept: a
conversation is the page's content, and is inert with it.

## When something is wrong

- **A toast shows over a dialog but takes no press**: its toaster is no live region. Give the
  element around it `data-over-modal`.
- **A popup is unstyled or misplaced**: it is in a portal at the end of `<body>`, outside
  the styles of where its trigger is. Style the popup itself.
- **A navigation menu's popup is too wide**: `--popup-width` and `--popup-height` are the
  open content's own size, whether it fills the popup (`width: auto`, `height: 100%`) or
  not. A content with no width of its own is measured at its widest (`max-content`), so long
  text in it is one line: give the content a width or a `max-width`.
