<script lang="ts">
  import { within } from "@kirana-ui/core"
  import { createSortableList } from "@kirana-ui/core/sortable-list"

  import { useDirectionAround } from "../direction/context.ts"
  import { controller } from "../runtime.svelte.ts"
  import { provide } from "./context.ts"
  import type { RootProps } from "./types.ts"

  // It draws nothing: the list, its items and its live region are its children.
  let {
    orientation,
    disabled,
    handle,
    onMove,
    message,
    instructions,
    labels,
    children,
  }: RootProps = $props()

  provide(
    controller(within(createSortableList, { direction: useDirectionAround() }), () => ({
      orientation,
      disabled,
      handle,
      onMove,
      message,
      instructions,
      labels,
    }))
  )
</script>

{@render children?.()}
