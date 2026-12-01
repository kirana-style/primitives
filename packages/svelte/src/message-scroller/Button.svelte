<script lang="ts">
  import Part from "../Part.svelte"
  import { useScroller } from "./context.ts"
  import type { ButtonProps } from "./types.ts"

  let { direction, ...props }: ButtonProps = $props()
  // A button goes its way for as long as it is in the page.
  // svelte-ignore state_referenced_locally
  const part = useScroller().buttonTo(direction ?? "bottom")
</script>

<Part of={part} tag="button" {...props} />
