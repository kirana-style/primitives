<script lang="ts" generics="Value, Multiple extends boolean | undefined = false">
  import { within } from "@kirana-ui/core"
  import type { ChangeDetails } from "@kirana-ui/core"
  import type {
    SelectOpenChangeReason,
    SelectValueChangeReason,
    SelectValuesChangeReason,
  } from "@kirana-ui/core/reasons"
  import { createSelect } from "@kirana-ui/core/select"

  import Part from "../Part.svelte"
  import { useFieldAround } from "../field/context.ts"
  import { controller, fromSignal, toldValue } from "../runtime.svelte.ts"
  import { provide } from "./context.ts"
  import type { RootProps } from "./types.ts"

  let {
    value = $bindable(),
    defaultValue,
    onValueChange,
    open = $bindable(),
    defaultOpen,
    onOpenChange,
    disabled,
    readOnly,
    required,
    name,
    form,
    items,
    multiple,
    values = $bindable(),
    defaultValues,
    onValuesChange,
    virtualized,
    presentation,
    sheetBelow,
    itemToStringLabel,
    itemToStringValue,
    actionsRef,
    id,
    children,
  }: RootProps<Value, Multiple> = $props()
  const generated = $props.id()

  type Given = RootProps<Value, Multiple>

  // The core is given back each value it told, never Svelte's proxy of it (`toldValue`).
  const chosen = toldValue(
    () => value,
    (next) => (value = next)
  )
  const several = toldValue(
    () => values,
    (next) => (values = next)
  )

  function changeValue(next: Value | Value[] | null, by: ChangeDetails<SelectValueChangeReason>) {
    // With `multiple` the core tells the list here, as Base UI's `onValueChange` is told it,
    // with the list's own details.
    if (multiple && Array.isArray(next))
      return changeValues(next, by as ChangeDetails<SelectValuesChangeReason>)
    onValueChange?.(next as Parameters<NonNullable<Given["onValueChange"]>>[0], by)
    if (!by.canceled) chosen.set(next as Given["value"])
  }

  function changeValues(next: Value[], by: ChangeDetails<SelectValuesChangeReason>) {
    // Base UI's callback first, the one called when both are given; then the older one.
    if (onValueChange) onValueChange(next as Parameters<NonNullable<Given["onValueChange"]>>[0], by)
    else onValuesChange?.(next, by)
    if (by.canceled) return
    // Written back to what the caller holds: the older `values` only when it holds that alone.
    if (values !== undefined && value === undefined) several.set(next)
    else chosen.set(next as Given["value"])
  }

  function changeOpen(next: boolean, by: ChangeDetails<SelectOpenChangeReason>) {
    onOpenChange?.(next, by)
    if (!by.canceled) open = next
  }

  const made = provide(
    controller(within(createSelect, { field: useFieldAround() }), () => ({
      id: id ?? generated,
      value: chosen.current,
      defaultValue,
      open,
      defaultOpen,
      disabled,
      readOnly,
      required,
      name,
      form,
      items,
      multiple,
      values: several.current,
      defaultValues,
      onValuesChange: changeValues,
      virtualized,
      presentation,
      sheetBelow,
      itemToStringLabel,
      itemToStringValue,
      onValueChange: changeValue,
      onOpenChange: changeOpen,
      actionsRef,
    }))
  )
  const named = fromSignal(made.named)
</script>

{@render children?.()}
{#if named.current}
  <Part of={made.input} tag="input" />
{/if}
