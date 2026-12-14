<script lang="ts">
  import type { ChangeDetails } from "@kirana-ui/core"
  import type { TooltipOpenChangeReason } from "@kirana-ui/core/reasons"
  import { createTooltip } from "@kirana-ui/core/tooltip"

  import { controller } from "../runtime.svelte.ts"
  import { provide } from "./context.ts"
  import type { RootProps } from "./types.ts"

  let {
    open = $bindable(),
    defaultOpen,
    onOpenChange,
    delay,
    closeDelay,
    disabled,
    actionsRef,
    id,
    children,
  }: RootProps = $props()
  const generated = $props.id()

  function change(next: boolean, by: ChangeDetails<TooltipOpenChangeReason>) {
    onOpenChange?.(next, by)
    if (!by.canceled) open = next
  }

  provide(
    controller(createTooltip, () => ({
      id: id ?? generated,
      open,
      defaultOpen,
      delay,
      closeDelay,
      disabled,
      actionsRef,
      onOpenChange: change,
    }))
  )
</script>

{@render children?.()}
