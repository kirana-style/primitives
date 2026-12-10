<script lang="ts">
  import Part from "../Part.svelte"
  import { useSegmentedControl } from "./context.ts"
  import type { IndicatorProps } from "./types.ts"

  let props: IndicatorProps = $props()
  const part = useSegmentedControl().indicator
</script>

<Part of={part} tag="span" {...props} />
