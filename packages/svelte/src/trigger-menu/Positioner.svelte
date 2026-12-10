<script lang="ts">
  import Placed from "../Positioner.svelte"
  import { useTriggerMenu } from "./context.ts"
  import type { PositionerProps } from "./types.ts"

  let props: PositionerProps = $props()
  const controller = useTriggerMenu()
</script>

<Placed placed={controller} {...props} />
