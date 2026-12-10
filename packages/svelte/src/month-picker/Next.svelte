<script lang="ts">
  import Part from "../Part.svelte"
  import { useMonthPicker } from "./context.ts"
  import type { NextProps } from "./types.ts"

  let props: NextProps = $props()
  const controller = useMonthPicker()
</script>

<Part of={controller.next} tag="button" {...props} />
