<script lang="ts">
  import Part from "../Part.svelte"
  import { useMonthPicker } from "./context.ts"
  import type { GridProps } from "./types.ts"

  let props: GridProps = $props()
  const controller = useMonthPicker()
</script>

<Part of={controller.grid} tag="table" {...props} />
