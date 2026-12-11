<script lang="ts" generics="Value">
  import { within } from "@kirana-ui/core"
  import type { ChangeDetails } from "@kirana-ui/core"
  import type { SegmentedControlValueChangeReason } from "@kirana-ui/core/reasons"
  import { createSegmentedControl } from "@kirana-ui/core/segmented-control"

  import Part from "../Part.svelte"
  import { useDirectionAround } from "../direction/context.ts"
  import { useFieldAround } from "../field/context.ts"
  import { controller } from "../runtime.svelte.ts"
  import { provide } from "./context.ts"
  import type { RootProps } from "./types.ts"

  let {
    value = $bindable(),
    defaultValue,
    onValueChange,
    disabled,
    readOnly,
    required,
    name,
    form,
    orientation,
    loopFocus,
    id,
    ...rest
  }: RootProps<Value> = $props()
  const generated = $props.id()

  function change(next: Value | null, by: ChangeDetails<SegmentedControlValueChangeReason>) {
    onValueChange?.(next, by)
    if (!by.canceled) value = next
  }

  const made = provide(
    controller(
      within(createSegmentedControl, { field: useFieldAround(), direction: useDirectionAround() }),
      () => ({
        id: id ?? generated,
        value,
        defaultValue,
        disabled,
        readOnly,
        required,
        name,
        form,
        orientation,
        loopFocus,
        onValueChange: change,
      })
    )
  )
</script>

<Part of={made.root} tag="div" {...rest} />
