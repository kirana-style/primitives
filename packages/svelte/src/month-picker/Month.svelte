<script lang="ts">
  import Part from "../Part.svelte"
  import { cellMonth, useMonthPicker } from "./context.ts"
  import type { MonthProps } from "./types.ts"

  let { month, ...rest }: MonthProps = $props()
  // It is its month for as long as it is in the page: its own, or its cell's.
  // svelte-ignore state_referenced_locally
  const shown = month ?? cellMonth()
  if (shown === undefined)
    throw new Error("<MonthPicker.Month> needs a month or a <MonthPicker.Cell> around it")
  const part = useMonthPicker().month(shown)
</script>

<Part of={part} tag="button" {...rest} />
