<script lang="ts">
  import Part from "../Part.svelte"
  import { fromSignal } from "../runtime.svelte.ts"
  import { useSortableList } from "./context.ts"
  import type { StatusProps } from "./types.ts"

  let props: StatusProps = $props()
  const controller = useSortableList()
  const text = fromSignal(controller.message)
</script>

<!-- The text is the part's own: with `child` the snippet is given it as `text`, to render inside
     the caller's element. -->
{#snippet written()}{text.current}{/snippet}

<Part of={controller.status} tag="div" {...props} held={{ text: written }}>
  {@render written()}
</Part>
