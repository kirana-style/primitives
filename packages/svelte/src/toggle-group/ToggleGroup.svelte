<script lang="ts" generics="Value">
  import { within } from "@kirana-ui/core"
  import type { ChangeDetails } from "@kirana-ui/core"
  import type { ToggleGroupValueChangeReason } from "@kirana-ui/core/reasons"
  import { createToggleGroup } from "@kirana-ui/core/toggle-group"

  import Part from "../Part.svelte"
  import { useDirectionAround } from "../direction/context.ts"
  import { controller, toldValue } from "../runtime.svelte.ts"
  import { provideToggleGroup, useToolbarAround } from "../toolbar/context.ts"
  import type { ToggleGroupProps } from "./types.ts"

  // Toggles that are one control. Each `<Toggle value>` inside it is one of its toggles.
  let {
    value = $bindable(),
    defaultValue,
    onValueChange,
    multiple,
    disabled,
    orientation,
    loop,
    loopFocus,
    ...rest
  }: ToggleGroupProps<Value> = $props()

  // The core is given back the value it told, never Svelte's proxy of it (`toldValue`).
  const given = toldValue(
    () => value,
    (next) => (value = next)
  )

  function change(next: Value[], by: ChangeDetails<ToggleGroupValueChangeReason>) {
    onValueChange?.(next, by)
    if (!by.canceled) given.set(next)
  }

  const around = { direction: useDirectionAround(), toolbar: useToolbarAround() }
  const made = provideToggleGroup(
    controller(within(createToggleGroup, around), () => ({
      value: given.current,
      defaultValue,
      multiple,
      disabled,
      orientation,
      loop,
      loopFocus,
      onValueChange: change,
    }))
  )
</script>

<Part of={made.root} tag="div" {...rest} />
