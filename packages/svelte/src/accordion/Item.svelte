<script lang="ts">
  import { defined } from "@kirana-ui/core"

  import Part from "../Part.svelte"
  import { mounting, remade, toSignal } from "../runtime.svelte.ts"
  import { provideItem, useAccordion } from "./context.ts"
  import type { ItemProps } from "./types.ts"

  // `value` tells this item from the others; an item that is given none makes its own.
  let { value, disabled, ...rest }: ItemProps = $props()
  const generated = $props.id()
  const options = toSignal(() => ({ disabled }))
  const accordion = useAccordion()
  // Made again for another value: a page that keeps its items by place gives one another.
  const item = provideItem(
    remade(
      () => (value === undefined ? generated : value),
      (now) => accordion.item(now, () => defined(options.get()))
    )
  )
  mounting(item)
</script>

<Part of={item.current.root} tag="div" {...rest} />
