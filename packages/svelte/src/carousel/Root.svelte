<script lang="ts">
  import type { ChangeDetails } from "@kirana-ui/core"
  import { within } from "@kirana-ui/core"
  import type {
    CarouselIndexChangeReason,
    CarouselPlayingChangeReason,
  } from "@kirana-ui/core/reasons"
  import { createCarousel } from "@kirana-ui/core/carousel"

  import Part from "../Part.svelte"
  import { useDirectionAround } from "../direction/context.ts"
  import { controller, fromSignal } from "../runtime.svelte.ts"
  import type { ChildGiven } from "../types.ts"
  import { provide } from "./context.ts"
  import type { RootProps, RootState } from "./types.ts"

  let {
    index = $bindable(),
    defaultIndex,
    onIndexChange,
    count,
    orientation,
    loop,
    autoplay,
    playing = $bindable(),
    defaultPlaying,
    onPlayingChange,
    allowMouseDrag,
    actionsRef,
    labels,
    id,
    child,
    ...rest
  }: RootProps = $props()
  const generated = $props.id()
  const made = provide(
    controller(within(createCarousel, { direction: useDirectionAround() }), () => ({
      id: id ?? generated,
      index,
      defaultIndex,
      count,
      orientation,
      loop,
      autoplay,
      playing,
      defaultPlaying,
      allowMouseDrag,
      actionsRef,
      labels,
      onIndexChange: (next: number, details: ChangeDetails<CarouselIndexChangeReason>) => {
        onIndexChange?.(next, details)
        // Written back only to a caller who holds it: one who does not leaves it the part's.
        if (!details.canceled && index !== undefined) index = next
      },
      onPlayingChange: (next: boolean, details: ChangeDetails<CarouselPlayingChangeReason>) => {
        onPlayingChange?.(next, details)
        if (!details.canceled && playing !== undefined) playing = next
      },
    }))
  )
  // The carousel's own state beside what its attributes say, for a caller's `child`.
  const state = fromSignal(made.state)
</script>

{#snippet own(given: ChildGiven<RootState>)}
  {@render child?.({ ...given, state: { ...given.state, ...state.current } })}
{/snippet}

<Part of={made.root} tag="div" child={child ? own : undefined} {...rest} />
