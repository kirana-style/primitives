<script lang="ts">
  import { fromSignal } from "../runtime.svelte.ts"
  import { useYearPicker } from "./context.ts"
  import type { RowsProps } from "./types.ts"

  // Its snippet once for each row of the page shown.
  let { children }: RowsProps = $props()
  const rows = fromSignal(useYearPicker().rows)
</script>

{#each rows.current as row (row[0]!.year)}{@render children(row)}{/each}
