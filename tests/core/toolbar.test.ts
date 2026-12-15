import { describe, expect, it, onTestFinished } from "vite-plus/test"
import { userEvent } from "vite-plus/test/browser"

import { bind } from "../../packages/core/src/bind.ts"
import { signal } from "../../packages/core/src/reactivity.ts"
import { createToggleGroup } from "../../packages/core/src/toggle-group.ts"
import type { ToggleGroupProps } from "../../packages/core/src/toggle-group.ts"
import { createToggle } from "../../packages/core/src/toggle.ts"
import type { Toggle, ToggleProps } from "../../packages/core/src/toggle.ts"
import { createToolbar } from "../../packages/core/src/toolbar.ts"
import type { ToolbarProps } from "../../packages/core/src/toolbar.ts"
import { find, focused, mount } from "./page.ts"

const press = (key: string) => userEvent.keyboard(key.length === 1 ? key : `{${key}}`)
const on = (root: HTMLElement) =>
  [...root.querySelectorAll('[aria-pressed="true"]')].map((each) => each.id)

const GROUP = `
  <button id="before">Before</button>
  <div id="group">
    <button id="bold">Bold</button>
    <button id="italic">Italic</button>
    <button id="off">Off</button>
    <button id="under">Underline</button>
  </div>
  <button id="after">After</button>`

function group(given: Partial<ToggleGroupProps<string>> = {}, dir?: "rtl") {
  const root = mount(GROUP)
  if (dir) root.setAttribute("dir", dir)
  const heard: string[][] = []
  const pressed: string[] = []
  const made = createToggleGroup(
    signal<ToggleGroupProps<string>>({ onValueChange: (next) => void heard.push(next), ...given })
  )
  onTestFinished(bind(find(root, "group"), made.root))
  for (const id of ["bold", "italic", "off", "under"]) {
    const toggle = createToggle(
      signal({
        value: id,
        disabled: id === "off",
        onPressedChange: (next: boolean) => void pressed.push(`${id}:${next}`),
      }),
      { group: made }
    )
    onTestFinished(bind(find(root, id), toggle.root))
  }
  return { root, made, heard, pressed }
}

describe("a toggle group", () => {
  it("is one stop for Tab, and the arrows move between its toggles", async () => {
    const { root } = group()
    expect(find(root, "group").getAttribute("role")).toBe("group")
    find(root, "before").focus()
    await press("Tab")
    expect(focused()).toBe("bold")
    expect(find(root, "italic").getAttribute("tabindex")).toBe("-1")
    await press("ArrowRight")
    expect(focused()).toBe("italic")
    await press("ArrowRight")
    // Past the disabled one, and round.
    expect(focused()).toBe("under")
    await press("ArrowRight")
    expect(focused()).toBe("bold")
    await press("End")
    expect(focused()).toBe("under")
    await press("Tab")
    expect(focused()).toBe("after")
    await userEvent.keyboard("{Shift>}{Tab}{/Shift}")
    // Back in at the toggle focus was last on.
    expect(focused()).toBe("under")
  })

  it("is one stop for Tab from the start: back from what follows it, its first toggle", async () => {
    const { root } = group()
    const stops = () =>
      ["bold", "italic", "off", "under"].map((id) => find(root, id).getAttribute("tabindex"))
    expect(stops()).toEqual(["0", "-1", "-1", "-1"])
    await new Promise((resolve) => setTimeout(resolve))
    expect(stops()).toEqual(["0", "-1", "-1", "-1"])
    find(root, "after").focus()
    await userEvent.keyboard("{Shift>}{Tab}{/Shift}")
    expect(focused()).toBe("bold")
    await userEvent.keyboard("{Shift>}{Tab}{/Shift}")
    expect(focused()).toBe("before")
  })

  it("stops on the first toggle that can take focus: by the order they were made before they are in a page, then by the page's", async () => {
    const root = mount(GROUP)
    const made = createToggleGroup(signal<ToggleGroupProps<string>>({}))
    const ids = ["bold", "italic", "off", "under"]
    // The first is disabled: the stop is the next. What a server writes, with no page to read:
    // each toggle as it is drawn, before the toggles after it are made.
    const given = ids.map((id) => signal<ToggleProps>({ value: id, disabled: id === "bold" }))
    const toggles: Toggle[] = []
    const written: unknown[] = []
    for (const props of given) {
      const toggle = createToggle(props, { group: made })
      toggles.push(toggle)
      written.push(toggle.root.props.peek().tabindex)
    }
    expect(written).toEqual(["-1", "0", "-1", "-1"])
    const stops = () => toggles.map((each) => each.root.props.peek().tabindex)
    expect(stops()).toEqual(["-1", "0", "-1", "-1"])
    onTestFinished(bind(find(root, "group"), made.root))
    // Attached in another order than the page's: the page's is what counts once they are in it.
    const unbind = [3, 2, 1, 0].map((at) => bind(find(root, ids[at]!), toggles[at]!.root))
    onTestFinished(() => {
      for (const each of unbind) each()
    })
    await new Promise((resolve) => setTimeout(resolve))
    const drawn = () => ids.map((id) => find(root, id).getAttribute("tabindex"))
    expect(drawn()).toEqual(["-1", "0", "-1", "-1"])
    // Focus on another: it is the stop.
    find(root, "under").focus()
    expect(drawn()).toEqual(["-1", "-1", "-1", "0"])
    // It leaves the page: the first that can take focus is the stop again.
    unbind[0]!()
    find(root, "under").remove()
    await new Promise((resolve) => setTimeout(resolve))
    expect(ids.slice(0, 3).map((id) => find(root, id).getAttribute("tabindex"))).toEqual([
      "-1",
      "0",
      "-1",
    ])
    // The first is enabled: it is the stop.
    given[0]!.set({ value: "bold" })
    expect(ids.slice(0, 3).map((id) => find(root, id).getAttribute("tabindex"))).toEqual([
      "0",
      "-1",
      "-1",
    ])
  })

  it("holds one pressed toggle, or none", async () => {
    const { root, heard, pressed } = group({ defaultValue: ["bold"] })
    expect(on(root)).toEqual(["bold"])
    find(root, "italic").click()
    expect(on(root)).toEqual(["italic"])
    find(root, "italic").click()
    expect(on(root)).toEqual([])
    find(root, "off").click()
    expect(heard).toEqual([["italic"], []])
    // A toggle's own caller hears its own press.
    expect(pressed).toEqual(["italic:true", "italic:false"])
    expect(find(root, "italic").hasAttribute("data-pressed")).toBe(false)
  })

  it("holds several when it is told to", () => {
    const { root, made } = group({ multiple: true })
    find(root, "bold").click()
    find(root, "under").click()
    find(root, "bold").click()
    find(root, "italic").click()
    expect(made.value.peek()).toEqual(["under", "italic"])
    expect(find(root, "group").hasAttribute("data-multiple")).toBe(true)
  })

  it("follows the reading direction, and a column goes down", async () => {
    const rtl = group({}, "rtl")
    find(rtl.root, "bold").focus()
    await press("ArrowLeft")
    expect(focused()).toBe("italic")
    const column = group({ orientation: "vertical" })
    find(column.root, "bold").focus()
    await press("ArrowRight")
    expect(focused()).toBe("bold")
    await press("ArrowDown")
    expect(focused()).toBe("italic")
  })

  it("a caller who refuses keeps the value; the toggle's caller was asked first", () => {
    const { root, pressed } = group({ onValueChange: (_next, by) => by.cancel() })
    find(root, "bold").click()
    expect(on(root)).toEqual([])
    expect(pressed).toEqual(["bold:true"])
  })

  it("a toggle's own refusal keeps it as it was, and the group's value too", () => {
    const root = mount(GROUP)
    const order: string[] = []
    const made = createToggleGroup(
      signal<ToggleGroupProps<string>>({ onValueChange: () => void order.push("group") })
    )
    onTestFinished(bind(find(root, "group"), made.root))
    let refuse = true
    const toggle = createToggle(
      signal<ToggleProps>({
        value: "bold",
        onPressedChange: (_next, by) => {
          order.push("toggle")
          if (refuse) by.cancel()
        },
      }),
      { group: made }
    )
    onTestFinished(bind(find(root, "bold"), toggle.root))
    find(root, "bold").click()
    expect(made.value.peek()).toEqual([])
    expect(find(root, "bold").getAttribute("aria-pressed")).toBe("false")
    expect(order).toEqual(["toggle"])
    // Not refused: the toggle's caller is heard before the group's.
    refuse = false
    order.length = 0
    find(root, "bold").click()
    expect(order).toEqual(["toggle", "group"])
    expect(made.value.peek()).toEqual(["bold"])
  })

  it("a toggle with no value in a group keeps its own pressed state", async () => {
    const root = mount(GROUP)
    const made = createToggleGroup(signal<ToggleGroupProps<string>>({ defaultValue: ["bold"] }))
    onTestFinished(bind(find(root, "group"), made.root))
    onTestFinished(
      bind(find(root, "bold"), createToggle(signal({ value: "bold" }), { group: made }).root)
    )
    const heard: boolean[] = []
    const loose = createToggle(
      signal({ defaultPressed: true, onPressedChange: (next: boolean) => void heard.push(next) }),
      { group: made }
    )
    onTestFinished(bind(find(root, "italic"), loose.root))
    const held = createToggle(signal({ pressed: false }), { group: made })
    onTestFinished(bind(find(root, "under"), held.root))
    expect(find(root, "italic").getAttribute("aria-pressed")).toBe("true")
    expect(find(root, "under").getAttribute("aria-pressed")).toBe("false")
    find(root, "italic").click()
    expect(heard).toEqual([false])
    expect(find(root, "italic").getAttribute("aria-pressed")).toBe("false")
    // The group's value is not touched by it.
    expect(made.value.peek()).toEqual(["bold"])
    expect(find(root, "bold").getAttribute("aria-pressed")).toBe("true")
    // It is still one of the group's stops for the arrows.
    find(root, "bold").focus()
    await press("ArrowRight")
    expect(focused()).toBe("italic")
  })

  it("reads Base UI's `loopFocus` as the older `loop`, `loopFocus` winning", async () => {
    for (const [given, wraps] of [
      [{}, true],
      [{ loopFocus: false }, false],
      [{ loop: false }, false],
      [{ loopFocus: true, loop: false }, true],
      [{ loopFocus: false, loop: true }, false],
    ] as const) {
      const { root } = group(given)
      find(root, "under").focus()
      await press("ArrowRight")
      expect(focused(), JSON.stringify(given)).toBe(wraps ? "bold" : "under")
      root.remove()
    }
  })
})

const BAR = `
  <button id="before">Before</button>
  <div id="bar">
    <button id="save">Save</button>
    <button id="gone" disabled>Gone</button>
    <a id="link" href="#x">Link</a>
    <input id="zoom" value="100" />
    <div id="marks"><button id="b">B</button><button id="i">I</button></div>
    <button id="alone">Pin</button>
    <div id="line"></div>
  </div>
  <button id="after">After</button>`

function toolbar(given: ToolbarProps = {}) {
  const root = mount(BAR)
  const made = createToolbar(signal(given))
  onTestFinished(bind(find(root, "bar"), made.root))
  onTestFinished(bind(find(root, "save"), made.button()))
  onTestFinished(
    bind(
      find(root, "gone"),
      // Disabled the element's own way: the arrows pass it.
      made.button(() => ({ disabled: true, focusableWhenDisabled: false }))
    )
  )
  onTestFinished(bind(find(root, "link"), made.link()))
  onTestFinished(bind(find(root, "zoom"), made.input()))
  onTestFinished(bind(find(root, "line"), made.separator))
  // A toggle group inside it: the stop and the arrows are the toolbar's.
  const marks = createToggleGroup(signal<ToggleGroupProps<string>>({ multiple: true }), {
    toolbar: made,
  })
  onTestFinished(bind(find(root, "marks"), marks.root))
  for (const id of ["b", "i"]) {
    onTestFinished(bind(find(root, id), createToggle(signal({ value: id }), { group: marks }).root))
  }
  // And a toggle of its own.
  onTestFinished(bind(find(root, "alone"), createToggle(signal({}), { toolbar: made }).root))
  return { root, made, marks }
}

describe("a toolbar", () => {
  it("is one stop for Tab over buttons, links, inputs and toggles alike", async () => {
    const { root } = toolbar()
    const bar = find(root, "bar")
    expect(bar.getAttribute("role")).toBe("toolbar")
    expect(bar.getAttribute("aria-orientation")).toBe("horizontal")
    find(root, "before").focus()
    await press("Tab")
    expect(focused()).toBe("save")
    await press("ArrowRight")
    // Past the disabled button.
    expect(focused()).toBe("link")
    await press("ArrowRight")
    expect(focused()).toBe("zoom")
    await press("Tab")
    expect(focused()).toBe("after")
    await userEvent.keyboard("{Shift>}{Tab}{/Shift}")
    expect(focused()).toBe("zoom")
    expect(find(root, "line").getAttribute("aria-orientation")).toBe("vertical")
  })

  it("is one stop for Tab from the start: back from what follows it, its first item", async () => {
    const { root } = toolbar()
    const ids = ["save", "gone", "link", "zoom", "b", "i", "alone"]
    const stops = () => ids.map((id) => find(root, id).getAttribute("tabindex"))
    expect(stops()).toEqual(["0", "-1", "-1", "-1", "-1", "-1", "-1"])
    await new Promise((resolve) => setTimeout(resolve))
    expect(stops()).toEqual(["0", "-1", "-1", "-1", "-1", "-1", "-1"])
    find(root, "after").focus()
    await userEvent.keyboard("{Shift>}{Tab}{/Shift}")
    expect(focused()).toBe("save")
  })

  it("stops on the first item that can take focus, as a server makes them", () => {
    const made = createToolbar(signal({}))
    // Disabled the element's own way, the first cannot take focus; disabled and still
    // focusable, as Base UI's are by default, the second can.
    const parts = [
      made.button(() => ({ disabled: true, focusableWhenDisabled: false })),
      made.button(() => ({ disabled: true })),
      made.link(),
      made.input(),
    ]
    expect(parts.map((part) => part.props.peek().tabindex)).toEqual(["-1", "0", "-1", "-1"])
    // A toggle group's toggles in it are the toolbar's: the first of them, when nothing before
    // them can take focus.
    const bar = createToolbar(signal({ disabled: true }))
    const marks = createToggleGroup(signal<ToggleGroupProps<string>>({}), { toolbar: bar })
    const written = [
      bar.button(() => ({ focusableWhenDisabled: false })).props.peek().tabindex,
      createToggle(signal({ value: "b" }), { group: marks }).root.props.peek().tabindex,
      bar.link().props.peek().tabindex,
    ]
    // The toolbar is disabled: the toggle is too, and the link keeps focus.
    expect(written).toEqual(["-1", "-1", "0"])
  })

  it("an input keeps its arrows until the caret is at an end", async () => {
    const { root } = toolbar()
    const zoom = find<HTMLInputElement>(root, "zoom")
    zoom.focus()
    zoom.setSelectionRange(1, 1)
    await press("ArrowRight")
    expect(focused()).toBe("zoom")
    expect(zoom.selectionStart).toBe(2)
    zoom.setSelectionRange(3, 3)
    await press("ArrowRight")
    expect(focused()).toBe("b")
    await press("ArrowLeft")
    expect(focused()).toBe("zoom")
    zoom.setSelectionRange(0, 0)
    await press("ArrowLeft")
    expect(focused()).toBe("link")
  })

  it("carries a toggle group and a toggle as its own items", async () => {
    const { root, marks } = toolbar()
    find(root, "b").focus()
    await press("ArrowRight")
    expect(focused()).toBe("i")
    await press("ArrowRight")
    // Out of the group, on to the next item: one row of stops.
    expect(focused()).toBe("alone")
    await press("ArrowRight")
    expect(focused()).toBe("save")
    await press(" ")
    find(root, "b").click()
    find(root, "alone").click()
    expect(marks.value.peek()).toEqual(["b"])
    expect(find(root, "alone").getAttribute("aria-pressed")).toBe("true")
    expect(find(root, "i").getAttribute("tabindex")).toBe("-1")
  })

  it("keeps a disabled control focusable by default, as Base UI's, and lets it do nothing", async () => {
    const root = mount(`
      <div id="bar"><button id="one">One</button><button id="held">Held</button>
      <input id="text" value="ab" /><button id="three">Three</button></div>`)
    const made = createToolbar(signal({}))
    onTestFinished(bind(find(root, "bar"), made.root))
    onTestFinished(bind(find(root, "one"), made.button()))
    onTestFinished(
      bind(
        find(root, "held"),
        made.button(() => ({ disabled: true }))
      )
    )
    onTestFinished(
      bind(
        find(root, "text"),
        made.input(() => ({ disabled: true }))
      )
    )
    onTestFinished(bind(find(root, "three"), made.button()))
    const held = find<HTMLButtonElement>(root, "held")
    expect(held.disabled).toBe(false)
    expect(held.getAttribute("aria-disabled")).toBe("true")
    expect(held.hasAttribute("data-disabled")).toBe(true)
    // Present whenever it can keep focus, disabled or not, as Base UI writes it.
    expect(held.hasAttribute("data-focusable")).toBe(true)
    expect(find(root, "one").hasAttribute("data-focusable")).toBe(true)
    expect(find(root, "one").hasAttribute("aria-disabled")).toBe(false)
    expect(find<HTMLInputElement>(root, "text").disabled).toBe(false)
    find(root, "one").focus()
    await press("ArrowRight")
    expect(focused()).toBe("held")
    let pressed = 0
    held.addEventListener("click", (event) => void (event.defaultPrevented || pressed++))
    held.click()
    await press("Enter")
    await press(" ")
    expect(pressed).toBe(0)
    await press("ArrowRight")
    expect(focused()).toBe("text")
    // Typing does nothing in a disabled input that keeps focus.
    await press("x")
    expect(find<HTMLInputElement>(root, "text").value).toBe("ab")
    // Nor are the arrows its own: they are the toolbar's.
    await press("ArrowRight")
    expect(focused()).toBe("three")
  })

  it("disabled, so is everything in it", () => {
    const { root } = toolbar({ disabled: true })
    // Its own controls keep focus, as Base UI's; a toggle is disabled its own way.
    expect(find<HTMLButtonElement>(root, "save").getAttribute("aria-disabled")).toBe("true")
    expect(find<HTMLButtonElement>(root, "b").disabled).toBe(true)
    expect(find<HTMLButtonElement>(root, "alone").disabled).toBe(true)
  })

  it("a disabled group disables the controls inside it, as the root's disabled does", async () => {
    const root = mount(`
      <div id="bar">
        <button id="one">One</button>
        <div id="set">
          <button id="cut">Cut</button>
          <button id="gone">Gone</button>
          <input id="size" value="12" />
          <a id="help" href="#help">Help</a>
          <button id="pin">Pin</button>
          <div id="marks"><button id="b">B</button></div>
        </div>
        <button id="two">Two</button>
      </div>`)
    const off = signal({ disabled: true })
    const made = createToolbar(signal({}))
    const set = made.group(() => off.get())
    const inside = set.toolbar
    onTestFinished(bind(find(root, "bar"), made.root))
    onTestFinished(bind(find(root, "one"), made.button()))
    onTestFinished(bind(find(root, "set"), set))
    onTestFinished(bind(find(root, "cut"), inside.button()))
    onTestFinished(
      bind(
        find(root, "gone"),
        inside.button(() => ({ focusableWhenDisabled: false }))
      )
    )
    onTestFinished(bind(find(root, "size"), inside.input()))
    onTestFinished(bind(find(root, "help"), inside.link()))
    onTestFinished(bind(find(root, "pin"), createToggle(signal({}), { toolbar: inside }).root))
    const marks = createToggleGroup(signal<ToggleGroupProps<string>>({}), { toolbar: inside })
    onTestFinished(bind(find(root, "marks"), marks.root))
    onTestFinished(
      bind(find(root, "b"), createToggle(signal({ value: "b" }), { group: marks }).root)
    )
    onTestFinished(bind(find(root, "two"), made.button()))

    expect(find(root, "set").hasAttribute("data-disabled")).toBe(true)
    // The same attributes as in a disabled toolbar: focusable controls say `aria-disabled`.
    for (const id of ["cut", "size", "help"]) {
      expect(find(root, id).getAttribute("aria-disabled")).toBe("true")
      expect(find(root, id).hasAttribute("data-disabled")).toBe(true)
    }
    expect(find<HTMLButtonElement>(root, "gone").disabled).toBe(true)
    expect(find<HTMLButtonElement>(root, "pin").disabled).toBe(true)
    expect(find<HTMLButtonElement>(root, "b").disabled).toBe(true)
    expect(find(root, "one").hasAttribute("data-disabled")).toBe(false)
    // A press does nothing, and the arrows reach what keeps focus and pass the rest.
    let pressed = 0
    for (const id of ["cut", "help"])
      find(root, id).addEventListener(
        "click",
        (event) => void (event.defaultPrevented || pressed++)
      )
    find(root, "cut").click()
    find(root, "help").click()
    expect(pressed).toBe(0)
    expect(location.hash).not.toBe("#help")
    find(root, "one").focus()
    await press("ArrowRight")
    expect(focused()).toBe("cut")
    await press("ArrowRight")
    expect(focused()).toBe("size")
    await press("ArrowRight")
    expect(focused()).toBe("help")
    await press("Enter")
    expect(location.hash).not.toBe("#help")
    await press("ArrowRight")
    expect(focused()).toBe("two")
    // Enabled again, everything in it is.
    off.set({ disabled: false })
    expect(find(root, "cut").hasAttribute("aria-disabled")).toBe(false)
    expect(find(root, "help").hasAttribute("aria-disabled")).toBe(false)
    expect(find<HTMLButtonElement>(root, "pin").disabled).toBe(false)
    expect(find<HTMLButtonElement>(root, "b").disabled).toBe(false)
  })

  it("a link in a disabled toolbar says it, and a press on it does nothing", async () => {
    const { root } = toolbar({ disabled: true })
    const link = find(root, "link")
    expect(link.getAttribute("aria-disabled")).toBe("true")
    let followed = 0
    link.addEventListener("click", (event) => void (event.defaultPrevented || followed++))
    link.click()
    expect(followed).toBe(0)
    expect(location.hash).not.toBe("#x")
    // It stays where the arrows reach it, as the toolbar's other disabled items do.
    expect(link.hasAttribute("data-focusable")).toBe(true)
    find(root, "save").focus()
    await press("ArrowRight")
    expect(focused()).toBe("link")
  })
})
