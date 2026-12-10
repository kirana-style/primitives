<script lang="ts">
  import Part from "../Part.svelte"
  import { cellYear, useYearPicker } from "./context.ts"
  import type { YearProps } from "./types.ts"

  let { year, ...rest }: YearProps = $props()
  // It is its year for as long as it is in the page: its own, or its cell's.
  // svelte-ignore state_referenced_locally
  const shown = year ?? cellYear()
  if (shown === undefined)
    throw new Error("<YearPicker.Year> needs a year or a <YearPicker.Cell> around it")
  const part = useYearPicker().year(shown)
</script>

<Part of={part} tag="button" {...rest} />
