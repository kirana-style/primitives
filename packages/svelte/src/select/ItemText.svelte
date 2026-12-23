<script lang="ts">
  import { getContext } from "svelte"

  import Part from "../Part.svelte"
  import { remade } from "../runtime.svelte.ts"
  import { ITEM, useSelect } from "./context.ts"
  import type { ItemTextProps } from "./types.ts"

  let props: ItemTextProps = $props()
  const controller = useSelect()
  const value = getContext<(() => unknown) | undefined>(ITEM)
  const part = remade(
    () => value?.(),
    (now) => controller.itemText(now)
  )
</script>

<Part of={part.current} tag="span" {...props} />
