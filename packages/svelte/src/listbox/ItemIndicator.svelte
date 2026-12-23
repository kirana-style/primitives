<script lang="ts">
  import { getContext } from "svelte"

  import Part from "../Part.svelte"
  import { fromSignal, remade } from "../runtime.svelte.ts"
  import { ITEM, useListbox } from "./context.ts"
  import type { ItemIndicatorProps } from "./types.ts"

  let { keepMounted = false, ...rest }: ItemIndicatorProps = $props()
  const controller = useListbox()
  const value = getContext<(() => unknown) | undefined>(ITEM)
  const made = remade(
    () => value?.(),
    (now) => ({ selected: controller.selected(now), part: controller.indicator(now) })
  )
  const selected = $derived(fromSignal(made.current.selected))
</script>

{#if selected.current || keepMounted}
  <Part of={made.current.part} tag="span" {...rest} />
{/if}
