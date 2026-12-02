<!-- A trigger of the page's own that spreads its props on the part: its caller's attachments too. -->
<script lang="ts">
  import { Popover } from "@kirana-ui/svelte"
  import type { ComponentProps } from "svelte"

  let props: ComponentProps<typeof Popover.Trigger> = $props()
</script>

<Popover.Trigger {...props} />
