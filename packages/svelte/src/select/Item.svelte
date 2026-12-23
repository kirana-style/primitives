<script lang="ts">
  import { defined } from "@kirana-ui/core"
  import { setContext } from "svelte"

  import Part from "../Part.svelte"
  import { remade, toSignal } from "../runtime.svelte.ts"
  import { ITEM, useSelect } from "./context.ts"
  import type { ItemProps } from "./types.ts"

  // `label` is what typeahead matches and the trigger shows; the item's text when left out.
  let { value, disabled, label, index, ...rest }: ItemProps = $props()
  const options = toSignal(() => ({ disabled, label, index }))
  const controller = useSelect()
  // Made again for another value: a page that keeps its items by place gives one another.
  const part = remade(
    () => value,
    (now) => controller.item(now, () => defined(options.get()))
  )
  setContext(ITEM, () => value)
</script>

<Part of={part.current} tag="div" {...rest} />
