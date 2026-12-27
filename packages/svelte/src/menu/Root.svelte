<script lang="ts">
  import { within } from "@kirana-ui/core"
  import type { ChangeDetails } from "@kirana-ui/core"
  import type { MenuOpenChangeReason } from "@kirana-ui/core/reasons"
  import { createMenu } from "@kirana-ui/core/menu"

  import { useDirectionAround } from "../direction/context.ts"
  import { controller } from "../runtime.svelte.ts"
  import { provide, useMenubar } from "./context.ts"
  import type { RootProps } from "./types.ts"

  let {
    open = $bindable(),
    defaultOpen,
    onOpenChange,
    disabled,
    loop,
    loopFocus,
    modal,
    actionsRef,
    id,
    children,
  }: RootProps = $props()
  const generated = $props.id()

  function change(next: boolean, by: ChangeDetails<MenuOpenChangeReason>) {
    onOpenChange?.(next, by)
    if (!by.canceled) open = next
  }

  provide(
    controller(
      within(createMenu, { direction: useDirectionAround(), menubar: useMenubar() }),
      () => ({
        id: id ?? generated,
        open,
        defaultOpen,
        disabled,
        loop,
        loopFocus,
        modal,
        actionsRef,
        onOpenChange: change,
      })
    )
  )
</script>

{@render children?.()}
