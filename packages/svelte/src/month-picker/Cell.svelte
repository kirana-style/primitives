<script lang="ts">
  import Part from "../Part.svelte"
  import { provideCell, useMonthPicker } from "./context.ts"
  import type { CellProps } from "./types.ts"

  let { month, ...rest }: CellProps = $props()
  // It is its month for as long as it is in the page.
  // svelte-ignore state_referenced_locally
  const part = useMonthPicker().cell(provideCell(month))
</script>

<Part of={part} tag="td" {...rest} />
