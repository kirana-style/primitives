import { afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from "vite-plus/test"
import { userEvent } from "vite-plus/test/browser"

import { bind } from "../../packages/core/src/bind.ts"
import { details } from "../../packages/core/src/part.ts"
import { signal } from "../../packages/core/src/reactivity.ts"
import { createTooltip } from "../../packages/core/src/tooltip.ts"
import type { HoverPopupActions, HoverPopupProps } from "../../packages/core/src/tooltip.ts"
import { createHover } from "../../packages/core/src/services/hover.ts"
import type { HoverOptions } from "../../packages/core/src/services/hover.ts"
import { find, mount } from "./page.ts"

// The trigger, the popup under it, and the strip between them:
//   trigger  10..110 × 10..40
//   popup    10..110 × 60..110
const PAGE = `
  <button id="trigger" style="position: fixed; left: 10px; top: 10px; width: 100px; height: 30px">T</button>
  <div id="popup" style="position: fixed; left: 10px; top: 60px; width: 100px; height: 50px">P</div>`

type Handlers = Record<string, (event: never) => void>

function popup(options: Partial<HoverOptions> = {}) {
  const root = mount(PAGE)
  const open = signal(false)
  const reasons: string[] = []
  const hover = createHover({
    open,
    setOpen(next, by) {
      reasons.push(`${next ? "open" : "close"}: ${by.reason}`)
      open.set(next)
    },
    options: () => ({ delay: 600, closeDelay: 100, disabled: false, ...options }),
    trigger: () => find(root, "trigger"),
    popup: () => (open.peek() ? find(root, "popup") : undefined),
  })
  const handlers: Handlers = hover.handlers()
  const stop = hover.start()
  const pointer = (type: string, pointerType = "mouse") =>
    handlers[type]!(new PointerEvent(type, { pointerType }) as never)
  onTestFinished(() => {
    // The page's one open popup is module state: leave none behind.
    pointer("onPointerDown")
    stop()
  })
  return {
    root,
    open,
    reasons,
    hover,
    handlers,
    enter: (pointerType?: string) => pointer("onPointerEnter", pointerType),
    leave: () => pointer("onPointerLeave"),
    down: () => pointer("onPointerDown"),
    moveTo: (x: number, y: number) =>
      document.dispatchEvent(new PointerEvent("pointermove", { clientX: x, clientY: y })),
  }
}

// Each test starts long after the last: "one just closed" is the page's, shared by every popup.
let clock = Date.now()

describe("a popup that opens on hover", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date", "performance"] })
    clock += 60_000
    vi.setSystemTime(clock)
    // The clock the service reads starts again with each set of fake timers.
    vi.advanceTimersByTime(600_000)
  })
  afterEach(() => void vi.useRealTimers())

  it("opens once the pointer has rested on the trigger", () => {
    const { open, enter, hover } = popup()
    enter()
    vi.advanceTimersByTime(599)
    expect(open.peek()).toBe(false)
    vi.advanceTimersByTime(1)
    expect(open.peek()).toBe(true)
    expect(hover.instant.peek()).toBeUndefined()
  })

  it("stays closed when the pointer only passes over", () => {
    const { open, enter, leave } = popup()
    enter()
    vi.advanceTimersByTime(300)
    leave()
    vi.advanceTimersByTime(1000)
    expect(open.peek()).toBe(false)
  })

  it("waits as its trigger says, before what its root says", () => {
    const root = mount(`<button id="t">T</button>`)
    const made = createTooltip(signal<HoverPopupProps>({ id: "tip", delay: 600 }))
    onTestFinished(bind(find(root, "t"), made.trigger))
    onTestFinished(made.mount())
    const enter = () =>
      (made.trigger.props.peek().onPointerEnter as (event: PointerEvent) => void)(
        new PointerEvent("pointerenter", { pointerType: "mouse" })
      )
    onTestFinished(() => made.setOpen(false, details("test")))
    made.timing.set({ delay: 100 })
    enter()
    vi.advanceTimersByTime(99)
    expect(made.open.peek()).toBe(false)
    vi.advanceTimersByTime(1)
    expect(made.open.peek()).toBe(true)
  })

  it("opens at once with no delay", () => {
    const { open, enter } = popup({ delay: 0 })
    enter()
    expect(open.peek()).toBe(true)
  })

  it("does not open for a finger, or when disabled", () => {
    const touch = popup()
    touch.enter("touch")
    vi.advanceTimersByTime(1000)
    expect(touch.open.peek()).toBe(false)

    const off = popup({ disabled: true })
    off.enter()
    vi.advanceTimersByTime(1000)
    expect(off.open.peek()).toBe(false)
  })

  it("closes a moment after the pointer leaves both the trigger and the popup", () => {
    const { open, enter, moveTo, reasons } = popup({ delay: 0 })
    enter()
    moveTo(300, 300)
    vi.advanceTimersByTime(99)
    expect(open.peek()).toBe(true)
    vi.advanceTimersByTime(1)
    expect(open.peek()).toBe(false)
    expect(reasons).toEqual(["open: trigger-hover", "close: trigger-hover"])
  })

  it("stays open on the trigger, on the popup, and on the way between them", () => {
    const { open, enter, moveTo } = popup({ delay: 0 })
    enter()
    for (const [x, y] of [
      [50, 20],
      [50, 50],
      [50, 80],
    ] as const) {
      moveTo(x, y)
      vi.advanceTimersByTime(500)
      expect(open.peek()).toBe(true)
    }
    // Beside the strip, at its height.
    moveTo(200, 50)
    vi.advanceTimersByTime(100)
    expect(open.peek()).toBe(false)
  })

  it("stays open when the pointer comes back in time", () => {
    const { open, enter, moveTo } = popup({ delay: 0 })
    enter()
    moveTo(300, 300)
    vi.advanceTimersByTime(60)
    moveTo(50, 80)
    vi.advanceTimersByTime(500)
    expect(open.peek()).toBe(true)
  })

  it("closes at a press on the trigger, and says so", () => {
    const { open, enter, down, hover, reasons } = popup({ delay: 0 })
    enter()
    down()
    expect(open.peek()).toBe(false)
    expect(hover.instant.peek()).toBe("dismiss")
    expect(reasons.at(-1)).toBe("close: trigger-press")
  })

  it("opens the next one at once just after one closed, and waits again later", () => {
    const first = popup()
    first.enter()
    vi.advanceTimersByTime(600)
    first.down()

    const second = popup()
    vi.advanceTimersByTime(300)
    second.enter()
    expect(second.open.peek()).toBe(true)
    expect(second.hover.instant.peek()).toBe("delay")
    second.down()

    const third = popup()
    vi.advanceTimersByTime(401)
    third.enter()
    expect(third.open.peek()).toBe(false)
    vi.advanceTimersByTime(600)
    expect(third.open.peek()).toBe(true)
  })

  it("closes the open one when the pointer reaches another's trigger", () => {
    const first = popup({ delay: 0 })
    first.enter()
    const second = popup()
    second.enter()
    expect(first.open.peek()).toBe(false)
    expect(first.reasons.at(-1)).toBe("close: sibling-open")
    expect(second.open.peek()).toBe(true)
  })

  it("stops following the pointer when it is stopped", () => {
    const root = mount(PAGE)
    const open = signal(true)
    const hover = createHover({
      open,
      setOpen: (next) => open.set(next),
      options: () => ({ delay: 0, closeDelay: 0, disabled: false }),
      trigger: () => find(root, "trigger"),
      popup: () => find(root, "popup"),
    })
    const stop = hover.start()
    stop()
    document.dispatchEvent(new PointerEvent("pointermove", { clientX: 300, clientY: 300 }))
    expect(open.peek()).toBe(true)
  })

  it("forgets a popup that was taken over: its wait ends, and it is not the one to close", () => {
    // A wait that has not ended: a press opened the popup meanwhile.
    const waiting = popup()
    waiting.enter()
    vi.advanceTimersByTime(300)
    waiting.hover.forget()
    vi.advanceTimersByTime(1000)
    expect(waiting.open.peek()).toBe(false)
    // One the pointer opened and a press kept: the next popup's trigger does not close it,
    // and waits its own wait, as after any popup that is not the pointer's.
    const kept = popup({ delay: 0 })
    kept.enter()
    expect(kept.open.peek()).toBe(true)
    kept.hover.forget()
    const next = popup()
    next.enter()
    expect(kept.open.peek()).toBe(true)
    expect(next.open.peek()).toBe(false)
    vi.advanceTimersByTime(600)
    expect(next.open.peek()).toBe(true)
  })
})

describe("a tooltip's handle", () => {
  let later = 600_000
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date", "performance"] })
    clock += 60_000
    vi.setSystemTime(clock)
    // Each test begins later on the service's clock than the one before closed its tooltip.
    vi.advanceTimersByTime((later += 600_000))
  })
  afterEach(() => void vi.useRealTimers())

  function tooltip(given: Partial<HoverPopupProps> = {}) {
    const root = mount(PAGE)
    const ref: { current: HoverPopupActions | null } = { current: null }
    const reasons: string[] = []
    const props = signal<HoverPopupProps>({
      id: "th",
      actionsRef: ref,
      onOpenChange: (open, by) => void reasons.push(`${open ? "open" : "close"}: ${by.reason}`),
      ...given,
    })
    const made = createTooltip(props)
    const trigger = find(root, "trigger")
    onTestFinished(bind(trigger, made.trigger))
    onTestFinished(bind(find(root, "popup"), made.popup))
    onTestFinished(made.mount())
    onTestFinished(() => made.setOpen(false, details("test")))
    const pointer = (type: string) =>
      trigger.dispatchEvent(new PointerEvent(type, { pointerType: "mouse" }))
    const moveTo = (x: number, y: number) =>
      document.dispatchEvent(new PointerEvent("pointermove", { clientX: x, clientY: y }))
    return { made, props, trigger, reasons, pointer, moveTo, handle: ref.current! }
  }

  it("opens it with no wait and closes it, and says whether it is open", () => {
    const { handle, reasons } = tooltip({ disabled: true })
    const heard: boolean[] = []
    onTestFinished(handle.subscribe((state) => void heard.push(state.open)))
    expect(handle.state()).toEqual({ open: false })
    handle.open()
    expect(handle.state()).toEqual({ open: true })
    handle.open()
    handle.close()
    expect(heard).toEqual([true, false])
    expect(reasons).toEqual(["open: imperative-action", "close: imperative-action"])
  })

  it("keeps it open while the pointer moves elsewhere, until it has come and left", () => {
    const { handle, reasons, moveTo } = tooltip()
    handle.open()
    moveTo(400, 400)
    vi.advanceTimersByTime(1000)
    moveTo(500, 300)
    expect(handle.state().open).toBe(true)
    // Onto the popup, and off it: now it is the pointer's.
    moveTo(50, 80)
    moveTo(400, 400)
    expect(handle.state().open).toBe(false)
    expect(reasons).toEqual(["open: imperative-action", "close: trigger-hover"])
  })

  it("closes as the pointer leaves the trigger it was on when its caller opened it", () => {
    const { handle, pointer, moveTo } = tooltip()
    pointer("pointerenter")
    pointer("pointerdown")
    handle.open()
    expect(handle.state().open).toBe(true)
    pointer("pointerleave")
    moveTo(400, 400)
    expect(handle.state().open).toBe(false)
  })

  it("keeps one the pointer is resting to open from opening", () => {
    const { handle, pointer, reasons } = tooltip({ delay: 100 })
    pointer("pointerenter")
    vi.advanceTimersByTime(50)
    handle.close()
    vi.advanceTimersByTime(1000)
    expect(handle.state().open).toBe(false)
    expect(reasons).toEqual([])
  })

  it("refused, leaves the next opening the pointer's as any", () => {
    let refuse = true
    const { handle, pointer, moveTo } = tooltip({
      delay: 0,
      onOpenChange: (_open, by) => refuse && by.cancel(),
    })
    handle.open()
    expect(handle.state().open).toBe(false)
    refuse = false
    pointer("pointerenter")
    expect(handle.state().open).toBe(true)
    moveTo(400, 400)
    expect(handle.state().open).toBe(false)
  })

  it("keeps one that starts open, or that its caller holds open, as one its handle opened", () => {
    for (const given of [{ defaultOpen: true }, { open: true }]) {
      const { reasons, moveTo } = tooltip(given)
      moveTo(400, 400)
      vi.advanceTimersByTime(1000)
      moveTo(500, 300)
      expect(reasons).toEqual([])
      // Onto the popup, and off it: now it is the pointer's.
      moveTo(50, 80)
      moveTo(400, 400)
      expect(reasons).toEqual(["close: trigger-hover"])
    }
  })

  it("asks a caller who keeps it open once, and again when the pointer has come back", () => {
    const { reasons, moveTo } = tooltip({ open: true })
    moveTo(50, 80)
    moveTo(400, 400)
    moveTo(420, 400)
    moveTo(440, 400)
    expect(reasons).toEqual(["close: trigger-hover"])
    moveTo(50, 80)
    moveTo(400, 400)
    expect(reasons).toEqual(["close: trigger-hover", "close: trigger-hover"])
  })

  it("is the pointer's when it opened it and its caller holds it", () => {
    const { reasons, pointer, moveTo, props } = tooltip({ open: false, delay: 0 })
    pointer("pointerenter")
    // As a framework draws it: a moment after it was asked.
    props.set({ ...props.peek(), open: true })
    moveTo(400, 400)
    expect(reasons).toEqual(["open: trigger-hover", "close: trigger-hover"])
  })
})

describe("a popup that opens on focus", () => {
  it("opens at once for the keyboard's focus and closes when it leaves", async () => {
    const { root, open, handlers, hover, reasons } = popup()
    const trigger = find(root, "trigger")
    trigger.addEventListener("focusin", (event) => handlers.onFocus!(event as never))
    trigger.addEventListener("focusout", (event) => handlers.onBlur!(event as never))
    await userEvent.tab()
    expect(document.activeElement).toBe(trigger)
    expect(open.peek()).toBe(true)
    expect(hover.instant.peek()).toBe("focus")
    // While the keyboard holds it, the pointer moving away does not close it.
    document.dispatchEvent(new PointerEvent("pointermove", { clientX: 300, clientY: 300 }))
    expect(open.peek()).toBe(true)
    trigger.blur()
    expect(open.peek()).toBe(false)
    expect(reasons).toEqual(["open: trigger-focus", "close: trigger-focus"])
  })
})

describe("a tooltip, in Base UI's words", () => {
  it("says on its trigger when it is disabled, and fades and skips its arrow's motion with it", async () => {
    const root = mount(`
      <button id="t" style="position: fixed; left: 10px; top: 10px; width: 100px; height: 30px">T</button>
      <div id="pos"><div id="pop" style="width: 60px; height: 20px"><div id="arrow"></div></div></div>`)
    const props = signal<HoverPopupProps>({ id: "tip", disabled: true })
    const made = createTooltip(props)
    const trigger = find(root, "t")
    const positioner = find(root, "pos")
    const arrow = find(root, "arrow")
    // Found before it is bound: the popup takes an id of its own.
    const shown = find(root, "pop")
    const stops = [
      bind(trigger, made.trigger),
      bind(positioner, made.positioner),
      bind(shown, made.popup),
      bind(arrow, made.arrow),
      made.mount(),
    ]
    onTestFinished(() => {
      made.setOpen(false, details("test"))
      for (const stop of stops.reverse()) stop()
    })
    expect(trigger.hasAttribute("data-trigger-disabled")).toBe(true)
    props.set({ id: "tip" })
    expect(trigger.hasAttribute("data-trigger-disabled")).toBe(false)
    expect(arrow.hasAttribute("data-closed")).toBe(true)
    // Opened by focus: at once, and the arrow says so as its popup does.
    trigger.dispatchEvent(new FocusEvent("focus"))
    trigger.focus()
    await expect.poll(() => made.open.peek()).toBe(true)
    expect(arrow.hasAttribute("data-open")).toBe(true)
    expect(arrow.getAttribute("data-instant")).toBe(shown.getAttribute("data-instant"))
    expect(arrow.getAttribute("data-instant")).toBe("focus")
    // Its size on its positioner, and whether its trigger is in view.
    await expect.poll(() => positioner.style.getPropertyValue("--positioner-width")).toBe("60px")
    expect(positioner.style.getPropertyValue("--positioner-height")).toBe("20px")
    expect(positioner.hasAttribute("data-anchor-hidden")).toBe(false)
  })
})
