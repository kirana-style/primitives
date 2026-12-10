<script lang="ts">
  import Part from "../Part.svelte"
  import { useYearPicker } from "./context.ts"
  import type { InputProps } from "./types.ts"

  let props: InputProps = $props()
  const controller = useYearPicker()
</script>

<Part of={controller.input} tag="input" {...props} />
