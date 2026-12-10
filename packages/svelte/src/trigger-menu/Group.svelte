<script lang="ts">
  import Part from "../Part.svelte"
  import { toSignal } from "../runtime.svelte.ts"
  import { provideGroup, useTriggerMenu } from "./context.ts"
  import type { GroupProps } from "./types.ts"

  // Items that belong together, named by their `GroupLabel`. Hidden while none is shown.
  let { id, trigger, ...rest }: GroupProps = $props()
  const generated = $props.id()
  const options = toSignal(() => ({ trigger }))
  // A group is its id for as long as it is in the page.
  // svelte-ignore state_referenced_locally
  const group = provideGroup(
    useTriggerMenu().group(id ?? generated, () => options.get().trigger)
  )
</script>

<Part of={group.part} tag="div" {...rest} />
