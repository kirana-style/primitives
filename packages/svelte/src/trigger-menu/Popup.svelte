<script lang="ts">
  import Part from "../Part.svelte"
  import { useTriggerMenu } from "./context.ts"
  import type { PopupProps } from "./types.ts"

  let props: PopupProps = $props()
  const controller = useTriggerMenu()
</script>

<Part of={controller.popup} tag="div" {...props} />
