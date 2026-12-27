# Wrapping the parts in a design system

## What a part keeps in its element

What a part keeps in its element goes to the caller's: a control's hidden input and the text
a part writes (`Meter.Value`, `Select.Value`) stay inside it on React and Vue, are
`props().children` on Solid, and are given to a Svelte `child` snippet to render
(`{ props, state, input }`, `{ props, state, text }`).

A handler given to a part is typed with `preventKiranaHandler()` (`PartEvent`, exported by
each package).

## An element of the design system's own

For an element of the design system's own composed as a part is, use `useRender` and
`mergeProps` from `@kirana-ui/react/use-render`, `Primitive` from
`@kirana-ui/vue/primitive`, or `Primitive` and `mergeProps` from
`@kirana-ui/solid/primitive` and `@kirana-ui/svelte/primitive` (Solid's `as` and `render`,
Svelte's `as` and `child`, a `state` written as `data-*`); never write another merge. On
Angular such an element is a directive of your own with host bindings, and custom elements
need nothing: the page writes its own element.

## A name a part writes

Some of what a part writes is a default it works the same without, and its entry says so: an
`id` its field names it by, a name (`aria-label`), a role description, a message scroller's
`role` and `aria-relevant`. The same attribute given to the part wins over it. The words among
them are the root's too, for every part at once: its `labels` (a password input's
`toggleLabels`). A design system gives the root its words from its own translations and passes
a caller's `aria-label` on; it never writes the part's attribute itself.

A remove button of a file upload or a tags input is named "Remove" and the item whatever it
shows. One that shows words of its own ("Delete") needs a name that holds them: `labels.remove`
that says "Delete" and the item, or its own `aria-label`.

With no adapter, `bind` reads the element's own of those attributes once, as it binds: write
them before binding.

## On Angular

A design system on Angular hosts each primitive in a directive of its own
(`hostDirectives: [{ directive: KpDialog, inputs: [...], outputs: [...] }]`), exposing what
its callers set; gives the primitive the rest with
`hostInputs(KpTooltip, { delay: () => 0 })` in its constructor (each value a function read
like a signal, so `computed` values follow; an input the element binds wins), never a
subclass of the primitive; draws a structural part (`kpDialogPortal`) in a component's
template around `<ng-content />` (a part given to it finds its root where it is written, and
is made once, with the page: what must be new each time the popup opens, a long list's
virtualizer or a form that opens empty, goes inside `*kpPopupContent`, which is drawn with
each opening and destroyed once the popup has closed); and names its own directives as it
likes, `kui…` included: the primitives are `kp…` so that no design system's selector is
theirs (two directives with one selector both match, silently, and a component whose
selector is its host's recurses).

A hosting directive names a part through the root it hosts
(`hostInputs(KpFileUpload, { labels: () => this.words() })`), or with a fixed word as a static
attribute of its host (`host: { "aria-label": "Afficher" }`). Never with a host binding
(`"[attr.aria-label]"`): Angular writes it after the part is bound, so the part's next name
replaces it, and one that holds `undefined` takes the name away. In a template, an
`[attr.aria-label]` on the part's element wins and is followed, and always holds a value.
And declare no input named `aria-label` or `aria-roledescription` on a directive that hosts a
part: Angular gives a caller's `[aria-label]` to that input and writes nothing on the
element, so the part's own name stands. With no such input the caller's `[aria-label]` is the
element's own, and wins.
