# @kirana-ui/core

The framework-free core of Kirana Primitives: every behaviour of every component, as controllers
that a framework draws. It comes with the package for your framework, so an application installs
that one and not this:

| Framework       | Package              |
| --------------- | -------------------- |
| React           | `@kirana-ui/react`   |
| Vue             | `@kirana-ui/vue`     |
| Svelte          | `@kirana-ui/svelte`  |
| Solid           | `@kirana-ui/solid`   |
| Angular         | `@kirana-ui/angular` |
| Custom elements | `@kirana-ui/web`     |

Install the core by name to build a component of your own from the same services the library's are
made of (`@kirana-ui/core/authoring`: presence, popups, placement, lists, roving focus, forms), at
the exact version of your framework's package. [Building a component](https://github.com/kirana-style/primitives/blob/main/docs/authoring.md)
makes one end to end.

## Where to read on

- [The documentation](https://ui.kirana-style.workers.dev/docs/primitives).
- `CHANGELOG.md` in this package: what changed in each version.
- [The repository](https://github.com/kirana-style/primitives), where [issues](https://github.com/kirana-style/primitives/issues) go.

Before 1.0: the API may still change between versions.

MIT licence.
