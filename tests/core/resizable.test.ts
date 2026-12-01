import { describe, expect, it, onTestFinished } from "vite-plus/test"
import { userEvent } from "vite-plus/test/browser"

import { bind } from "../../packages/core/src/bind.ts"
import { signal } from "../../packages/core/src/reactivity.ts"
import { createResizable } from "../../packages/core/src/resizable.ts"
import type {
  ResizableActions,
  ResizableLayout,
  ResizablePanelOptions,
  ResizableProps,
} from "../../packages/core/src/resizable.ts"
import { find, mount, style } from "./page.ts"

const PAGE = `
  <div id="group">
    <div id="a">A</div><div id="h1" class="bar"></div>
    <div id="b">B</div><div id="h2" class="bar"></div>
    <div id="c">C</div>
  </div>`

function panels(given: Partial<ResizableProps> = {}, dir?: "rtl") {
  style(`
    #group { display: flex; width: 620px; height: 100px; }
    #group[data-orientation="vertical"] { flex-direction: column; width: 100px; height: 620px; }
    .bar { flex: 0 0 10px; }
    #group > div { min-width: 0; min-height: 0; overflow: hidden; }`)
  const root = mount(PAGE)
  if (dir) root.setAttribute("dir", dir)
  const heard: number[][] = []
  const made = createResizable(
    signal<ResizableProps>({
      id: "group",
      onSizesChange: (next) => void heard.push(next),
      ...given,
    })
  )
  onTestFinished(bind(find(root, "group"), made.group))
  onTestFinished(
    bind(
      find(root, "a"),
      made.panel(() => ({ defaultSize: 25, minSize: 10 }))
    )
  )
  onTestFinished(
    bind(
      find(root, "b"),
      made.panel(() => ({ defaultSize: 50 }))
    )
  )
  onTestFinished(
    bind(
      find(root, "c"),
      made.panel(() => ({ defaultSize: 25, maxSize: 40 }))
    )
  )
  onTestFinished(bind(find(root, "h1"), made.handle()))
  onTestFinished(bind(find(root, "h2"), made.handle()))
  const widths = () =>
    ["a", "b", "c"].map((id) => Math.round(find(root, id).getBoundingClientRect().width))
  const shares = () => made.sizes.peek().map((each) => Math.round(each))
  return { root, made, heard, widths, shares }
}

const press = (key: string) => userEvent.keyboard(`{${key}}`)
const settled = () => new Promise((resolve) => setTimeout(resolve, 20))
const pointer = (target: Element, type: string, x: number, y = 0) =>
  target.dispatchEvent(
    new PointerEvent(type, {
      clientX: x,
      clientY: y,
      button: 0,
      pointerId: 1,
      bubbles: true,
      cancelable: true,
    })
  )

describe("resizable panels", () => {
  it("keep their share whatever they hold, with nothing from the design but the flex box", async () => {
    // What a design gives a group and nothing more: the panels' minimums are the library's.
    style(`#wide { display: flex; width: 350px; } .content { width: 200px; height: 10px; }`)
    const root = mount(`
      <div id="wide">
        <div id="w1"><div class="content"></div></div>
        <div id="w2"><div class="content"></div></div>
      </div>`)
    const made = createResizable(signal<ResizableProps>({ id: "wide" }))
    onTestFinished(bind(find(root, "wide"), made.group))
    onTestFinished(
      bind(
        find(root, "w1"),
        made.panel(() => ({ defaultSize: 25 }))
      )
    )
    onTestFinished(
      bind(
        find(root, "w2"),
        made.panel(() => ({ defaultSize: 75 }))
      )
    )
    await settled()
    const width = (id: string) => find(root, id).getBoundingClientRect().width
    expect([width("w1"), width("w2")]).toEqual([87.5, 262.5])
  })

  it("share what the bars leave, by what each began with", async () => {
    const { root, widths, shares } = panels()
    await settled()
    // 600 pixels are left by two bars of 10.
    expect(widths()).toEqual([150, 300, 150])
    expect(shares()).toEqual([25, 50, 25])
    const bar = find(root, "h1")
    expect(bar.getAttribute("role")).toBe("separator")
    // Between panels side by side, the bar stands: said once, by the group.
    expect(bar.getAttribute("aria-orientation")).toBe("vertical")
    expect(bar.getAttribute("aria-valuenow")).toBe("25")
    expect(bar.getAttribute("aria-valuemin")).toBe("10")
    expect(find(root, "a").style.getPropertyValue("--panel-size")).toBe("25")
  })

  it("a dragged bar gives one panel what it takes from the next", async () => {
    const { root, widths, shares, heard } = panels()
    await settled()
    const bar = find(root, "h1")
    pointer(bar, "pointerdown", 150)
    expect(bar.hasAttribute("data-dragging")).toBe(true)
    // 62 pixels of 620: ten hundredths.
    pointer(bar, "pointermove", 212)
    await settled()
    expect(shares()).toEqual([35, 40, 25])
    expect(widths()).toEqual([210, 240, 150])
    pointer(bar, "pointerup", 212)
    expect(bar.hasAttribute("data-dragging")).toBe(false)
    pointer(bar, "pointermove", 400)
    expect(shares()).toEqual([35, 40, 25])
    expect(heard.length).toBe(1)
  })

  it("stays within what each panel allows", async () => {
    const { root, shares } = panels()
    await settled()
    const first = find(root, "h1")
    pointer(first, "pointerdown", 150)
    pointer(first, "pointermove", -500)
    // The first panel's least.
    expect(shares()).toEqual([10, 65, 25])
    pointer(first, "pointerup", -500)
    const second = find(root, "h2")
    pointer(second, "pointerdown", 400)
    pointer(second, "pointermove", 0)
    // The last panel's most.
    expect(shares()).toEqual([10, 50, 40])
  })

  it("moves with the arrows, Home and End, in the reading direction", async () => {
    const { root, shares } = panels()
    await settled()
    find(root, "h1").focus()
    await press("ArrowRight")
    expect(shares()).toEqual([35, 40, 25])
    await press("ArrowLeft")
    await press("ArrowLeft")
    expect(shares()).toEqual([15, 60, 25])
    await press("Home")
    expect(shares()).toEqual([10, 65, 25])
    await press("End")
    expect(shares()).toEqual([75, 0, 25])
    const rtl = panels({}, "rtl")
    await settled()
    find(rtl.root, "h1").focus()
    await press("ArrowLeft")
    expect(rtl.shares()).toEqual([35, 40, 25])
  })

  it("one over the other, the bars lie and the arrows go down", async () => {
    const { root, shares } = panels({ orientation: "vertical" })
    await settled()
    const bar = find(root, "h1")
    expect(bar.getAttribute("aria-orientation")).toBe("horizontal")
    bar.focus()
    await press("ArrowRight")
    expect(shares()).toEqual([25, 50, 25])
    await press("ArrowDown")
    expect(shares()).toEqual([35, 40, 25])
    pointer(bar, "pointerdown", 0, 100)
    pointer(bar, "pointermove", 0, 38)
    expect(shares()).toEqual([25, 50, 25])
  })

  it("a caller who refuses keeps the panels as they are; disabled, a bar is no stop", async () => {
    const refused = panels({ onSizesChange: (_next, by) => by.cancel() })
    await settled()
    find(refused.root, "h1").focus()
    await press("ArrowRight")
    expect(refused.shares()).toEqual([25, 50, 25])
    const off = panels({ disabled: true })
    await settled()
    expect(find(off.root, "h1").hasAttribute("tabindex")).toBe(false)
    pointer(find(off.root, "h1"), "pointerdown", 150)
    pointer(find(off.root, "h1"), "pointermove", 300)
    expect(off.shares()).toEqual([25, 50, 25])
  })
})

/**
 * Panels given their options one by one, in a group of `width` pixels with a bar of 10 between
 * each two: the panels share `width - 10 * (n - 1)`.
 */
function split(given: ResizablePanelOptions[], group: Partial<ResizableProps> = {}, width = 610) {
  style(`
    #sg { display: flex; height: 100px; }
    #sg > .bar { flex: 0 0 10px; }
    #sg > .pane { overflow: hidden; }`)
  const root = mount(`<div id="sg"></div>`)
  const box = find(root, "sg")
  box.style.width = `${width}px`
  const heard: { sizes: number[][]; layouts: ResizableLayout[]; reasons: string[] } = {
    sizes: [],
    layouts: [],
    reasons: [],
  }
  const made = createResizable(
    signal<ResizableProps>({
      id: "sg",
      onSizesChange: (next, by) => {
        heard.sizes.push(next)
        heard.reasons.push(by.reason)
      },
      onLayoutChange: (next) => void heard.layouts.push(next),
      ...group,
    })
  )
  onTestFinished(bind(box, made.group))
  const add = (options: ResizablePanelOptions, name: string) => {
    if (box.lastElementChild) {
      const bar = document.createElement("div")
      bar.className = "bar"
      bar.dataset.bar = String(box.children.length)
      box.append(bar)
      onTestFinished(bind(bar, made.handle()))
    }
    const pane = document.createElement("div")
    pane.className = "pane"
    pane.dataset.pane = name
    box.append(pane)
    const unbind = bind(
      pane,
      made.panel(() => options)
    )
    onTestFinished(unbind)
    return { pane, unbind }
  }
  given.forEach((options, at) => add(options, options.id ?? String(at)))
  const panes = () => [...box.querySelectorAll<HTMLElement>(".pane")]
  const bars = () => [...box.querySelectorAll<HTMLElement>(".bar")]
  const widths = () => panes().map((each) => Math.round(each.getBoundingClientRect().width))
  const shares = () => made.sizes.peek().map((each) => Math.round(each * 10) / 10)
  return { root, box, made, heard, add, panes, bars, widths, shares }
}

/** Waits for what a resize observer reports: it is told before a frame is drawn. */
async function until(read: () => unknown, wanted: unknown) {
  const from = performance.now()
  while (JSON.stringify(read()) !== JSON.stringify(wanted) && performance.now() - from < 2000)
    await new Promise((resolve) => setTimeout(resolve, 10))
  expect(read()).toEqual(wanted)
}

describe("resizable panels sized by a length", () => {
  it("begin at their pixels, keep them as the group is resized, and stay within a share", async () => {
    // 600 pixels to share.
    const { box, widths, shares, panes } = split([
      { id: "side", defaultSize: "150px", minSize: 20 },
      { id: "main" },
    ])
    await settled()
    expect(widths()).toEqual([150, 450])
    expect(shares()).toEqual([25, 75])
    expect(panes()[0]!.style.getPropertyValue("--panel-size")).toBe("25")
    // 400 to share: the side keeps its 150.
    box.style.width = "410px"
    await until(widths, [150, 250])
    expect(shares()).toEqual([37.5, 62.5])
    // 1000 to share: 150 would be under its least, a fifth.
    box.style.width = "1010px"
    await until(widths, [200, 800])
  })

  it("in rem, from the page's font size, and within a share from the start", async () => {
    const { widths } = split([{ defaultSize: "10rem" }, {}])
    await settled()
    // 16 pixels to a rem.
    expect(widths()).toEqual([160, 440])
    const small = split([{ defaultSize: "2rem", minSize: 10 }, {}])
    await settled()
    // 32 pixels is under a tenth of 600.
    expect(small.widths()).toEqual([60, 540])
  })

  it("is drawn at its length by a server, before anything is measured", () => {
    const made = createResizable(signal<ResizableProps>({ id: "server" }))
    const side = made.panel(() => ({ defaultSize: "200px" }))
    const bar = made.handle()
    const main = made.panel(() => ({ defaultSize: 50 }))
    expect(side.props.peek().style).toMatchObject({ flex: "0 0 200px" })
    expect(main.props.peek().style).toMatchObject({ flex: "50 1 0px" })
    expect(bar.props.peek()["aria-valuenow"]).toBeUndefined()
  })

  it("reads a size with spaces around it, and none from text that is not one", () => {
    const flexOf = (defaultSize: string) => {
      const made = createResizable(signal<ResizableProps>({ id: "text" }))
      // Any text, as a caller without the type could pass.
      const panel = made.panel(() => ({ defaultSize: defaultSize as never }))
      return (panel.props.peek().style as { flex?: string }).flex
    }
    expect(flexOf("  200 px ")).toBe("0 0 200px")
    expect(flexOf(".5rem")).toBe("0 0 0.5rem")
    const none = flexOf("wide")
    // Not a number, two points, another unit, or longer than any size: each is no size at all.
    for (const text of ["1.2.3px", "20pt", `${"9".repeat(40)}px`, `9${" ".repeat(40)}!`])
      expect(flexOf(text)).toBe(none)
  })

  it("bounds a drag by a length, converted again when the group is resized", async () => {
    const { box, bars, widths } = split([{ minSize: "100px" }, {}])
    await settled()
    const bar = bars()[0]!
    pointer(bar, "pointerdown", 300)
    pointer(bar, "pointermove", 0)
    pointer(bar, "pointerup", 0)
    expect(widths()).toEqual([100, 500])
    box.style.width = "310px"
    // 100 of 300 is a third, more than its share was: it is held at its least.
    await until(widths, [100, 200])
  })
})

describe("resizable panels known by their id", () => {
  it("begin from a layout by id, and tell each change by id", async () => {
    const { made, heard, bars, shares, panes } = split(
      [
        { id: "nav", defaultSize: 50 },
        { id: "list", defaultSize: 25 },
        { id: "view", defaultSize: 25 },
      ],
      { defaultLayout: { nav: 20, list: 30, view: 50 } }
    )
    await settled()
    expect(shares()).toEqual([20, 30, 50])
    expect(panes()[0]!.id).toBe("nav")
    expect(made.layout.peek()).toEqual({ nav: 20, list: 30, view: 50 })
    bars()[0]!.focus()
    await press("ArrowRight")
    expect(heard.layouts.at(-1)).toEqual({ nav: 30, list: 20, view: 50 })
    expect(made.getLayout()).toEqual({ nav: 30, list: 20, view: 50 })
    made.setLayout({ nav: 10, list: 30, view: "60%" })
    expect(shares()).toEqual([10, 30, 60])
  })

  it("follows panels added and taken away, a new one at its share in the layout", async () => {
    const { made, add, shares } = split([{ id: "one" }, { id: "two" }], {
      defaultLayout: { one: 50, two: 50, three: 50 },
    })
    await settled()
    expect(made.layout.peek()).toEqual({ one: 50, two: 50 })
    const three = add({ id: "three" }, "three")
    await settled()
    // Its 50 against the others' 50 each: a third of the group each.
    expect(shares()).toEqual([33.3, 33.3, 33.3])
    expect(Object.keys(made.layout.peek())).toEqual(["one", "two", "three"])
    three.unbind()
    three.pane.remove()
    await settled()
    expect(made.layout.peek()).toEqual({ one: 50, two: 50 })
  })
})

describe("collapsible resizable panels", () => {
  const SIDE: ResizablePanelOptions = {
    id: "side",
    defaultSize: 25,
    minSize: 20,
    collapsible: true,
  }

  it("fold when dragged halfway past their least, and open when dragged halfway back", async () => {
    // A group of 620 pixels: 62 of them are ten hundredths of a drag.
    const { bars, shares, panes } = split([SIDE, { id: "main", defaultSize: 75 }], {}, 620)
    await settled()
    const bar = bars()[0]!
    pointer(bar, "pointerdown", 300)
    pointer(bar, "pointermove", 238)
    // Held at its least, 20.
    expect(shares()).toEqual([20, 80])
    expect(panes()[0]!.hasAttribute("data-collapsed")).toBe(false)
    pointer(bar, "pointermove", 176)
    // Fifteen past it, more than halfway to nothing.
    expect(shares()).toEqual([0, 100])
    expect(panes()[0]!.hasAttribute("data-collapsed")).toBe(true)
    expect(bar.getAttribute("aria-valuenow")).toBe("0")
    // Further on the same way, it stays folded.
    pointer(bar, "pointermove", 170)
    expect(shares()).toEqual([0, 100])
    pointer(bar, "pointermove", 176)
    pointer(bar, "pointermove", 207)
    expect(shares()).toEqual([0, 100])
    pointer(bar, "pointermove", 238)
    expect(shares()).toEqual([20, 80])
    expect(panes()[0]!.hasAttribute("data-collapsed")).toBe(false)
    pointer(bar, "pointerup", 238)
  })

  it("fold and open with Enter, and fold from their least with an arrow", async () => {
    const resized: number[] = []
    const { bars, shares, panes, heard } = split([
      { ...SIDE, onResize: (size) => void resized.push(Math.round(size)) },
      { id: "main", defaultSize: 75 },
    ])
    await settled()
    const bar = bars()[0]!
    // A collapsible panel can be made as small as its folded size.
    expect(bar.getAttribute("aria-valuemin")).toBe("0")
    bar.focus()
    await press("Enter")
    expect(shares()).toEqual([0, 100])
    expect(panes()[0]!.hasAttribute("data-collapsed")).toBe(true)
    expect(heard.reasons.at(-1)).toBe("keyboard")
    await press("Enter")
    // Back to what it was.
    expect(shares()).toEqual([25, 75])
    await press("ArrowLeft")
    expect(shares()).toEqual([20, 80])
    await press("ArrowLeft")
    expect(shares()).toEqual([0, 100])
    await press("ArrowRight")
    expect(shares()).toEqual([20, 80])
    expect(resized).toEqual([0, 25, 20, 0, 20])
  })

  it("fold, open and resize from outside, through the actions handed to the caller", async () => {
    const actionsRef: { current: ResizableActions | null } = { current: null }
    const { shares, panes, heard } = split([SIDE, { id: "main", defaultSize: 75 }], { actionsRef })
    await settled()
    const actions = actionsRef.current!
    expect(actions).not.toBeNull()
    actions.collapse("side")
    expect(shares()).toEqual([0, 100])
    expect(actions.isCollapsed("side")).toBe(true)
    expect(heard.reasons.at(-1)).toBe("imperative-action")
    actions.expand("side")
    expect(shares()).toEqual([25, 75])
    actions.resize("side", "240px")
    expect(shares()).toEqual([40, 60])
    // Within its least.
    actions.resize("side", 5)
    expect(shares()).toEqual([20, 80])
    expect(panes()[0]!.hasAttribute("data-collapsed")).toBe(false)
  })

  it("fold to their collapsed size, given as a length", async () => {
    const actionsRef: { current: ResizableActions | null } = { current: null }
    const { shares, widths, bars, panes } = split(
      [
        { ...SIDE, collapsedSize: "30px" },
        { id: "main", defaultSize: 75 },
      ],
      { actionsRef }
    )
    await settled()
    expect(bars()[0]!.getAttribute("aria-valuemin")).toBe("5")
    actionsRef.current!.collapse("side")
    expect(shares()).toEqual([5, 95])
    expect(widths()).toEqual([30, 570])
    expect(panes()[0]!.hasAttribute("data-collapsed")).toBe(true)
  })

  it("are held in a ref given once the group is in the page, and in the one that replaces it", () => {
    const props = signal<ResizableProps>({ id: "late" })
    const made = createResizable(props)
    const element = document.createElement("div")
    document.body.append(element)
    onTestFinished(() => element.remove())
    const unbind = bind(element, made.group)
    const first: { current: ResizableActions | null } = { current: null }
    // A custom element's property, set after the element has begun.
    props.set({ ...props.peek(), actionsRef: first })
    expect(first.current).not.toBeNull()
    const second: { current: ResizableActions | null } = { current: null }
    props.set({ ...props.peek(), actionsRef: second })
    expect(first.current).toBeNull()
    expect(second.current).not.toBeNull()
    unbind()
    expect(second.current).toBeNull()
  })

  it("leaves the caller's object once the group is gone", () => {
    const actionsRef: { current: ResizableActions | null } = { current: null }
    const made = createResizable(signal<ResizableProps>({ id: "gone", actionsRef }))
    const element = document.createElement("div")
    document.body.append(element)
    const unbind = bind(element, made.group)
    expect(actionsRef.current).not.toBeNull()
    unbind()
    element.remove()
    expect(actionsRef.current).toBeNull()
  })
})
