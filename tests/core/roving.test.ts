import { describe, expect, it, onTestFinished } from "vite-plus/test"
import { userEvent } from "vite-plus/test/browser"

import type { Direction } from "../../packages/core/src/direction.ts"
import { computed, effect, signal } from "../../packages/core/src/reactivity.ts"
import type { ReadonlySignal } from "../../packages/core/src/reactivity.ts"
import { createRoving, createTabStop, stepTo } from "../../packages/core/src/services/roving.ts"
import type { Orientation } from "../../packages/core/src/services/roving.ts"
import { find, focused, mount } from "./page.ts"

const ROW = `
  <div id="set">
    <button id="a">A</button>
    <button id="b">B</button>
    <button id="off" disabled>Off</button>
    <button id="c">C</button>
    <button id="soft" aria-disabled="true">Soft</button>
    <input id="other" />
  </div>`

function row(
  options: {
    orientation?: Orientation | "both"
    loop?: boolean
    direction?: ReadonlySignal<Direction>
    dir?: Direction
  } = {}
) {
  const root = mount(ROW)
  const set = find(root, "set")
  if (options.dir) set.setAttribute("dir", options.dir)
  const roving = createRoving()
  const moved: (string | undefined)[] = []
  // Registered out of order: the page's order is what the arrows follow.
  for (const id of ["soft", "c", "off", "b", "a"]) roving.register(find(root, id))
  set.addEventListener("keydown", (event) => {
    const { orientation = "horizontal", loop, direction } = options
    moved.push(
      roving.move(event, { orientation, ...(loop === undefined ? {} : { loop }), direction })?.id
    )
  })
  return { root, roving, moved }
}

const press = (key: string) => userEvent.keyboard(`{${key}}`)

describe("roving focus", () => {
  it("moves in the page's order, past what is disabled, and wraps", async () => {
    const { root, roving, moved } = row()
    expect(roving.enabled().map((each) => each.id)).toEqual(["a", "b", "c"])
    find(root, "a").focus()
    await press("ArrowRight")
    expect(focused()).toBe("b")
    await press("ArrowRight")
    expect(focused()).toBe("c")
    await press("ArrowRight")
    expect(focused()).toBe("a")
    await press("ArrowLeft")
    expect(focused()).toBe("c")
    expect(moved).toEqual(["b", "c", "a", "c"])
  })

  it("stops at the ends when it does not loop", async () => {
    const { root } = row({ loop: false })
    find(root, "c").focus()
    await press("ArrowRight")
    expect(focused()).toBe("c")
    find(root, "a").focus()
    await press("ArrowLeft")
    expect(focused()).toBe("a")
  })

  it("goes to the first and the last with Home and End", async () => {
    const { root } = row()
    find(root, "b").focus()
    await press("End")
    expect(focused()).toBe("c")
    await press("Home")
    expect(focused()).toBe("a")
  })

  it("answers only the arrows of its orientation", async () => {
    const { root, moved } = row({ orientation: "vertical" })
    find(root, "a").focus()
    await press("ArrowRight")
    expect(focused()).toBe("a")
    await press("ArrowDown")
    expect(focused()).toBe("b")
    await press("ArrowUp")
    expect(focused()).toBe("a")
    expect(moved).toEqual([undefined, "b", "a"])
  })

  it("takes both axes when asked", async () => {
    const { root } = row({ orientation: "both" })
    find(root, "a").focus()
    await press("ArrowDown")
    expect(focused()).toBe("b")
    await press("ArrowRight")
    expect(focused()).toBe("c")
  })

  it("turns left and right around where the page reads right to left", async () => {
    const { root } = row({ dir: "rtl" })
    find(root, "a").focus()
    await press("ArrowLeft")
    expect(focused()).toBe("b")
    await press("ArrowRight")
    expect(focused()).toBe("a")
  })

  it("follows a provider's direction before the page's, as it changes", async () => {
    const direction = signal<Direction>("ltr")
    const { root } = row({ dir: "rtl", direction })
    find(root, "a").focus()
    await press("ArrowRight")
    expect(focused()).toBe("b")
    direction.set("rtl")
    await press("ArrowRight")
    expect(focused()).toBe("a")
  })

  it("leaves a key from outside the set alone", async () => {
    const { root, moved } = row()
    find(root, "other").focus()
    await press("ArrowRight")
    await press("Home")
    expect(focused()).toBe("other")
    expect(moved).toEqual([undefined, undefined])
  })

  it("forgets an element that leaves", () => {
    const root = mount(`<button id="a">A</button><button id="b">B</button>`)
    const roving = createRoving()
    roving.register(find(root, "a"))
    const leave = roving.register(find(root, "b"))
    leave()
    expect(roving.enabled().map((each) => each.id)).toEqual(["a"])
    find(root, "a").remove()
    expect(roving.enabled()).toEqual([])
  })
})

describe("one stop for Tab", () => {
  const SET = `
    <button id="before">Before</button>
    <div id="set">
      <button id="a">A</button>
      <button id="off" disabled>Off</button>
      <button id="b">B</button>
      <button id="c">C</button>
    </div>
    <button id="after">After</button>`

  /** Each element's `tabindex` written by an effect, as a part's binding writes it. */
  function draw(element: HTMLElement, tabindex: () => "0" | "-1") {
    const value = computed(tabindex)
    onTestFinished(effect(() => element.setAttribute("tabindex", value.get())))
  }

  const tick = () => new Promise((resolve) => setTimeout(resolve))

  it("is the first element that can take focus, with elements joined as an author joins them", async () => {
    const root = mount(SET)
    const stop = createTabStop()
    const ids = ["a", "off", "b", "c"]
    const known = new Map(ids.map((id) => [id, signal<HTMLElement | undefined>(undefined)]))
    // Before any element is known, a set made with no items cannot say which is first.
    expect(stop.tabindex(undefined)).toBe("0")
    for (const id of ids) draw(find(root, id), () => stop.tabindex(known.get(id)!.get()))
    // Joined out of the page's order.
    for (const id of [...ids].reverse()) {
      known.get(id)!.set(find(root, id))
      onTestFinished(stop.join(find(root, id)))
    }
    await tick()
    const stops = () => ids.map((id) => find(root, id).getAttribute("tabindex"))
    expect(stops()).toEqual(["0", "-1", "-1", "-1"])
    // An element not joined yet is no stop while the set has others.
    expect(stop.tabindex(undefined)).toBe("-1")
    find(root, "after").focus()
    await userEvent.keyboard("{Shift>}{Tab}{/Shift}")
    expect(focused()).toBe("a")
    find(root, "c").focus()
    stop.focused(find(root, "c"))
    expect(stops()).toEqual(["-1", "-1", "-1", "0"])
  })

  it("is the first item made that can take focus until one is in the page, then the page's first", async () => {
    const root = mount(SET)
    const stop = createTabStop()
    const off = signal(true)
    // Made in the page's order, as a server makes them: the second cannot take focus.
    const items = [stop.item(), stop.item(() => off.get()), stop.item(), stop.item()]
    const ids = ["a", "off", "b", "c"]
    expect(items.map((item) => item.tabindex())).toEqual(["0", "-1", "-1", "-1"])
    for (const [at, id] of ids.entries()) draw(find(root, id), () => items[at]!.tabindex())
    // The first leaves before it is in the page, as a framework drops a part it made: the next
    // that can take focus is the stop.
    const first = items[0]!.join(find(root, "a"))
    first()
    find(root, "a").remove()
    await tick()
    expect(items.slice(1).map((item) => item.tabindex())).toEqual(["-1", "0", "-1"])
    // In the page, by the page's order: the last joined first.
    onTestFinished(items[3]!.join(find(root, "c")))
    onTestFinished(items[2]!.join(find(root, "b")))
    onTestFinished(items[1]!.join(find(root, "off")))
    await tick()
    expect(["off", "b", "c"].map((id) => find(root, id).getAttribute("tabindex"))).toEqual([
      "-1",
      "0",
      "-1",
    ])
    // Enabled, the one before it is the stop, followed as it changes.
    find(root, "off").removeAttribute("disabled")
    off.set(false)
    expect(["off", "b", "c"].map((id) => find(root, id).getAttribute("tabindex"))).toEqual([
      "0",
      "-1",
      "-1",
    ])
  })
})

describe("a step in a list", () => {
  it("wraps or stays on the end", () => {
    expect(stepTo(3, 2, 1, true)).toBe(0)
    expect(stepTo(3, 0, -1, true)).toBe(2)
    expect(stepTo(3, 2, 1, false)).toBe(2)
    expect(stepTo(3, 0, -1, false)).toBe(0)
    expect(stepTo(3, 1, "first", false)).toBe(0)
    expect(stepTo(3, 1, "last", true)).toBe(2)
  })

  it("starts at the first row from none", () => {
    expect(stepTo(3, -1, 1, false)).toBe(0)
    expect(stepTo(3, -1, 1, true)).toBe(0)
  })
})
