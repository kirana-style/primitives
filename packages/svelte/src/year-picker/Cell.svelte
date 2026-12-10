<script lang="ts">
  import Part from "../Part.svelte"
  import { provideCell, useYearPicker } from "./context.ts"
  import type { CellProps } from "./types.ts"

  let { year, ...rest }: CellProps = $props()
  // It is its year for as long as it is in the page.
  // svelte-ignore state_referenced_locally
  const part = useYearPicker().cell(provideCell(year))
</script>

<Part of={part} tag="td" {...rest} />
