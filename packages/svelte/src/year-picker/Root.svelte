<script lang="ts" generics="Mode extends YearPickerMode = 'single'">
  import type { ChangeDetails } from "@kirana-ui/core"
  import type {
    YearPickerPageChangeReason,
    YearPickerValueChangeReason,
  } from "@kirana-ui/core/reasons"
  import type {
    YearPickerMode,
    YearPickerValue,
    YearPickerValueOf,
  } from "@kirana-ui/core/year-picker"
  import { within } from "@kirana-ui/core"
  import { createYearPicker } from "@kirana-ui/core/year-picker"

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
    mode,
    required,
    yearsPerPage,
    page = $bindable(),
    defaultPage,
    onPageChange,
    defaultFocusedValue,
    locale,
    calendarSystem,
    min,
    max,
    isYearUnavailable,
    disabled,
    readOnly,
    columns,
    name,
    form,
    id,
    ...rest
  }: RootProps<Mode> = $props()
  const generated = $props.id()

  // The core holds either mode's value; the caller's is its mode's.
  function change(next: YearPickerValue, by: ChangeDetails<YearPickerValueChangeReason>) {
    onValueChange?.(next as YearPickerValueOf<Mode>, by)
    // Written back only to a caller who holds it.
    if (!by.canceled && value !== undefined) value = next as YearPickerValueOf<Mode>
  }

  function turn(next: string, by: ChangeDetails<YearPickerPageChangeReason>) {
    onPageChange?.(next, by)
    if (!by.canceled && page !== undefined) page = next
  }

  const made = provide(
    controller(
      within(createYearPicker, { field: useFieldAround(), direction: useDirectionAround() }),
      () => ({
        id: id ?? generated,
        value: value as YearPickerValue | undefined,
        defaultValue: defaultValue as YearPickerValue | undefined,
        mode,
        required,
        yearsPerPage,
        page,
        defaultPage,
        onPageChange: turn,
        defaultFocusedValue,
        locale,
        calendarSystem,
        min,
        max,
        isYearUnavailable,
        disabled,
        readOnly,
        columns,
        name,
        form,
        onValueChange: change,
      })
    )
  )
</script>

<Part of={made.root} tag="div" {...rest} />
