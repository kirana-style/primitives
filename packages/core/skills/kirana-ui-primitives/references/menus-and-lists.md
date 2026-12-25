# Menus and lists

A select's, a menu's or a combobox's popup is placed as `overlays.md`, beside this file,
says.

## The highlighted item

One name is not Base UI's: the item a Combobox, an Autocomplete or a Command has highlighted
is `highlightedValue` (with `defaultHighlightedValue` and `onHighlightedValueChange`, told
`null` for none), where Base UI's first two have `onItemHighlighted`; preview the item the
reader is on from it.

## A trigger menu

A trigger menu (the `@` and `/` list of a text field) holds no text: the field is
`TriggerMenu.Input` on an `<input>` or `TriggerMenu.Textarea` on a `<textarea>`, and its
text is the framework's own (`value`, `v-model`, `bind:value`), which hears the chosen
item's text as it hears a key, since the core writes it through the field's own editing (and
undo takes it back). Give an item or a `Group` the `trigger` it answers, or every trigger
lists it. It opens only for a trigger typed: set no text to open it.

## A long list

A long list draws only the rows in view, with a virtualizer of the page's own: a Listbox, a
Select, a Combobox, an Autocomplete or a Command takes `virtualized` on its root (a property
of the custom element, never an attribute), a `ListCollection` of every row (`count`,
`label(index)`, `disabled(index)`, `indexOf(value)`, `scrollToIndex(index)`), and each item
drawn takes its `index` (a custom element's item its `kui-index`, the rows keyed by
`kui-value`), in an element of the page's own as tall as every row, where the anatomy puts
the items. The keys move by place and ask for a row that is not drawn.

A combobox, an autocomplete and a command then filter nothing: a long command menu is a
`Command` whose collection the page filters by the text `onInputValueChange` tells it (the
custom element's `input-value-change`).

The virtualizer is made with the list each time its popup opens: on Angular, rows given to a
design system's content component go inside `*kpPopupContent`.

## When something is wrong

- **A group label throws or names nothing**: it is valid alone here; inside a `Group` it
  names the group.
