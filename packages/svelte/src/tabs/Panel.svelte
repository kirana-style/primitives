<script lang="ts">
  import Part from "../Part.svelte"
  import { fromSignal, mounting, remade } from "../runtime.svelte.ts"
  import { useTabs } from "./context.ts"
  import type { PanelProps } from "./types.ts"

  let { value, keepMounted = false, ...rest }: PanelProps = $props()
  const tabs = useTabs()
  // Made again for another value, as its tab is.
  const panel = remade(
    () => value,
    (now) => tabs.panel(now)
  )
  mounting(panel)
  const mounted = $derived(fromSignal(panel.current.mounted))
</script>

{#if mounted.current || keepMounted}
  <Part of={panel.current.part} tag="div" {...rest} />
{/if}
