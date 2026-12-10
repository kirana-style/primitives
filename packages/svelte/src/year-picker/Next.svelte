<script lang="ts">
  import Part from "../Part.svelte"
  import { useYearPicker } from "./context.ts"
  import type { NextProps } from "./types.ts"

  let props: NextProps = $props()
  const controller = useYearPicker()
</script>

<Part of={controller.next} tag="button" {...props} />
