<script lang="ts">
  import { defined } from "@kirana-ui/core"

  import Part from "../Part.svelte"
  import { toSignal } from "../runtime.svelte.ts"
  import { provideItem, useSortableList } from "./context.ts"
  import type { ItemProps } from "./types.ts"

  let { value, disabled, label, ...rest }: ItemProps = $props()
  const options = toSignal(() => ({ value, disabled, label }))
  const item = provideItem(useSortableList().item(() => defined(options.get())))
</script>

<Part of={item} tag="div" {...rest} />
