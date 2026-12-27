<script lang="ts">
  import type { ChangeDetails } from "@kirana-ui/core"
  import { within } from "@kirana-ui/core"
  import type { AlertDialogOpenChangeReason } from "@kirana-ui/core/reasons"
  import { createAlertDialog } from "@kirana-ui/core/alert-dialog"

  import { provide } from "../dialog/context.ts"
  import { useDirectionAround } from "../direction/context.ts"
  import { controller } from "../runtime.svelte.ts"
  import type { RootProps } from "./types.ts"

  // A dialog that asks for an answer: a press outside it does not close it.
  let {
    open = $bindable(),
    defaultOpen,
    onOpenChange,
    actionsRef,
    id,
    children,
  }: RootProps = $props()
  const generated = $props.id()

  function change(next: boolean, by: ChangeDetails<AlertDialogOpenChangeReason>) {
    onOpenChange?.(next, by)
    if (!by.canceled) open = next
  }

  provide(
    controller(within(createAlertDialog, { direction: useDirectionAround() }), () => ({
      id: id ?? generated,
      open,
      defaultOpen,
      onOpenChange: change,
      actionsRef,
    }))
  )
</script>

{@render children?.()}
