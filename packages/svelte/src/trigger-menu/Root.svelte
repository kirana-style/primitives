<script lang="ts">
  import { within } from "@kirana-ui/core"
  import { createTriggerMenu } from "@kirana-ui/core/trigger-menu"
  import type { TriggerMenuChangeDetails } from "@kirana-ui/core/trigger-menu"

  import { useDirectionAround } from "../direction/context.ts"
  import { controller } from "../runtime.svelte.ts"
  import { provide } from "./context.ts"
  import type { RootProps } from "./types.ts"

  let {
    open = $bindable(),
    onOpenChange,
    onQueryChange,
    onSelect,
    triggers,
    insertText,
    filter,
    loop,
    autoHighlight,
    id,
    children,
  }: RootProps = $props()
  const generated = $props.id()

  function toggle(next: boolean, by: TriggerMenuChangeDetails) {
    onOpenChange?.(next, by)
    if (!by.canceled) open = next
  }

  provide(
    controller(within(createTriggerMenu, { direction: useDirectionAround() }), () => ({
      id: id ?? generated,
      triggers,
      open,
      onOpenChange: toggle,
      onQueryChange: (query: string, by: TriggerMenuChangeDetails) => onQueryChange?.(query, by),
      onSelect: (value: string, by: TriggerMenuChangeDetails) => onSelect?.(value, by),
      insertText,
      filter,
      loop,
      autoHighlight,
    }))
  )
</script>

{@render children?.()}
