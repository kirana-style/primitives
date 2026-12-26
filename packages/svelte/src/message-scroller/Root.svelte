<script lang="ts">
  import { createMessageScroller } from "@kirana-ui/core/message-scroller"

  import Part from "../Part.svelte"
  import { controller, fromSignal } from "../runtime.svelte.ts"
  import type { ChildGiven } from "../types.ts"
  import { provide } from "./context.ts"
  import type { RootProps, RootState } from "./types.ts"

  let {
    initial,
    threshold,
    follow,
    scrollMargin,
    peek,
    keepPlace,
    labels,
    onAtBottomChange,
    onAtTopChange,
    onCurrentItemChange,
    onItemsInViewChange,
    actionsRef,
    id,
    child,
    ...rest
  }: RootProps = $props()
  const generated = $props.id()
  const made = provide(
    controller(createMessageScroller, () => ({
      id: id ?? generated,
      initial,
      threshold,
      follow,
      scrollMargin,
      peek,
      keepPlace,
      labels,
      onAtBottomChange,
      onAtTopChange,
      onCurrentItemChange,
      onItemsInViewChange,
      actionsRef,
    }))
  )
  // Where the reader is beside what its attributes say, for a caller's `child`.
  const state = fromSignal(made.state)
</script>

{#snippet own(given: ChildGiven<RootState>)}
  {@render child?.({ ...given, state: { ...given.state, ...state.current } })}
{/snippet}

<Part of={made.root} tag="div" child={child ? own : undefined} {...rest} />
