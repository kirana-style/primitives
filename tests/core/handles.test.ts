import { describe, expect, it, onTestFinished } from "vite-plus/test"

import { bind } from "../../packages/core/src/bind.ts"
import { createCarousel } from "../../packages/core/src/carousel.ts"
import type { CarouselActions, CarouselState } from "../../packages/core/src/carousel.ts"
import { createDialog } from "../../packages/core/src/dialog.ts"
import type { DialogActions, DialogState } from "../../packages/core/src/dialog.ts"
import { createMessageScroller } from "../../packages/core/src/message-scroller.ts"
import type { MessageScrollerActions } from "../../packages/core/src/message-scroller.ts"
import { createResizable } from "../../packages/core/src/resizable.ts"
import type { ResizableActions, ResizableState } from "../../packages/core/src/resizable.ts"
import { createSelect } from "../../packages/core/src/select.ts"
import type { SelectActions, SelectState } from "../../packages/core/src/select.ts"
import { details } from "../../packages/core/src/part.ts"
import { signal } from "../../packages/core/src/reactivity.ts"
import { find, mount, style } from "./page.ts"

/** What a handle's `subscribe` hears, until the test ends or `stop` is called. */
function follow<State>(handle: { subscribe(listener: (state: State) => void): () => void }) {
  const heard: State[] = []
  const stop = handle.subscribe((state) => void heard.push(state))
  onTestFinished(stop)
  return { heard, stop }
}

const settle = () => new Promise((resolve) => setTimeout(resolve, 0))

describe("a dialog's handle", () => {
  it("opens and closes it, says whether it is open, and follows it", () => {
    const ref: { current: DialogActions | null } = { current: null }
    const why: string[] = []
    const props = signal({
      id: "hd",
      actionsRef: ref,
      onOpenChange: (_open: boolean, by: { reason: string }) => void why.push(by.reason),
    })
    const made = createDialog(props)
    // Not in the page yet: nobody holds it.
    expect(ref.current).toBe(null)
    const unmount = made.mount()
    const handle = ref.current!
    expect(handle.state()).toEqual({ open: false })
    const { heard, stop } = follow<DialogState>(handle)
    handle.open()
    expect(handle.state()).toEqual({ open: true })
    // A change of a person's own is heard as well as the handle's.
    made.setOpen(false, details("close-press"))
    handle.open()
    handle.close()
    expect(heard).toEqual([{ open: true }, { open: false }, { open: true }, { open: false }])
    expect(why).toEqual([
      "imperative-action",
      "close-press",
      "imperative-action",
      "imperative-action",
    ])
    // Stopped, it hears nothing more.
    stop()
    handle.open()
    expect(heard).toHaveLength(4)
    // The same object until something in it changes.
    expect(handle.state()).toBe(handle.state())
    unmount()
    expect(ref.current).toBe(null)
  })

  it("is refused as a person's change is", () => {
    const ref: { current: DialogActions | null } = { current: null }
    const made = createDialog(
      signal({
        id: "hr",
        actionsRef: ref,
        onOpenChange: (_open: boolean, by: { cancel(): void }) => by.cancel(),
      })
    )
    onTestFinished(made.mount())
    const { heard } = follow<DialogState>(ref.current!)
    ref.current!.open()
    expect(ref.current!.state()).toEqual({ open: false })
    expect(heard).toEqual([])
  })
})

describe("a select's handle", () => {
  it("opens its list, says what is chosen, and follows it", async () => {
    const ref: { current: SelectActions<string> | null } = { current: null }
    const why: string[] = []
    const made = createSelect(
      signal({
        id: "hs",
        actionsRef: ref,
        defaultValue: "apple",
        onOpenChange: (open: boolean, by: { reason: string }) =>
          void why.push(`${open}: ${by.reason}`),
      })
    )
    onTestFinished(made.mount())
    const handle = ref.current!
    expect(handle.state()).toEqual({ open: false, value: "apple", values: [] })
    const { heard } = follow<SelectState<string>>(handle)
    handle.open()
    expect(handle.state()).toMatchObject({ open: true, value: "apple" })
    made.setValue("pear", details("item-press"))
    handle.close()
    await settle()
    expect(heard).toEqual([
      { open: true, value: "apple", values: [] },
      { open: true, value: "pear", values: [] },
      { open: false, value: "pear", values: [] },
    ])
    expect(why).toEqual(["true: imperative-action", "false: imperative-action"])
  })
})

describe("a carousel's handle", () => {
  it("says what the carousel is at, and follows it", async () => {
    style(`
      .view { display: flex; width: 300px; height: 60px; overflow: auto; scroll-snap-type: x mandatory; }
      .slide { flex: 0 0 100%; scroll-snap-align: start; }`)
    const root = mount(
      `<div id="root"><div id="view" class="view"><div class="slide">A</div><div class="slide">B</div><div class="slide">C</div></div></div>`
    )
    const ref: { current: CarouselActions | null } = { current: null }
    const made = createCarousel(signal({ id: "hc", actionsRef: ref }))
    const view = find(root, "view")
    onTestFinished(bind(find(root, "root"), made.root))
    onTestFinished(bind(view, made.viewport))
    for (const each of view.children) onTestFinished(bind(each as HTMLElement, made.item()))
    onTestFinished(made.mount())
    await expect.poll(() => made.count.peek()).toBe(3)
    const handle = ref.current!
    expect(handle.state()).toBe(made.state.peek())
    const { heard } = follow<CarouselState>(handle)
    // A scroll of the person's own is followed.
    view.scrollTo({ left: 320 })
    await expect.poll(() => heard.at(-1)?.index).toBe(1)
    expect(heard.at(-1)).toMatchObject({ index: 1, count: 3, atStart: false })
    // And a move the handle makes.
    handle.goTo(2)
    await expect.poll(() => heard.at(-1)?.index).toBe(2)
    expect(handle.state()).toMatchObject({ index: 2 })
  })
})

describe("a resizable group's handle", () => {
  it("says each panel's share, and follows them", async () => {
    style(`#hz { display: flex; width: 410px; height: 40px; } #hz > div { min-width: 0; }
      .bar { flex: 0 0 10px; }`)
    const root = mount(
      `<div id="hz"><div id="a"></div><div id="bar" class="bar"></div><div id="b"></div></div>`
    )
    const ref: { current: ResizableActions | null } = { current: null }
    const made = createResizable(signal({ id: "hz", actionsRef: ref }))
    onTestFinished(bind(find(root, "hz"), made.group))
    onTestFinished(
      bind(
        find(root, "a"),
        made.panel(() => ({ id: "a", defaultSize: 30 }))
      )
    )
    onTestFinished(
      bind(
        find(root, "b"),
        made.panel(() => ({ id: "b", defaultSize: 70 }))
      )
    )
    onTestFinished(bind(find(root, "bar"), made.handle()))
    onTestFinished(made.mount())
    await expect.poll(() => ref.current?.state().sizes.length).toBe(2)
    const handle = ref.current!
    expect(handle.state()).toEqual({ sizes: [30, 70], layout: { a: 30, b: 70 } })
    const { heard } = follow<ResizableState>(handle)
    handle.resize("a", 40)
    expect(heard.at(-1)).toEqual({ sizes: [40, 60], layout: { a: 40, b: 60 } })
  })
})

describe("a message scroller's handle", () => {
  it("says where the reader is, and is held while its viewport is in the page", async () => {
    style(`.view { height: 100px; overflow: auto; } .item { height: 80px; }`)
    const root = mount(
      `<div id="view" class="view"><div id="content"><div id="m1" class="item">One</div><div id="m2" class="item">Two</div></div></div>`
    )
    const ref: { current: MessageScrollerActions | null } = { current: null }
    const made = createMessageScroller(signal({ id: "hm", actionsRef: ref }))
    onTestFinished(made.mount())
    const unview = bind(find(root, "view"), made.viewport)
    onTestFinished(bind(find(root, "content"), made.content))
    onTestFinished(
      bind(
        find(root, "m1"),
        made.item(() => ({ value: "m1" }))
      )
    )
    onTestFinished(
      bind(
        find(root, "m2"),
        made.item(() => ({ value: "m2" }))
      )
    )
    const handle = ref.current!
    await expect.poll(() => handle.state().itemsInView.length).toBeGreaterThan(0)
    expect(handle.state()).toBe(made.state.peek())
    const { heard } = follow(handle)
    handle.scrollToTop()
    handle.scrollToBottom()
    await expect.poll(() => heard.length).toBeGreaterThan(0)
    unview()
    expect(ref.current).toBe(null)
  })
})
