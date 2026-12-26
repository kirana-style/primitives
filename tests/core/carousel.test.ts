import { describe, expect, it, onTestFinished } from "vite-plus/test"
import { userEvent } from "vite-plus/test/browser"

import { bind } from "../../packages/core/src/bind.ts"
import { createCarousel } from "../../packages/core/src/carousel.ts"
import type { CarouselActions, CarouselProps } from "../../packages/core/src/carousel.ts"
import { forElement, mergeProps } from "../../packages/core/src/part.ts"
import { signal } from "../../packages/core/src/reactivity.ts"
import { find, mount, park, style } from "./page.ts"

const PAGE = `
  <div id="root">
    <div id="view" class="view">
      <div id="s0" class="slide">One</div><div id="s1" class="slide">Two</div>
      <div id="s2" class="slide">Three</div><div id="s3" class="slide">Four</div>
    </div>
    <button id="previous">Previous</button><button id="next">Next</button>
    <button id="dot0"></button><button id="dot3"></button>
  </div>`

function carousel(
  given: Partial<CarouselProps> = {},
  options: { dir?: "rtl"; each?: string; align?: string; css?: string } = {}
) {
  style(`
    .view { display: flex; width: 300px; height: 60px; overflow: auto; scroll-snap-type: both mandatory; }
    .view[data-orientation="vertical"] { flex-direction: column; }
    .slide { flex: 0 0 ${options.each ?? "100%"}; scroll-snap-align: ${options.align ?? "start"}; }
    ${options.css ?? ""}`)
  const root = mount(PAGE)
  if (options.dir) root.setAttribute("dir", options.dir)
  const heard: [number, string][] = []
  const props = signal<CarouselProps>({
    id: "root",
    onIndexChange: (index, details) => void heard.push([index, details.reason]),
    ...given,
  })
  const made = createCarousel(props)
  // Found before it is a part: the view takes an id of the carousel's.
  const view = find(root, "view")
  onTestFinished(bind(find(root, "root"), made.root))
  onTestFinished(bind(view, made.viewport))
  for (const at of [0, 1, 2, 3]) onTestFinished(bind(find(root, `s${at}`), made.item(at)))
  onTestFinished(bind(find(root, "previous"), made.previous))
  onTestFinished(bind(find(root, "next"), made.next))
  onTestFinished(bind(find(root, "dot0"), made.indicator(0)))
  onTestFinished(bind(find(root, "dot3"), made.indicator(3)))
  onTestFinished(made.mount())
  return { root, view, props, made, heard }
}

const press = (key: string) => userEvent.keyboard(`{${key}}`)
const off = (element: HTMLElement) => element.hasAttribute("disabled")

describe("a carousel", () => {
  it("counts a slide with no index by its place in the page, as the page changes", async () => {
    const root = mount(`<div id="view"><div id="a">A</div><div id="b">B</div></div>`)
    const made = createCarousel(signal<CarouselProps>({ id: "cc", defaultIndex: 1 }))
    const a = made.item()
    const b = made.item()
    // Not in the page yet, as on a server: neither has a place, so neither is current.
    expect(a.props.peek()["data-current"]).toBeUndefined()
    expect(b.props.peek()["data-current"]).toBeUndefined()
    // Bound the other way round from the page's order: the page's is what counts.
    onTestFinished(bind(find(root, "b"), b))
    onTestFinished(bind(find(root, "a"), a))
    await expect.poll(() => find(root, "b").hasAttribute("data-current")).toBe(true)
    expect(find(root, "a").hasAttribute("data-current")).toBe(false)
    expect(made.count.peek()).toBe(2)
    // A slide put in before them moves them on.
    const first = document.createElement("div")
    find(root, "view").prepend(first)
    onTestFinished(bind(first, made.item()))
    await expect.poll(() => find(root, "a").hasAttribute("data-current")).toBe(true)
    expect(find(root, "b").hasAttribute("data-current")).toBe(false)
  })

  it("is a region of slides that says which the view is at", async () => {
    const { root, made } = carousel()
    expect(find(root, "root").getAttribute("role")).toBe("region")
    expect(find(root, "root").getAttribute("aria-roledescription")).toBe("carousel")
    expect(find(root, "s0").getAttribute("aria-roledescription")).toBe("slide")
    expect(find(root, "s0").hasAttribute("data-current")).toBe(true)
    expect(find(root, "dot0").getAttribute("aria-current")).toBe("true")
    await expect.poll(() => made.count.peek()).toBe(4)
  })

  it("is called in the page's words by labels", () => {
    const { root, props } = carousel({ labels: { roleDescription: "carrousel" } })
    const called = (id: string) => find(root, id).getAttribute("aria-roledescription")
    expect(called("root")).toBe("carrousel")
    // A word that is not given stays the default.
    expect(called("s0")).toBe("slide")
    props.set({ ...props.peek(), labels: { itemRoleDescription: "diapositive" } })
    expect(called("root")).toBe("carousel")
    expect(called("s0")).toBe("diapositive")
  })

  it("keeps the role description its caller gives the root or a slide, over labels", () => {
    const root = mount(
      `<div id="own" aria-roledescription="gallery"><div id="photo" aria-roledescription="photo"></div><div id="drawn" aria-roledescription="slide"></div></div>`
    )
    const props = signal<CarouselProps>({ id: "co" })
    const made = createCarousel(props)
    // Found before they are parts: the root takes the carousel's id. The last slide is as a
    // server drew it, in the part's own words.
    const drawnOn = ["own", "photo", "drawn"].map((id) => find(root, id))
    for (const [at, part] of [made.root, made.item(0), made.item(1)].entries())
      onTestFinished(bind(drawnOn[at]!, part))
    const called = () => drawnOn.map((each) => each.getAttribute("aria-roledescription"))
    expect(called()).toEqual(["gallery", "photo", "slide"])
    props.set({
      id: "co",
      labels: { roleDescription: "carrousel", itemRoleDescription: "diapositive" },
    })
    expect(called()).toEqual(["gallery", "photo", "diapositive"])
    // A framework lays a part's props over its caller's the same way.
    for (const [own, words] of [
      [made.root, "carrousel"],
      [made.item(0), "diapositive"],
    ] as const) {
      const drawn = (caller: Record<string, unknown>) =>
        mergeProps(caller, forElement(own.props.peek(), caller, "div"))["aria-roledescription"]
      expect(drawn({ "aria-roledescription": "photo" })).toBe("photo")
      expect(drawn({})).toBe(words)
    }
  })

  it("goes on and back by scrolling, and stops at its ends", async () => {
    const { root, view, made, heard } = carousel()
    await expect.poll(() => off(find(root, "next"))).toBe(false)
    expect(off(find(root, "previous"))).toBe(true)
    await userEvent.click(find(root, "next"))
    expect(made.index.peek()).toBe(1)
    await expect.poll(() => view.scrollLeft).toBe(300)
    expect(find(root, "s1").hasAttribute("data-current")).toBe(true)
    // A browser says a box scrolled when it next draws.
    await expect.poll(() => off(find(root, "previous"))).toBe(false)
    await userEvent.click(find(root, "dot3"))
    await expect.poll(() => view.scrollLeft).toBe(900)
    await expect.poll(() => off(find(root, "next"))).toBe(true)
    await userEvent.click(find(root, "previous"))
    await expect.poll(() => view.scrollLeft).toBe(600)
    expect(heard).toEqual([
      [1, "next"],
      [3, "indicator"],
      [2, "previous"],
    ])
  })

  it("comes round when it loops", async () => {
    const { root, view, made } = carousel({ loop: true })
    await expect.poll(() => made.count.peek()).toBe(4)
    expect(off(find(root, "previous"))).toBe(false)
    await userEvent.click(find(root, "previous"))
    await expect.poll(() => view.scrollLeft).toBe(900)
    expect(made.index.peek()).toBe(3)
    await userEvent.click(find(root, "next"))
    await expect.poll(() => view.scrollLeft).toBe(0)
    expect(made.index.peek()).toBe(0)
  })

  it("says where a scroll of the person's own came to rest", async () => {
    const { view, made, heard } = carousel()
    view.scrollTo({ left: 620 })
    await expect.poll(() => made.index.peek()).toBe(2)
    expect(heard).toEqual([[2, "scroll"]])
  })

  it("moves with the arrows, Home and End while the view has focus", async () => {
    const { view, made } = carousel()
    await expect.poll(() => made.count.peek()).toBe(4)
    view.focus()
    await press("ArrowRight")
    await expect.poll(() => view.scrollLeft).toBe(300)
    await press("End")
    await expect.poll(() => view.scrollLeft).toBe(900)
    await press("ArrowLeft")
    await expect.poll(() => view.scrollLeft).toBe(600)
    await press("Home")
    await expect.poll(() => view.scrollLeft).toBe(0)
    expect(made.index.peek()).toBe(0)
  })

  it("goes the way the text reads", async () => {
    const { root, view, made } = carousel({}, { dir: "rtl" })
    await expect.poll(() => made.count.peek()).toBe(4)
    await userEvent.click(find(root, "next"))
    await expect.poll(() => view.scrollLeft).toBe(-300)
    view.focus()
    await press("ArrowLeft")
    await expect.poll(() => view.scrollLeft).toBe(-600)
    await expect.poll(() => made.index.peek()).toBe(2)
  })

  it("goes down when it is told to", async () => {
    const { view, made } = carousel({ orientation: "vertical" })
    await expect.poll(() => made.count.peek()).toBe(4)
    expect(view.getAttribute("data-orientation")).toBe("vertical")
    view.focus()
    await press("ArrowDown")
    await expect.poll(() => view.scrollTop).toBe(60)
    expect(made.index.peek()).toBe(1)
  })

  it("with several slides in view, ends where its run ends", async () => {
    const { root, view, made } = carousel({}, { each: "50%" })
    await expect.poll(() => made.count.peek()).toBe(4)
    await userEvent.click(find(root, "next"))
    await userEvent.click(find(root, "next"))
    await expect.poll(() => view.scrollLeft).toBe(300)
    // The last two fill the view: there is nowhere further to go.
    await expect.poll(() => off(find(root, "next"))).toBe(true)
    expect(made.index.peek()).toBe(2)
  })

  it("begins at the slide it is given, and follows a caller who holds it", async () => {
    const { view, props, heard } = carousel({ index: 2 })
    await expect.poll(() => view.scrollLeft).toBe(600)
    props.set({ ...props.peek(), index: 1 })
    await expect.poll(() => view.scrollLeft).toBe(300)
    expect(heard).toEqual([])
  })

  it("stays where it is when a caller refuses", async () => {
    const { root, view, made } = carousel({ onIndexChange: (_, details) => details.cancel() })
    await expect.poll(() => made.count.peek()).toBe(4)
    await userEvent.click(find(root, "next"))
    await new Promise((resolve) => setTimeout(resolve, 150))
    expect(view.scrollLeft).toBe(0)
    expect(made.index.peek()).toBe(0)
  })

  it("tells its caller how many slides there are and whether it is at either end", async () => {
    const { root, made } = carousel()
    await expect.poll(() => made.state.peek().count).toBe(4)
    expect(made.state.peek()).toEqual({
      index: 0,
      count: 4,
      atStart: true,
      atEnd: false,
      playing: false,
      canPrevious: false,
      canNext: true,
    })
    await userEvent.click(find(root, "dot3"))
    await expect.poll(() => made.state.peek().atEnd).toBe(true)
    expect(made.state.peek()).toMatchObject({ index: 3, atStart: false })
  })

  it("says the count it is given until its slides are counted, as a server draws it", async () => {
    // Made and not in the page, as on a server: nothing is counted or measured yet.
    const first = createCarousel(signal<CarouselProps>({ id: "c3", count: 3 }))
    expect(first.state.peek()).toEqual({
      index: 0,
      count: 3,
      atStart: true,
      atEnd: false,
      playing: false,
      canPrevious: false,
      canNext: true,
    })
    expect(first.previous.props.peek().disabled).toBe("")
    expect(first.next.props.peek().disabled).toBeUndefined()
    // At the last slide it is given, there is nothing after it and something before.
    const last = createCarousel(signal<CarouselProps>({ id: "c4", count: 3, defaultIndex: 2 }))
    expect(last.state.peek()).toMatchObject({ index: 2, count: 3, atStart: false, atEnd: true })
    expect(last.previous.props.peek().disabled).toBeUndefined()
    expect(last.next.props.peek().disabled).toBe("")
    expect(last.indicator(2).props.peek()["aria-current"]).toBe("true")
    // With no count, as before: none, and so no end it can know of.
    const none = createCarousel(signal<CarouselProps>({ id: "c5" }))
    expect(none.state.peek()).toMatchObject({ count: 0, atStart: true, atEnd: false })
  })

  it("counts its slides once they are in the page, whatever count it was given", async () => {
    const { root, made } = carousel({ count: 6 })
    expect(made.count.peek()).toBe(6)
    await expect.poll(() => made.count.peek()).toBe(4)
    await expect.poll(() => off(find(root, "previous"))).toBe(true)
    await userEvent.click(find(root, "dot3"))
    await expect.poll(() => off(find(root, "next"))).toBe(true)
    expect(made.state.peek()).toMatchObject({ index: 3, count: 4, atEnd: true })
  })

  it("draws what it was given until it is measured, so nothing changes as it begins", async () => {
    const { root, made } = carousel({ count: 4 })
    const drawn = () => ({
      state: made.state.peek(),
      previous: off(find(root, "previous")),
      next: off(find(root, "next")),
    })
    const before = drawn()
    expect(before).toEqual({
      state: {
        index: 0,
        count: 4,
        atStart: true,
        atEnd: false,
        playing: false,
        canPrevious: false,
        canNext: true,
      },
      previous: true,
      next: false,
    })
    // Measured and counted a task later: the same.
    await new Promise((resolve) => setTimeout(resolve, 50))
    expect(drawn()).toEqual(before)
  })

  it("says whether Previous and Next go anywhere, round from either end with `loop`", async () => {
    const actions: { current: CarouselActions | null } = { current: null }
    const { root, made, props } = carousel({ actionsRef: actions })
    await expect.poll(() => made.count.peek()).toBe(4)
    // At the start: nothing before, the rest after.
    expect(made.state.peek()).toMatchObject({ atStart: true, canPrevious: false, canNext: true })
    expect([actions.current?.canPrevious(), actions.current?.canNext()]).toEqual([false, true])
    expect(off(find(root, "previous"))).toBe(true)
    await userEvent.click(find(root, "dot3"))
    // At the end: the other way round.
    await expect.poll(() => made.state.peek().canNext).toBe(false)
    expect(made.state.peek()).toMatchObject({ atEnd: true, canPrevious: true })
    expect([actions.current?.canPrevious(), actions.current?.canNext()]).toEqual([true, false])
    expect(off(find(root, "next"))).toBe(true)
    // Looping, both go round: the ends are still where the view is, and neither button stops.
    props.set({ ...props.peek(), loop: true })
    await expect.poll(() => made.state.peek().canNext).toBe(true)
    expect(made.state.peek()).toMatchObject({ atEnd: true, canPrevious: true })
    expect([actions.current?.canPrevious(), actions.current?.canNext()]).toEqual([true, true])
    expect(off(find(root, "next"))).toBe(false)
    await userEvent.click(find(root, "next"))
    await expect.poll(() => made.state.peek().atStart).toBe(true)
    expect(made.state.peek()).toMatchObject({ index: 0, canPrevious: true, canNext: true })
    expect(off(find(root, "previous"))).toBe(false)
    // As a server draws one that loops: both, before anything is measured.
    const drawn = createCarousel(signal<CarouselProps>({ id: "c6", count: 3, loop: true }))
    expect(drawn.state.peek()).toMatchObject({ atStart: true, canPrevious: true, canNext: true })
    expect(drawn.previous.props.peek().disabled).toBeUndefined()
  })

  it("is moved from outside by a caller's own controls", async () => {
    const { view, made, heard } = carousel()
    await expect.poll(() => made.count.peek()).toBe(4)
    made.goToNext()
    await expect.poll(() => view.scrollLeft).toBe(300)
    made.goTo(3)
    await expect.poll(() => view.scrollLeft).toBe(900)
    made.goToPrevious()
    await expect.poll(() => view.scrollLeft).toBe(600)
    expect(heard).toEqual([
      [1, "imperative-action"],
      [3, "imperative-action"],
      [2, "imperative-action"],
    ])
  })
})

// Four slides half the view wide. Centred, they rest at 0 (the first cannot come further),
// 75, 225 and 300 (the last cannot go further); at their end, at 0 (the first two), 150 and 300.
describe("a carousel whose slides snap at the centre or the end", () => {
  const half = (align: string, css = "") => ({ each: "50%", align, css })

  it("goes on and back to where the design centres each slide", async () => {
    const { root, view, made, heard } = carousel({}, half("center"))
    await expect.poll(() => made.count.peek()).toBe(4)
    await userEvent.click(find(root, "next"))
    await expect.poll(() => view.scrollLeft).toBe(75)
    // At rest there, it stays: the slide centred is the one it is at.
    await wait(200)
    expect(made.index.peek()).toBe(1)
    expect(view.scrollLeft).toBe(75)
    expect(find(root, "s1").hasAttribute("data-current")).toBe(true)
    await userEvent.click(find(root, "next"))
    await expect.poll(() => view.scrollLeft).toBe(225)
    await userEvent.click(find(root, "next"))
    // The last cannot be centred: the run ends first, and that is its place.
    await expect.poll(() => view.scrollLeft).toBe(300)
    await expect.poll(() => off(find(root, "next"))).toBe(true)
    await wait(200)
    expect(made.index.peek()).toBe(3)
    expect(find(root, "dot3").getAttribute("aria-current")).toBe("true")
    await userEvent.click(find(root, "previous"))
    await expect.poll(() => view.scrollLeft).toBe(225)
    await wait(200)
    expect(made.state.peek()).toMatchObject({ index: 2, atStart: false, atEnd: false })
    expect(heard).toEqual([
      [1, "next"],
      [2, "next"],
      [3, "next"],
      [2, "previous"],
    ])
  })

  it("steps when a step glides, as the design's own page does", async () => {
    const { root, view, made } = carousel({}, half("center", ".view { scroll-behavior: smooth; }"))
    await expect.poll(() => made.count.peek()).toBe(4)
    made.goToNext()
    await expect.poll(() => view.scrollLeft).toBe(75)
    await wait(300)
    expect(made.index.peek()).toBe(1)
    expect(view.scrollLeft).toBe(75)
    await userEvent.click(find(root, "next"))
    await expect.poll(() => view.scrollLeft).toBe(225)
    await wait(300)
    expect(made.index.peek()).toBe(2)
  })

  it("goes to where the design puts each slide at the end", async () => {
    const { root, view, made, heard } = carousel({}, half("end"))
    await expect.poll(() => made.count.peek()).toBe(4)
    // The first two both rest at the start of the run: the second is there already.
    await userEvent.click(find(root, "next"))
    await wait(200)
    expect(made.index.peek()).toBe(1)
    expect(view.scrollLeft).toBe(0)
    await userEvent.click(find(root, "next"))
    await expect.poll(() => view.scrollLeft).toBe(150)
    await userEvent.click(find(root, "next"))
    await expect.poll(() => view.scrollLeft).toBe(300)
    await wait(200)
    expect(made.index.peek()).toBe(3)
    await userEvent.click(find(root, "dot0"))
    await expect.poll(() => view.scrollLeft).toBe(0)
    await wait(200)
    expect(made.index.peek()).toBe(0)
    expect(heard).toEqual([
      [1, "next"],
      [2, "next"],
      [3, "next"],
      [0, "indicator"],
    ])
  })

  it("says which slide a scroll of the person's own centred", async () => {
    const { view, made, heard } = carousel({}, half("center"))
    await expect.poll(() => made.count.peek()).toBe(4)
    view.scrollTo({ left: 230 })
    await expect.poll(() => made.index.peek()).toBe(2)
    await wait(200)
    expect(view.scrollLeft).toBe(225)
    view.scrollTo({ left: 300 })
    await expect.poll(() => made.index.peek()).toBe(3)
    expect(heard).toEqual([
      [2, "scroll"],
      [3, "scroll"],
    ])
  })

  it("goes the way the text reads", async () => {
    const { root, view, made } = carousel({}, { ...half("center"), dir: "rtl" })
    await expect.poll(() => made.count.peek()).toBe(4)
    await userEvent.click(find(root, "next"))
    await expect.poll(() => view.scrollLeft).toBe(-75)
    view.focus()
    await press("ArrowLeft")
    await expect.poll(() => view.scrollLeft).toBe(-225)
    await press("End")
    await expect.poll(() => view.scrollLeft).toBe(-300)
    await wait(200)
    expect(made.index.peek()).toBe(3)
  })

  it("goes down to where the design centres each slide", async () => {
    const { view, made } = carousel({ orientation: "vertical" }, half("center"))
    await expect.poll(() => made.count.peek()).toBe(4)
    view.focus()
    await press("ArrowDown")
    await expect.poll(() => view.scrollTop).toBe(15)
    await press("ArrowDown")
    await expect.poll(() => view.scrollTop).toBe(45)
    await wait(200)
    expect(made.index.peek()).toBe(2)
  })

  it("comes round when it loops", async () => {
    const { root, view, made } = carousel({ loop: true }, half("center"))
    await expect.poll(() => made.count.peek()).toBe(4)
    await userEvent.click(find(root, "previous"))
    await expect.poll(() => view.scrollLeft).toBe(300)
    await wait(200)
    expect(made.index.peek()).toBe(3)
    await userEvent.click(find(root, "next"))
    await expect.poll(() => view.scrollLeft).toBe(0)
    await wait(200)
    expect(made.index.peek()).toBe(0)
  })

  it("begins at the slide it is given, centred", async () => {
    const { view, made } = carousel({ defaultIndex: 2 }, half("center"))
    await expect.poll(() => view.scrollLeft).toBe(225)
    await wait(200)
    expect(made.index.peek()).toBe(2)
  })

  it("plays on through the slides the design centres", async () => {
    const { view, made } = carousel({ autoplay: 100 }, half("center"))
    await expect.poll(() => made.index.peek()).toBe(1)
    await expect.poll(() => view.scrollLeft).toBe(75)
    await expect.poll(() => made.index.peek()).toBe(2)
    await expect.poll(() => view.scrollLeft).toBe(225)
  })

  it("comes to rest, dragged, on the slide centred nearest", async () => {
    const { view, made, heard } = carousel({}, half("center"))
    await expect.poll(() => made.count.peek()).toBe(4)
    drag(view, "pointerdown", 250)
    for (const x of [240, 200, 180, 170]) {
      await wait(20)
      drag(view, "pointermove", x)
    }
    await wait(120)
    drag(view, "pointerup", 170)
    await expect.poll(() => made.index.peek()).toBe(1)
    await expect.poll(() => view.scrollLeft).toBe(75)
    await wait(200)
    expect(made.index.peek()).toBe(1)
    expect(heard).toEqual([[1, "drag"]])
  })

  it("counts the view's scroll padding", async () => {
    // Slides snapped at their start, 30px inside the view: they rest at 0, 120, 270 and 300.
    const { root, view, made } = carousel(
      {},
      half("start", ".view { scroll-padding-inline-start: 30px; }")
    )
    await expect.poll(() => made.count.peek()).toBe(4)
    await userEvent.click(find(root, "next"))
    await expect.poll(() => view.scrollLeft).toBe(120)
    await userEvent.click(find(root, "next"))
    await expect.poll(() => view.scrollLeft).toBe(270)
    await wait(200)
    expect(made.index.peek()).toBe(2)
    expect(view.scrollLeft).toBe(270)
  })
})

describe("a carousel's actions", () => {
  it("are held for a caller while it is in the page", async () => {
    const actionsRef: { current: CarouselActions | null } = { current: null }
    const changes: [boolean, string][] = []
    const { view, made, heard } = carousel({
      actionsRef,
      autoplay: 60_000,
      onPlayingChange: (playing, details) => void changes.push([playing, details.reason]),
    })
    await expect.poll(() => made.count.peek()).toBe(4)
    const actions = actionsRef.current!
    actions.goTo(3)
    await expect.poll(() => view.scrollLeft).toBe(900)
    actions.goToPrevious()
    await expect.poll(() => view.scrollLeft).toBe(600)
    actions.goToNext()
    await expect.poll(() => view.scrollLeft).toBe(900)
    expect(heard).toEqual([
      [3, "imperative-action"],
      [2, "imperative-action"],
      [3, "imperative-action"],
    ])
    // A caller who does not hold `playing` stops and starts it.
    actions.stop()
    expect(made.playing.peek()).toBe(false)
    actions.play()
    expect(made.playing.peek()).toBe(true)
    expect(changes).toEqual([
      [false, "imperative-action"],
      [true, "imperative-action"],
    ])
  })

  it("let go of the ref once it is gone", () => {
    const actionsRef: { current: CarouselActions | null } = { current: null }
    const made = createCarousel(signal<CarouselProps>({ id: "gone", actionsRef }))
    // Made, as on a server: nothing is held yet.
    expect(actionsRef.current).toBeNull()
    const unmount = made.mount()
    expect(actionsRef.current).not.toBeNull()
    unmount()
    expect(actionsRef.current).toBeNull()
  })

  it("are held in a ref given once it is in the page", () => {
    const props = signal<CarouselProps>({ id: "late" })
    const made = createCarousel(props)
    onTestFinished(made.mount())
    const actionsRef: { current: CarouselActions | null } = { current: null }
    // A custom element's property, set after the element has begun.
    props.set({ ...props.peek(), actionsRef })
    expect(actionsRef.current).not.toBeNull()
  })
})

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))
const DELAY = 150
const hover = (target: Element) =>
  target.dispatchEvent(
    new PointerEvent("pointermove", { pointerType: "mouse", bubbles: true, composed: true })
  )

describe("a carousel that plays by itself", () => {
  it("goes on a slide at each delay, and says it plays", async () => {
    await park()
    const { root, view, made, heard } = carousel({ autoplay: DELAY })
    expect(find(root, "root").hasAttribute("data-playing")).toBe(true)
    expect(view.getAttribute("aria-live")).toBe("off")
    await expect.poll(() => made.index.peek(), { timeout: 2000 }).toBe(1)
    await expect.poll(() => made.index.peek(), { timeout: 2000 }).toBe(2)
    expect(heard).toEqual([
      [1, "autoplay"],
      [2, "autoplay"],
    ])
  })

  it("waits while the pointer is over it, and goes on when it leaves", async () => {
    await park()
    const { root, made } = carousel({ autoplay: DELAY })
    await expect.poll(() => made.count.peek()).toBe(4)
    hover(find(root, "s0"))
    await wait(DELAY * 3)
    expect(made.index.peek()).toBe(0)
    // Still playing: only held.
    expect(made.playing.peek()).toBe(true)
    hover(document.body)
    await expect.poll(() => made.index.peek(), { timeout: 2000 }).toBe(1)
  })

  it("waits while focus is inside it", async () => {
    await park()
    const { view, made } = carousel({ autoplay: DELAY })
    await expect.poll(() => made.count.peek()).toBe(4)
    view.focus()
    await wait(DELAY * 3)
    expect(made.index.peek()).toBe(0)
    view.blur()
    await expect.poll(() => made.index.peek(), { timeout: 2000 }).toBe(1)
  })

  it("stops at the last slide without loop", async () => {
    await park()
    const changes: [boolean, string][] = []
    const { root, view, made } = carousel({
      autoplay: DELAY,
      defaultIndex: 3,
      onPlayingChange: (playing, details) => void changes.push([playing, details.reason]),
    })
    await expect.poll(() => made.playing.peek(), { timeout: 2000 }).toBe(false)
    expect(made.index.peek()).toBe(3)
    expect(changes).toEqual([[false, "end"]])
    expect(find(root, "root").hasAttribute("data-playing")).toBe(false)
    expect(view.getAttribute("aria-live")).toBe("polite")
  })

  it("comes round to the first with loop", async () => {
    await park()
    const { view, made } = carousel({ autoplay: DELAY, defaultIndex: 3, loop: true })
    await expect.poll(() => view.scrollLeft).toBe(900)
    await expect.poll(() => made.index.peek(), { timeout: 2000 }).toBe(0)
    await expect.poll(() => view.scrollLeft).toBe(0)
    expect(made.playing.peek()).toBe(true)
  })

  it("is stopped and started by a caller who holds playing", async () => {
    await park()
    const { props, made } = carousel({ autoplay: DELAY, playing: false })
    await expect.poll(() => made.count.peek()).toBe(4)
    await wait(DELAY * 3)
    expect(made.index.peek()).toBe(0)
    expect(made.state.peek().playing).toBe(false)
    props.set({ ...props.peek(), playing: true })
    await expect.poll(() => made.index.peek(), { timeout: 2000 }).toBe(1)
  })

  it("goes on from a slide the person moved to", async () => {
    await park()
    const { root, made } = carousel({ autoplay: DELAY })
    await expect.poll(() => made.count.peek()).toBe(4)
    find(root, "next").dispatchEvent(new MouseEvent("click", { bubbles: true }))
    expect(made.index.peek()).toBe(1)
    expect(made.playing.peek()).toBe(true)
    await expect.poll(() => made.index.peek(), { timeout: 2000 }).toBe(2)
  })

  it("stops at a move of the person's own when told to", async () => {
    await park()
    const changes: [boolean, string][] = []
    const { root, made } = carousel({
      autoplay: { delay: DELAY, stopOnInteraction: true },
      onPlayingChange: (playing, details) => void changes.push([playing, details.reason]),
    })
    await expect.poll(() => made.count.peek()).toBe(4)
    find(root, "next").dispatchEvent(new MouseEvent("click", { bubbles: true }))
    expect(made.index.peek()).toBe(1)
    expect(made.playing.peek()).toBe(false)
    expect(changes).toEqual([[false, "next"]])
    await wait(DELAY * 3)
    expect(made.index.peek()).toBe(1)
  })

  it("plays nothing when the person asks for less motion", async () => {
    await park()
    const original = window.matchMedia
    window.matchMedia = ((query: string) => ({
      matches: query.includes("reduced-motion"),
      addEventListener() {},
      removeEventListener() {},
    })) as unknown as typeof window.matchMedia
    onTestFinished(() => void (window.matchMedia = original))
    const { made } = carousel({ autoplay: DELAY })
    await expect.poll(() => made.count.peek()).toBe(4)
    await wait(DELAY * 3)
    expect(made.index.peek()).toBe(0)
    expect(made.playing.peek()).toBe(true)
  })
})

const drag = (target: Element, type: string, x: number, pointerType = "mouse") =>
  target.dispatchEvent(
    new PointerEvent(type, {
      clientX: x,
      clientY: 30,
      button: 0,
      pointerId: 1,
      pointerType,
      bubbles: true,
      cancelable: true,
    })
  )

describe("a carousel dragged with a mouse", () => {
  it("follows the pointer, and comes to rest on the slide nearest", async () => {
    const { root, view, made, heard } = carousel()
    await expect.poll(() => made.count.peek()).toBe(4)
    drag(view, "pointerdown", 250)
    expect(view.hasAttribute("data-dragging")).toBe(false)
    for (const x of [240, 200, 120, 60]) {
      await wait(20)
      drag(view, "pointermove", x)
    }
    expect(view.hasAttribute("data-dragging")).toBe(true)
    // The view follows the pointer, past where it would snap.
    expect(view.scrollLeft).toBeGreaterThan(150)
    expect(view.style.getPropertyValue("scroll-snap-type")).toBe("none")
    // Held still before it is let go: no throw, only where it lies decides.
    await wait(120)
    drag(view, "pointerup", 60)
    expect(view.hasAttribute("data-dragging")).toBe(false)
    await expect.poll(() => made.index.peek()).toBe(1)
    await expect.poll(() => view.scrollLeft).toBe(300)
    await expect.poll(() => view.style.getPropertyValue("scroll-snap-type")).toBe("")
    expect(heard).toEqual([[1, "drag"]])
    expect(find(root, "s1").hasAttribute("data-current")).toBe(true)
  })

  it("goes back where it was when dragged too little", async () => {
    const { view, made, heard } = carousel()
    await expect.poll(() => made.count.peek()).toBe(4)
    drag(view, "pointerdown", 250)
    await wait(20)
    drag(view, "pointermove", 200)
    await wait(120)
    drag(view, "pointerup", 200)
    await expect.poll(() => view.scrollLeft).toBe(0)
    await wait(200)
    expect(made.index.peek()).toBe(0)
    expect(heard).toEqual([])
  })

  it("selects no text, and swallows the click a drag ends with", async () => {
    const { root, made } = carousel()
    await expect.poll(() => made.count.peek()).toBe(4)
    let pressed = 0
    find(root, "s0").addEventListener("click", () => pressed++)
    drag(find(root, "s0"), "pointerdown", 250)
    const selecting = new Event("selectstart", { bubbles: true, cancelable: true })
    await wait(20)
    drag(find(root, "s0"), "pointermove", 100)
    find(root, "s0").dispatchEvent(selecting)
    expect(selecting.defaultPrevented).toBe(true)
    drag(find(root, "s0"), "pointerup", 100)
    find(root, "s0").dispatchEvent(new MouseEvent("click", { bubbles: true }))
    expect(pressed).toBe(0)
    await wait(20)
    // A press of its own afterwards is a press.
    drag(find(root, "s1"), "pointerdown", 100)
    drag(find(root, "s1"), "pointerup", 100)
    find(root, "s0").dispatchEvent(new MouseEvent("click", { bubbles: true }))
    expect(pressed).toBe(1)
  })

  it("leaves a finger to the browser, and a mouse too when told", async () => {
    const touched = carousel()
    drag(touched.view, "pointerdown", 250, "touch")
    await wait(20)
    drag(touched.view, "pointermove", 100, "touch")
    expect(touched.view.hasAttribute("data-dragging")).toBe(false)
    drag(touched.view, "pointerup", 100, "touch")
    const refused = carousel({ allowMouseDrag: false })
    drag(refused.view, "pointerdown", 250)
    await wait(20)
    drag(refused.view, "pointermove", 100)
    expect(refused.view.hasAttribute("data-dragging")).toBe(false)
    expect(refused.view.scrollLeft).toBe(0)
    drag(refused.view, "pointerup", 100)
  })
})
