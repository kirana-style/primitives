# @kirana-ui/angular

Kirana Primitives for Angular: headless, accessible components with no styles of their own. Dialogs,
menus, selects, comboboxes, date pickers, toasts and the rest, with the keyboard, focus, forms and
screen readers taken care of. How they look is yours: plain CSS, Tailwind,
[Kirana](https://github.com/kirana-style/kirana) or anything else.

The same components, parts and attributes are on React, Vue, Svelte, Solid and Angular, and as
custom elements.

## Install

```bash
npm install @kirana-ui/angular
```

It needs Angular 20 or later.

## Use

```ts
import { Component } from "@angular/core"
import { KpCollapsible, KpCollapsiblePanel, KpCollapsibleTrigger } from "@kirana-ui/angular"

@Component({
  selector: "app-details",
  imports: [KpCollapsible, KpCollapsiblePanel, KpCollapsibleTrigger],
  template: `
    <div kpCollapsible>
      <button kpCollapsibleTrigger>Details</button>
      <div *kpCollapsiblePanel class="panel">Shown while it is open.</div>
    </div>
  `,
})
export class Details {}
```

A part says its state in `data-*` attributes and its measures in CSS variables, so motion is a CSS
transition:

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

Each part is a directive on your own element, all of them from the package root.

## Where to read on

- [The documentation](https://ui.kirana-style.workers.dev/docs/primitives): getting started, styling, animation, forms, and a page
  for each component with a live example.
- `llms.txt` in this package: every component, part, prop, attribute and CSS variable of this
  version, for a model to read; and a skill for a coding agent in `skills/`.
- `CHANGELOG.md` in this package: what changed in each version.
- [The repository](https://github.com/kirana-style/primitives), where [issues](https://github.com/kirana-style/primitives/issues) go.

Before 1.0: the API may still change between versions.

MIT licence.
