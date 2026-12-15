# @kirana-ui/react

Kirana Primitives for React: headless, accessible components with no styles of their own. Dialogs,
menus, selects, comboboxes, date pickers, toasts and the rest, with the keyboard, focus, forms and
screen readers taken care of. How they look is yours: plain CSS, Tailwind,
[Kirana](https://github.com/kirana-style/kirana) or anything else.

The same components, parts and attributes are on React, Vue, Svelte, Solid and Angular, and as
custom elements.

## Install

```bash
npm install @kirana-ui/react
```

It needs React 18 or 19.

## Use

```tsx
import { Collapsible } from "@kirana-ui/react/collapsible"

export function Details() {
  return (
    <Collapsible.Root>
      <Collapsible.Trigger>Details</Collapsible.Trigger>
      <Collapsible.Panel className="panel">Shown while it is open.</Collapsible.Panel>
    </Collapsible.Root>
  )
}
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

Every component has an entry of its own (`@kirana-ui/react/dialog`), and the package root has them all.

## Where to read on

- [The documentation](https://ui.kirana-style.workers.dev/docs/primitives): getting started, styling, animation, forms, and a page
  for each component with a live example.
- `llms.txt` in this package: every component, part, prop, attribute and CSS variable of this
  version, for a model to read; and a skill for a coding agent in `skills/`.
- `CHANGELOG.md` in this package: what changed in each version.
- [The repository](https://github.com/kirana-style/primitives), where [issues](https://github.com/kirana-style/primitives/issues) go.

Before 1.0: the API may still change between versions.

MIT licence.
