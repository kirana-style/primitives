<script lang="ts">
  import { fromSignal } from "../runtime.svelte.ts"
  import { useMonthPicker } from "./context.ts"
  import type { RowsProps } from "./types.ts"

  // Its snippet once for each row of the year shown.
  let { children }: RowsProps = $props()
  const rows = fromSignal(useMonthPicker().rows)
</script>

{#each rows.current as row (row[0]!.month)}{@render children(row)}{/each}
