# @kirana-ui/web

Kirana Primitives as custom elements, for a page with no framework: headless, accessible components
with no styles of their own. Dialogs, menus, selects, comboboxes, date pickers, toasts and the rest,
with the keyboard, focus, forms and screen readers taken care of. How they look is yours.

The same components, parts and attributes are on React, Vue, Svelte, Solid and Angular.

## Install

```bash
npm install @kirana-ui/web
```

## Use

```html
<script type="module">
  import "@kirana-ui/web/collapsible"
</script>

<kui-collapsible>
  <div kui-part="root">
    <button kui-part="trigger">Details</button>
    <div kui-part="panel" class="panel">Shown while it is open.</div>
  </div>
</kui-collapsible>
```

The custom element holds the component and draws nothing. Its parts are your page's own elements,
named by `kui-part`, with no shadow root. A part says its state in `data-*` attributes and its
measures in CSS variables, so motion is a CSS transition:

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

Every component has an entry of its own (`@kirana-ui/web/dialog`), and the package root defines them
all.

## Where to read on

- [The documentation](https://ui.kirana-style.workers.dev/docs/primitives): getting started, styling, animation, forms, and a page
  for each component with a live example.
- `llms.txt` in this package: every component, part, prop, attribute and CSS variable of this
  version, for a model to read; and a skill for a coding agent in `skills/`.
- `CHANGELOG.md` in this package: what changed in each version.
- [The repository](https://github.com/kirana-style/primitives), where [issues](https://github.com/kirana-style/primitives/issues) go.

Before 1.0: the API may still change between versions.

MIT licence.
