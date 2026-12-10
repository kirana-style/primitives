<script lang="ts">
  import Part from "../Part.svelte"
  import { useYearPicker } from "./context.ts"
  import type { GridProps } from "./types.ts"

  let props: GridProps = $props()
  const controller = useYearPicker()
</script>

<Part of={controller.grid} tag="table" {...props} />
