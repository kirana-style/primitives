<script lang="ts">
  import Part from "../Part.svelte"
  import { useMonthPicker } from "./context.ts"
  import type { PreviousProps } from "./types.ts"

  let props: PreviousProps = $props()
  const controller = useMonthPicker()
</script>

<Part of={controller.previous} tag="button" {...props} />
