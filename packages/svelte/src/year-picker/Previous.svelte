<script lang="ts">
  import Part from "../Part.svelte"
  import { useYearPicker } from "./context.ts"
  import type { PreviousProps } from "./types.ts"

  let props: PreviousProps = $props()
  const controller = useYearPicker()
</script>

<Part of={controller.previous} tag="button" {...props} />
