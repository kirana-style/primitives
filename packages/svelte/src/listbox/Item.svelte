<script lang="ts">
  import { defined } from "@kirana-ui/core"
  import { setContext } from "svelte"

  import Part from "../Part.svelte"
  import { remade, toSignal } from "../runtime.svelte.ts"
  import { ITEM, useListbox } from "./context.ts"
  import type { ItemProps } from "./types.ts"

  let { value, disabled, label, index, ...rest }: ItemProps = $props()
  const options = toSignal(() => ({ disabled, label, index }))
  const controller = useListbox()
  // Made again for another value: a page that keeps its items by place gives one another.
  const part = remade(
    () => value,
    (now) => controller.item(now, () => defined(options.get()))
  )
  setContext(ITEM, () => value)
</script>

<Part of={part.current} tag="div" {...rest} />
