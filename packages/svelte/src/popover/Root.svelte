<script lang="ts">
  import type { ChangeDetails } from "@kirana-ui/core"
  import type { PopoverOpenChangeReason } from "@kirana-ui/core/reasons"
  import { createPopover } from "@kirana-ui/core/popover"

  import { controller } from "../runtime.svelte.ts"
  import { provide } from "./context.ts"
  import type { RootProps } from "./types.ts"

  let {
    open = $bindable(),
    defaultOpen,
    modal,
    onOpenChange,
    actionsRef,
    id,
    children,
  }: RootProps = $props()
  const generated = $props.id()

  function change(next: boolean, by: ChangeDetails<PopoverOpenChangeReason>) {
    onOpenChange?.(next, by)
    if (!by.canceled) open = next
  }

  provide(
    controller(createPopover, () => ({
      id: id ?? generated,
      open,
      defaultOpen,
      modal,
      onOpenChange: change,
      actionsRef,
    }))
  )
</script>

{@render children?.()}
