<script lang="ts">
  import { within } from "@kirana-ui/core"
  import type { ChangeDetails } from "@kirana-ui/core"
  import type { MenuOpenChangeReason } from "@kirana-ui/core/reasons"
  import { createMenu } from "@kirana-ui/core/menu"

  import { useDirectionAround } from "../direction/context.ts"
  import { controller } from "../runtime.svelte.ts"
  import { provide, useMenu } from "./context.ts"
  import type { SubmenuRootProps } from "./types.ts"

  // A menu that one of this menu's items opens. Its trigger is `<Menu.SubmenuTrigger>`.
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
  }: SubmenuRootProps = $props()
  const generated = $props.id()

  function change(next: boolean, by: ChangeDetails<MenuOpenChangeReason>) {
    onOpenChange?.(next, by)
    if (!by.canceled) open = next
  }

  provide(
    controller(within(createMenu, { parent: useMenu(), direction: useDirectionAround() }), () => ({
      id: id ?? generated,
      open,
      defaultOpen,
      disabled,
      loop,
      loopFocus,
      modal,
      actionsRef,
      onOpenChange: change,
    }))
  )
</script>

{@render children?.()}
