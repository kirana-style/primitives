# @kirana-ui/core

The framework-free core of Kirana Primitives: every behaviour of every component, as controllers
that a framework draws. The package for your framework brings it along, so an application on one of
these installs that package and not this:

| Framework       | Package              |
| --------------- | -------------------- |
| React           | `@kirana-ui/react`   |
| Vue             | `@kirana-ui/vue`     |
| Svelte          | `@kirana-ui/svelte`  |
| Solid           | `@kirana-ui/solid`   |
| Angular         | `@kirana-ui/angular` |
| Custom elements | `@kirana-ui/web`     |

Install the core by name for two things:

- **On a framework the library has no adapter for**, or a version of one that its adapter does not
  run on (Solid 1): you drive the controllers yourself. `llms.txt` in this package, "On a framework
  without an adapter", goes the whole way with one component, in code you can copy: the props in a
  signal, each part put on its element, the state read back, and everything undone.
- **For a component of your own**, built from the same services the library's are made of
  (`@kirana-ui/core/authoring`: presence, popups, placement, lists, roving focus, forms), at the
  exact version of your framework's package. [Building a component](https://github.com/kirana-style/primitives/blob/main/docs/authoring.md)
  makes one end to end.

## Where to read on

- [The documentation](https://ui.kirana.style/docs/primitives).
- `llms.txt` in this package: how to drive a controller with no adapter, the services, and what makes
  each component, with its props and its parts; and a skill for a coding agent in `skills/`.
- `CHANGELOG.md` in this package: what changed in each version.
- [The repository](https://github.com/kirana-style/primitives), where [issues](https://github.com/kirana-style/primitives/issues) go.

Before 1.0: the API may still change between versions.

MIT licence.
