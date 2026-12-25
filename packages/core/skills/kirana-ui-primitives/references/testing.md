# Checking the result

`@kirana-ui/<framework>/testing`, in a real browser test:

```ts
import { faults, known, recorder, serialize, settled } from "@kirana-ui/<framework>/testing"

await settled() // nothing is moving
expect(faults(document.body)).toEqual([]) // no attribute, variable, reference or id fault
```

`faults(root, known(definition), options)`: `known()` alone is the library's vocabulary, and
`known(definition)` adds a component of your own (what `defineComponent` gave). A page with
other `data-*` attributes of its own names them in `options.allow`
(`{ allow: ["data-qa"] }`), and a state whose value is free text in `options.free` (the
library's `data-index` and `data-type` take any value already). `data-testid`,
`data-kirana-portal` and the agent bridge's marks (`data-agent-confirm`,
`data-agent-hidden`, `data-agent-secret`) are always accepted, never named there.

`recorder()` reads what a callback heard, or refuses a change. Test with the keyboard, not
only the pointer.
