# Form controls and dates

## In a form

A control with a `name` is submitted with its form and follows the form's reset. Wrap it in
`Field` for a label, a description and validation. `readOnly` and `keepMounted` are props of
the parts `llms.txt` lists them for, and of no others.

To check before a submit (a wizard's next page, a save button), hold the form's or the
field's handle (`actionsRef`): `validate()` shows what is wrong and gives whether all is
right, and `state()` says it (`valid`, `errors`, `dirty`). `actions.md`, beside this file,
says how a handle is held.

## A slider and a colour picker

A slider's or a colour picker's thumb and a slider's indicator write their place inline
(`position`, offsets, `translate`): never set those, and make the box they sit in
`position: relative`.

## A date, a month and a year

Every date in and out is an ISO string (`2026-03-14`), whatever `calendarSystem` lays it out
in. A month picker's month is its first day (`2026-03-01`), and a year picker's year its
first day too (`2026-01-01`): a calendar's `month` takes either as it is, so either picker
can choose what a calendar shows.

## A few choices as joined buttons

A segmented control is a radio group (one value, a form's, a Field's): use it for a few
choices drawn as joined buttons, and Tabs where each choice shows a panel. Its mark is
placed as `tabs-and-carousels.md`, beside this file, says.
