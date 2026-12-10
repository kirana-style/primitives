import { bindable } from "./bindable.ts"
import { flag } from "./part.ts"
import type { ChangeDetails, Part } from "./part.ts"
import type { HoverPopupOpenChangeReason } from "./reasons.ts"
import { computed, signal } from "./reactivity.ts"
import type { ReadonlySignal, Signal } from "./reactivity.ts"
import { createHover } from "./services/hover.ts"
import { popupSize } from "./services/popup-size.ts"
import { createPopup } from "./services/popup.ts"
import { createPlacement } from "./services/position.ts"
import type { PositionOptions } from "./services/position.ts"

export interface HoverPopupProps {
  id: string
  /** Whether it is open, when the caller holds it. */
  open?: boolean | undefined
  /** Whether it starts open, when the caller does not hold `open`. Read once. */
  defaultOpen?: boolean | undefined
  /** Heard as it is about to open or close: `details.cancel()` keeps it as it was. */
  onOpenChange?:
    | ((open: boolean, details: ChangeDetails<HoverPopupOpenChangeReason>) => void)
    | undefined
  /** How long the pointer rests on the trigger before the popup opens, in milliseconds. */
  delay?: number | undefined
  /** How long after the pointer leaves the popup closes, in milliseconds. */
  closeDelay?: number | undefined
  /** Disabled: the pointer and focus do not open it. */
  disabled?: boolean | undefined
}

export interface HoverPopup {
  readonly open: ReadonlySignal<boolean>
  readonly mounted: ReadonlySignal<boolean>
  setOpen(open: boolean, details: ChangeDetails): void
  /** Where the positioner goes; its part's adapter writes its own props here. */
  readonly positioning: Signal<Partial<PositionOptions>>
  /**
   * The trigger's own waits, which come before the root's; its part's adapter writes them
   * here.
   */
  readonly timing: Signal<{ delay?: number | undefined; closeDelay?: number | undefined }>
  mount(): () => void
  readonly trigger: Part
  readonly positioner: Part
  readonly popup: Part
  /** An element that points at the trigger, placed along the popup's edge. */
  readonly arrow: Part
}

/**
 * What a tooltip and a hover card share: a popup placed against its trigger that the pointer or
 * the keyboard's focus opens. They differ in what the popup is to the trigger (a description, or
 * a preview of where a link goes) and in how long they wait.
 */
export function createHoverPopup(
  props: ReadonlySignal<HoverPopupProps>,
  kind: {
    name: string
    delay: number
    closeDelay: number
    describes: boolean
    /** The trigger's element: a tooltip's is a button, a hover card's a link. */
    trigger: "button" | "a"
  }
): HoverPopup {
  const id = props.peek().id
  const popupId = `${id}-popup`
  const open = bindable<boolean, HoverPopupOpenChangeReason>({
    value: () => props.get().open,
    defaultValue: props.peek().defaultOpen ?? false,
    onChange: (value, by) => props.peek().onOpenChange?.(value, by),
  })
  let element: HTMLElement | undefined

  const setOpen = (next: boolean, by: ChangeDetails<HoverPopupOpenChangeReason>) =>
    open.set(next, by)
  const placement = createPlacement({ side: "top" })
  const timing = signal<{ delay?: number | undefined; closeDelay?: number | undefined }>({})
  const popup = createPopup({
    open,
    setOpen,
    kind: kind.name,
    // Escape only: a press outside is not this popup's business, and focus stays where it is.
    outsidePress: () => false,
    placement,
    size: popupSize(),
  })
  const hover = createHover({
    open,
    setOpen,
    options: () => ({
      delay: timing.peek().delay ?? props.peek().delay ?? kind.delay,
      closeDelay: timing.peek().closeDelay ?? props.peek().closeDelay ?? kind.closeDelay,
      disabled: Boolean(props.peek().disabled),
    }),
    trigger: popup.trigger,
    popup: () => element,
  })

  return {
    open,
    mounted: popup.mounted,
    setOpen,
    positioning: placement.positioning,
    timing,
    mount() {
      const stops = [popup.start(), hover.start()]
      return () => {
        for (const stop of stops) stop()
      }
    },
    trigger: {
      props: computed(() => ({
        // A button with no type submits the form it is in; a link takes none.
        type: kind.trigger === "button" ? "button" : undefined,
        // A tooltip is the trigger's description while it shows, and only then.
        "aria-describedby": kind.describes && popup.mounted.get() ? popupId : undefined,
        "data-popup-open": flag(open.get()),
        // A tooltip says its trigger opens nothing: Base UI's name, which the hover card has not.
        "data-trigger-disabled": kind.describes ? flag(props.get().disabled) : undefined,
        ...hover.handlers(),
      })),
      attach: (given) => popup.attachTrigger(given),
    },
    positioner: popup.positioner,
    popup: {
      props: computed(() => ({
        id: popupId,
        role: kind.describes ? "tooltip" : undefined,
        ...popup.state(),
        "data-instant": hover.instant.get(),
        ...popup.placed(),
      })),
      attach(given) {
        element = given
        const detach = popup.attach(given)
        return () => {
          detach()
          if (element === given) element = undefined
        }
      },
    },
    // A tooltip's arrow skips the motion when its popup does.
    arrow: kind.describes
      ? {
          props: computed(() => ({
            ...popup.arrow.props.get(),
            "data-instant": hover.instant.get(),
          })),
          attach: popup.arrow.attach,
        }
      : popup.arrow,
  }
}
