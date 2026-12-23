<script lang="ts">
  import { defined } from "@kirana-ui/core"

  import Part from "../Part.svelte"
  import { remade, toSignal } from "../runtime.svelte.ts"
  import { useTabs } from "./context.ts"
  import type { TabProps } from "./types.ts"

  let { value, disabled, ...rest }: TabProps = $props()
  const options = toSignal(() => ({ disabled: disabled ?? undefined }))
  const tabs = useTabs()
  // Made again for another value: a page that keeps its tabs by place gives one another.
  const part = remade(
    () => value,
    (now) => tabs.tab(now, () => defined(options.get()))
  )
</script>

<Part of={part.current} tag="button" {...rest} />
