<script lang="ts">
  import { within } from "@kirana-ui/core"
  import type { ChangeDetails } from "@kirana-ui/core"
  import type { TogglePressedChangeReason } from "@kirana-ui/core/reasons"
  import { createToggle } from "@kirana-ui/core/toggle"

  import Part from "../Part.svelte"
  import { controller } from "../runtime.svelte.ts"
  import { useToggleGroupAround, useToolbarAround } from "../toolbar/context.ts"
  import type { ToggleProps } from "./types.ts"

  // Inside a `<ToggleGroup>`, `value` makes it one of the group's toggles; one with none keeps
  // its own `pressed`.
  let {
    pressed = $bindable(),
    defaultPressed,
    onPressedChange,
    disabled,
    value,
    ...rest
  }: ToggleProps = $props()

  function change(next: boolean, by: ChangeDetails<TogglePressedChangeReason>) {
    onPressedChange?.(next, by)
    if (!by.canceled) pressed = next
  }

  const around = { group: useToggleGroupAround(), toolbar: useToolbarAround() }
  const made = controller(within(createToggle, around), () => ({
    pressed,
    defaultPressed,
    disabled: disabled ?? undefined,
    value,
    onPressedChange: change,
  }))
</script>

<Part of={made.root} tag="button" {...rest} />
