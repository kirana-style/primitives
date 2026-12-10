<script lang="ts">
  import Part from "../Part.svelte"
  import { fromSignal } from "../runtime.svelte.ts"
  import { useTriggerMenu } from "./context.ts"
  import type { EmptyProps } from "./types.ts"

  // Drawn while no item is shown for what was typed after the trigger.
  let props: EmptyProps = $props()
  const controller = useTriggerMenu()
  const empty = fromSignal(controller.empty)
</script>

{#if empty.current}
  <Part of={controller.emptyPart} tag="div" {...props} />
{/if}
