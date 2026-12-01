<script lang="ts">
  import { within } from "@kirana-ui/core"
  import { createResizable } from "@kirana-ui/core/resizable"

  import Part from "../Part.svelte"
  import { useDirectionAround } from "../direction/context.ts"
  import { controller } from "../runtime.svelte.ts"
  import { provide } from "./context.ts"
  import type { GroupProps } from "./types.ts"

  let {
    orientation,
    onSizesChange,
    onLayoutChange,
    defaultLayout,
    actionsRef,
    keyboardStep,
    disabled,
    id,
    ...rest
  }: GroupProps = $props()
  const generated = $props.id()
  const made = provide(
    controller(within(createResizable, { direction: useDirectionAround() }), () => ({
      id: id ?? generated,
      orientation,
      keyboardStep,
      disabled,
      onSizesChange,
      onLayoutChange,
      defaultLayout,
      actionsRef,
    }))
  )
</script>

<Part of={made.group} tag="div" {...rest} />
