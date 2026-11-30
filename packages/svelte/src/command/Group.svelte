<script lang="ts">
  import Part from "../Part.svelte"
  import { toSignal } from "../runtime.svelte.ts"
  import { provideGroup, useCommand } from "./context.ts"
  import type { GroupProps } from "./types.ts"

  // Items under a `<Command.GroupHeading>`. Hidden while none of them is shown.
  let { id, alwaysRender, ...rest }: GroupProps = $props()
  const generated = $props.id()
  const options = toSignal(() => ({ alwaysRender }))
  // A group is its id for as long as it is in the page.
  // svelte-ignore state_referenced_locally
  const group = provideGroup(
    useCommand().group(id ?? generated, () => options.get().alwaysRender)
  )
</script>

<Part of={group.part} tag="div" {...rest} />
