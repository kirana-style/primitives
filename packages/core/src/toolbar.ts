import type { DirectionAround } from "./direction.ts"
import { flag } from "./part.ts"
import type { Part, PartProps } from "./part.ts"
import { computed, signal } from "./reactivity.ts"
import type { ReadonlySignal } from "./reactivity.ts"
import { createTabStop } from "./services/roving.ts"
import type { Orientation, TabStop } from "./services/roving.ts"

export interface ToolbarProps {
  /**
   * Whether the controls are laid out across (the default) or down: the arrows that move between
   * them follow.
   */
  orientation?: Orientation | undefined
  /** Whether the arrows go round from the last item to the first. Default: they do. */
  loopFocus?: boolean | undefined
  /**
   * Whether the arrows wrap from the last item to the first.
   * @deprecated Use `loopFocus`, which wins when both are given.
   */
  loop?: boolean | undefined
  /**
   * Disables every control of the toolbar: a button or an input as it is told to (focusable, by
   * default), a toggle and a toggle group, and a link, which says `aria-disabled` and does
   * nothing when pressed.
   */
  disabled?: boolean | undefined
}

export interface ToolbarItemOptions {
  /** Disables this control. */
  disabled?: boolean | undefined
  /**
   * Keeps this control focusable while disabled, as Base UI's: the arrows still reach it and it
   * still says what it is, but a press, a click and the keys (Tab apart) do nothing. Default
   * `true`. With `false`, a disabled control is the element's own `disabled`, and the arrows
   * pass it.
   */
  focusableWhenDisabled?: boolean | undefined
}

export interface ToolbarGroupOptions {
  /** Disables every control inside the group, as the toolbar's own `disabled` does. */
  disabled?: boolean | undefined
}

export interface Toolbar {
  readonly stop: TabStop
  /** Whether the controls made from it are disabled: the toolbar's, or a group's with it. */
  readonly disabled: ReadonlySignal<boolean>
  mount(): () => void
  readonly root: Part
  button(options?: () => ToolbarItemOptions): Part
  /**
   * A link. A link cannot be disabled the element's way: while the toolbar (or its group) is
   * disabled it says `aria-disabled`, a press does nothing, and the arrows still reach it, as a
   * disabled button's do by default.
   */
  link(): Part
  /** A text input: the arrows are its own until the caret is at an end. */
  input(options?: () => ToolbarItemOptions): Part
  /** Items that belong together; its `toolbar` makes the items inside it. */
  group(options?: () => ToolbarGroupOptions): ToolbarGroup
  readonly separator: Part
}

/** A group of a toolbar's items. */
export interface ToolbarGroup extends Part {
  /**
   * The toolbar as the items inside the group take it: the same stop and arrows, disabled
   * while the group or the toolbar is. Give it to the items (and toggles, toggle groups) inside.
   */
  readonly toolbar: Toolbar
}

const NOTHING = () => {}
const NO_OPTIONS = (): ToolbarItemOptions => ({})

/** Whether an arrow in a text input is still the text's: the caret is not at that end. */
function inText(event: KeyboardEvent): boolean {
  const target = event.target
  if (!(target instanceof HTMLInputElement) && !(target instanceof HTMLTextAreaElement))
    return false
  // A disabled input that keeps focus takes no keys: the arrows are the toolbar's.
  if (target.getAttribute("aria-disabled") === "true") return false
  if (event.key === "Home" || event.key === "End") return true
  const { selectionStart, selectionEnd, value } = target
  // An input with no caret to read (a number, a date) keeps its arrows.
  if (selectionStart === null || selectionEnd === null) return true
  if (selectionStart !== selectionEnd) return true
  const back = event.key === "ArrowLeft" || event.key === "ArrowUp"
  return back ? selectionStart > 0 : selectionStart < value.length
}

/**
 * A row of controls that is one stop for Tab: the arrows move between its buttons, links,
 * inputs and toggles.
 */
export function createToolbar(
  props: ReadonlySignal<ToolbarProps>,
  around: DirectionAround = {}
): Toolbar {
  const stop = createTabStop()
  const disabled = computed(() => Boolean(props.get().disabled))
  const orientation = computed(() => props.get().orientation ?? "horizontal")

  /**
   * An item: a stop of the toolbar's own, disabled with `within` (the toolbar, or the group it
   * is in). `extra` is given whether the element's own `disabled` is to be written.
   */
  function item(
    within: ReadonlySignal<boolean>,
    extra: (blocked: boolean) => PartProps,
    options: () => ToolbarItemOptions
  ): Part {
    const element = signal<HTMLElement | undefined>(undefined)
    return {
      props: computed(() => {
        const off = Boolean(options().disabled) || within.get()
        const focusable = options().focusableWhenDisabled ?? true
        // Disabled, and still focusable: what the element's own `disabled` would stop is
        // stopped here, and the arrows reach it (`data-focusable` tells the roving set so).
        const held = off && focusable
        const block = (event: Event) => {
          if (held) event.preventDefault()
        }
        return {
          ...extra(off && !focusable),
          "aria-disabled": held ? "true" : undefined,
          tabindex: stop.tabindex(element.get()),
          "data-orientation": orientation.get(),
          "data-disabled": flag(off),
          "data-focusable": flag(focusable),
          onFocus: (event: FocusEvent) => stop.focused(event.currentTarget as HTMLElement),
          onClick: block,
          onPointerDown: block,
          onKeyDown(event: KeyboardEvent) {
            // Tab leaves it; no other key does what it would.
            if (held && event.key !== "Tab") event.preventDefault()
          },
        }
      }),
      attach(target) {
        element.set(target)
        const leave = stop.join(target)
        return () => {
          leave()
          element.set(undefined)
        }
      },
    }
  }

  /** The toolbar as the items made under `within` take it: the root's, or a group's. */
  function scope(within: ReadonlySignal<boolean>): Toolbar {
    return {
      stop,
      disabled: within,
      mount: () => NOTHING,
      root,
      button: (options = () => ({})) =>
        item(within, (blocked) => ({ type: "button", disabled: flag(blocked) }), options),
      // A link has no `disabled` of its own: it keeps focus, as a button does by default.
      link: () => item(within, () => ({}), NO_OPTIONS),
      input: (options = () => ({})) =>
        item(within, (blocked) => ({ disabled: flag(blocked) }), options),
      group(options = () => ({})) {
        const off = computed(() => Boolean(options().disabled) || within.get())
        return {
          props: computed(() => ({
            role: "group",
            "data-orientation": orientation.get(),
            "data-disabled": flag(off.get()),
          })),
          attach: () => NOTHING,
          toolbar: scope(off),
        }
      },
      separator,
    }
  }

  const root: Part = {
    props: computed(() => ({
      role: "toolbar",
      "aria-orientation": orientation.get(),
      "data-orientation": orientation.get(),
      "data-disabled": flag(disabled.get()),
      onKeyDown(event: KeyboardEvent) {
        if (inText(event)) return
        stop.roving.move(event, {
          orientation: orientation.peek(),
          loop: props.peek().loopFocus ?? props.peek().loop ?? true,
          direction: around.direction,
        })
      },
    })),
    attach: () => NOTHING,
  }

  const separator: Part = {
    props: computed(() => {
      // Across the toolbar: a row's separator stands.
      const across = orientation.get() === "horizontal" ? "vertical" : "horizontal"
      return { role: "separator", "aria-orientation": across, "data-orientation": across }
    }),
    attach: () => NOTHING,
  }

  return scope(disabled)
}
