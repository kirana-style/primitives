<script lang="ts" generics="Mode extends MonthPickerMode = 'single'">
  import type { ChangeDetails } from "@kirana-ui/core"
  import type {
    MonthPickerValueChangeReason,
    MonthPickerYearChangeReason,
  } from "@kirana-ui/core/reasons"
  import type {
    MonthPickerMode,
    MonthPickerValue,
    MonthPickerValueOf,
  } from "@kirana-ui/core/month-picker"
  import { within } from "@kirana-ui/core"
  import { createMonthPicker } from "@kirana-ui/core/month-picker"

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
    year = $bindable(),
    defaultYear,
    onYearChange,
    defaultFocusedValue,
    locale,
    calendarSystem,
    min,
    max,
    isMonthUnavailable,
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
  function change(next: MonthPickerValue, by: ChangeDetails<MonthPickerValueChangeReason>) {
    onValueChange?.(next as MonthPickerValueOf<Mode>, by)
    // Written back only to a caller who holds it.
    if (!by.canceled && value !== undefined) value = next as MonthPickerValueOf<Mode>
  }

  function turn(next: string, by: ChangeDetails<MonthPickerYearChangeReason>) {
    onYearChange?.(next, by)
    if (!by.canceled && year !== undefined) year = next
  }

  const made = provide(
    controller(
      within(createMonthPicker, { field: useFieldAround(), direction: useDirectionAround() }),
      () => ({
        id: id ?? generated,
        value: value as MonthPickerValue | undefined,
        defaultValue: defaultValue as MonthPickerValue | undefined,
        mode,
        required,
        year,
        defaultYear,
        onYearChange: turn,
        defaultFocusedValue,
        locale,
        calendarSystem,
        min,
        max,
        isMonthUnavailable,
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
