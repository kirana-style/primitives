<script lang="ts">
  import Part from "../Part.svelte"
  import { useMonthPicker } from "./context.ts"
  import type { InputProps } from "./types.ts"

  let props: InputProps = $props()
  const controller = useMonthPicker()
</script>

<Part of={controller.input} tag="input" {...props} />
