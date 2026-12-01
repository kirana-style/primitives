import { describe, expect, it, onTestFinished } from "vite-plus/test"
import { userEvent } from "vite-plus/test/browser"

import { bind } from "../../packages/core/src/bind.ts"
import { createCommand } from "../../packages/core/src/command.ts"
import type { CommandItemOptions, CommandProps } from "../../packages/core/src/command.ts"
import { signal } from "../../packages/core/src/reactivity.ts"
import { find, mount } from "./page.ts"

const settled = () => new Promise<void>((resolve) => setTimeout(resolve))

const PAGE = `
  <div id="root">
    <input id="input" />
    <div id="list">
      <div id="file"><div id="file-h">File</div><div data-item="new">New file</div><div data-item="open" data-keywords="load">Open</div></div>
      <div id="line"></div>
      <div id="edit"><div id="edit-h">Edit</div><div data-item="copy">Copy</div><div data-item="paste" data-off>Paste</div></div>
    </div>
  </div>`

function palette(
  given: Partial<CommandProps> = {},
  extra: { items?: Record<string, Partial<CommandItemOptions>>; always?: string[] } = {}
) {
  const root = mount(PAGE)
  const heard: string[] = []
  const props = signal<CommandProps>({
    id: "c",
    onSelect: (value, by) => void heard.push(`${value} ${by.source}`),
    ...given,
  })
  const made = createCommand(props)
  const input = find<HTMLInputElement>(root, "input")
  const list = find(root, "list")
  onTestFinished(bind(find(root, "root"), made.root))
  for (const name of ["file", "edit"]) {
    const group = made.group(`c-${name}`, () => extra.always?.includes(name))
    const element = find(root, name)
    // Its part names the element: found first.
    const heading = find(root, `${name}-h`)
    const items = [...element.querySelectorAll<HTMLElement>("[data-item]")]
    onTestFinished(bind(element, group.part))
    onTestFinished(bind(heading, group.heading))
    for (const each of items) {
      const value = each.dataset.item!
      const part = made.item(
        value,
        () => ({
          id: `c-${value}`,
          disabled: each.hasAttribute("data-off"),
          keywords: each.dataset.keywords?.split(" "),
          ...extra.items?.[value],
        }),
        group
      )
      onTestFinished(bind(each, part))
    }
  }
  onTestFinished(bind(find(root, "line"), made.separator()))
  onTestFinished(bind(input, made.input))
  onTestFinished(bind(list, made.list))
  const shown = () =>
    [...list.querySelectorAll<HTMLElement>('[role="option"]')]
      .filter((each) => !each.hidden && !each.parentElement!.hidden)
      .map((each) => each.id.slice(2))
  const active = () => input.getAttribute("aria-activedescendant")?.slice(2)
  const press = async (key: string) => {
    await userEvent.keyboard(`{${key}}`)
    await settled()
  }
  return { root, props, made, input, list, heard, shown, active, press }
}

describe("a command list", () => {
  it("highlights the first shown command from the start, so Enter does it", async () => {
    const { root, input, active, press, heard } = palette()
    expect(root.querySelector("#c-new")!.hasAttribute("data-highlighted")).toBe(true)
    expect(root.querySelector("#c-new")!.getAttribute("aria-selected")).toBe("true")
    // Named to a reader once focus is in the input, where it is read.
    expect(active()).toBe(undefined)
    input.focus()
    await settled()
    expect(active()).toBe("new")
    await press("Enter")
    expect(heard).toEqual(["new virtual"])
    // The first is the highlight: the next is a step from it.
    await press("ArrowDown")
    expect(active()).toBe("open")
    await userEvent.keyboard("co")
    await settled()
    expect(active()).toBe("copy")
    expect(root.querySelector("#c-open")!.hasAttribute("data-highlighted")).toBe(false)
  })

  it("highlights the first of the rows a caller draws for the text, once they are drawn", async () => {
    const root = mount(`<input id="i" /><div id="l"></div>`)
    const props = signal<CommandProps>({ id: "d", filter: null })
    const made = createCommand(props)
    const input = find<HTMLInputElement>(root, "i")
    const list = find(root, "l")
    onTestFinished(bind(input, made.input))
    onTestFinished(bind(list, made.list))
    const unbind = new Map<string, () => void>()
    // The caller's own list, drawn from data a moment after the text changes.
    const draw = (values: string[]) => {
      for (const [value, stop] of unbind) {
        if (values.includes(value)) continue
        stop()
        list.querySelector(`#d-${value}`)!.remove()
        unbind.delete(value)
      }
      for (const value of values) {
        if (unbind.has(value)) continue
        const element = document.createElement("div")
        element.textContent = value
        list.prepend(element)
        unbind.set(
          value,
          bind(
            element,
            made.item(value, () => ({ id: `d-${value}` }))
          )
        )
      }
    }
    onTestFinished(() => draw([]))
    draw(["apple", "apricot"].reverse())
    await settled()
    const active = () => input.getAttribute("aria-activedescendant")
    const lit = () => list.querySelector("[data-highlighted]")?.id
    expect(lit()).toBe("d-apple")
    input.focus()
    await settled()
    expect(active()).toBe("d-apple")
    await userEvent.keyboard("b")
    await settled()
    // The old rows are still the page's: the first of them, until the new ones come.
    expect(active()).toBe("d-apple")
    draw(["banana", "blueberry"].reverse())
    await settled()
    expect(active()).toBe("d-banana")
    expect(lit()).toBe("d-banana")
  })

  it("names an item given no value by its label, or by its text as it reads then", async () => {
    const root = mount(
      `<div id="list"><div id="a">Shown</div><div id="b"> Plain  <i>text</i><span hidden>no</span></div></div>`
    )
    const heard: string[] = []
    const made = createCommand(
      signal<CommandProps>({ id: "v", onSelect: (value) => void heard.push(value) })
    )
    // An item writes its id: found first.
    const [list, labelled, plain] = ["list", "a", "b"].map((id) => find(root, id))
    onTestFinished(bind(list!, made.list))
    onTestFinished(
      bind(
        labelled!,
        made.item(undefined, () => ({ id: "v-a", label: "Given" }))
      )
    )
    onTestFinished(
      bind(
        plain!,
        made.item(undefined, () => ({ id: "v-b" }))
      )
    )
    await settled()
    labelled!.click()
    plain!.click()
    plain!.querySelector("i")!.textContent = "words"
    plain!.click()
    expect(heard).toEqual(["Given", "Plain text", "Plain words"])
  })

  it("draws its first item highlighted before any element is known, as a server does", () => {
    const made = createCommand(signal<CommandProps>({ id: "s" }))
    // The input is drawn first, before any item is made.
    expect(made.input.props.peek()["aria-activedescendant"]).toBe(undefined)
    const one = made.item("one", () => ({ id: "s-one", disabled: true }))
    const two = made.item("two", () => ({ id: "s-two" }))
    expect(one.props.peek()["data-highlighted"]).toBe(undefined)
    expect(two.props.peek()["data-highlighted"]).toBe("")
    expect(two.props.peek()["aria-selected"]).toBe("true")
    // The input is drawn before its items: it names none until focus is in it.
    expect(made.input.props.peek()["aria-activedescendant"]).toBe(undefined)
    // An item the caller holds, or asks for at the start, made after one already drawn.
    for (const given of [{ highlightedValue: "two" }, { defaultHighlightedValue: "two" }]) {
      const other = createCommand(signal<CommandProps>({ id: "t", ...given }))
      const first = other.item("one", () => ({ id: "t-one" }))
      expect(first.props.peek()["data-highlighted"]).toBe(undefined)
      const second = other.item("two", () => ({ id: "t-two" }))
      expect(second.props.peek()["data-highlighted"]).toBe("")
    }
  })

  it("has no highlight until it is used without autoHighlight, then the first command", async () => {
    const { input, active, press, heard } = palette({ autoHighlight: false })
    expect(input.getAttribute("role")).toBe("combobox")
    expect(input.getAttribute("aria-controls")).toBe("c-list")
    expect(active()).toBe(undefined)
    input.focus()
    await settled()
    expect(active()).toBe("new")
    await press("ArrowDown")
    expect(active()).toBe("open")
    await press("ArrowDown")
    await press("ArrowDown")
    // The last that can be chosen: a disabled one is passed over, and the list has an end.
    expect(active()).toBe("copy")
    await press("Enter")
    expect(heard).toEqual(["copy virtual"])
  })

  it("goes round its ends with loop", async () => {
    const { input, active, press } = palette({ loop: true })
    input.focus()
    await settled()
    await press("ArrowUp")
    expect(active()).toBe("copy")
    await press("ArrowDown")
    expect(active()).toBe("new")
  })

  it("is filtered by what is typed: labels, keywords, groups and the line between them", async () => {
    const { root, input, list, made, shown, active } = palette()
    input.focus()
    await userEvent.keyboard("lo")
    await settled()
    expect(shown()).toEqual(["open"])
    expect(active()).toBe("open")
    expect(find(root, "edit").hidden).toBe(true)
    expect(find(root, "file").hidden).toBe(false)
    expect(find(root, "line").hidden).toBe(true)
    expect(find(root, "file").getAttribute("aria-labelledby")).toBe("c-file-heading")
    await userEvent.keyboard("z")
    await settled()
    expect(shown()).toEqual([])
    expect(made.empty.peek()).toBe(true)
    expect(list.hasAttribute("data-empty")).toBe(true)
    await userEvent.keyboard("{Backspace}{Backspace}{Backspace}")
    await settled()
    expect(shown()).toEqual(["new", "open", "copy", "paste"])
    expect(find(root, "line").hidden).toBe(false)
  })

  it("takes the caller's own filter, or none", async () => {
    const first = palette({ filter: (label, query) => label.startsWith(query) })
    first.input.focus()
    await userEvent.keyboard("O")
    await settled()
    expect(first.shown()).toEqual(["open"])
    const second = palette({ filter: null })
    second.input.focus()
    await userEvent.keyboard("zzz")
    await settled()
    expect(second.shown()).toEqual(["new", "open", "copy", "paste"])
  })

  it("follows a caller who holds the text, and one who refuses a change", async () => {
    const { input, props, shown } = palette({
      inputValue: "",
      onInputValueChange: (_value, by) => by.cancel(),
    })
    input.focus()
    await userEvent.keyboard("c")
    await settled()
    // Refused: the list is as it was, and the input says what the caller holds.
    expect(shown()).toEqual(["new", "open", "copy", "paste"])
    props.set({ ...props.peek(), inputValue: "cop" })
    await settled()
    expect(input.value).toBe("cop")
    expect(shown()).toEqual(["copy"])
  })

  it("lets a heading stand with no group around it", () => {
    const root = mount(`<div id="lone">Recent</div>`)
    const made = createCommand(signal<CommandProps>({ id: "c" }))
    onTestFinished(bind(find(root, "lone"), made.heading))
    expect(find(root, "lone").attributes.length).toBe(1)
  })

  it("says its text in its part, so a server draws it", () => {
    const made = createCommand(signal<CommandProps>({ id: "c", defaultInputValue: "cop" }))
    expect(made.input.props.peek().value).toBe("cop")
  })

  it("chooses what is pressed, but not a disabled item", async () => {
    const { root, heard } = palette()
    await userEvent.click(root.querySelector<HTMLElement>("#c-open")!)
    root.querySelector<HTMLElement>("#c-paste")!.click()
    expect(heard).toEqual(["open mouse"])
  })

  it("runs an item's own onSelect before the root's, by the keyboard and the pointer", async () => {
    const heard: string[] = []
    const { root, input, press } = palette(
      { onSelect: (value, by) => void heard.push(`root ${value} ${by.reason}`) },
      {
        items: {
          new: { onSelect: (value, by) => void heard.push(`item ${value} ${by.reason}`) },
          copy: { onSelect: (value) => void heard.push(`item ${value}`) },
          paste: { onSelect: (value) => void heard.push(`item ${value}`) },
        },
      }
    )
    input.focus()
    await settled()
    await press("Enter")
    expect(heard).toEqual(["item new item-press", "root new item-press"])
    heard.length = 0
    // Given no value, it is told its text, as the root is.
    await userEvent.click(root.querySelector<HTMLElement>("#c-copy")!)
    // One with no handler of its own: the root alone. A disabled one: neither.
    await userEvent.click(root.querySelector<HTMLElement>("#c-open")!)
    root.querySelector<HTMLElement>("#c-paste")!.click()
    expect(heard).toEqual(["item copy", "root copy item-press", "root open item-press"])
  })

  it("starts its highlight where asked, and tells it as it moves", async () => {
    const told: string[] = []
    const { root, input, made, active, press } = palette({
      defaultHighlightedValue: "open",
      onHighlightedValueChange: (value, by) => void told.push(`${value} ${by.reason}`),
    })
    const lit = () => root.querySelector("[data-highlighted]")?.id.slice(2)
    expect(lit()).toBe("open")
    expect(made.highlightedValue.peek()).toBe("open")
    // Where it starts is not a change.
    await settled()
    expect(told).toEqual([])
    input.focus()
    await settled()
    expect(active()).toBe("open")
    await press("ArrowDown")
    expect(active()).toBe("copy")
    expect(made.highlightedValue.peek()).toBe("copy")
    await userEvent.keyboard("e")
    await settled()
    // What is typed puts it on the first item still shown.
    expect(active()).toBe("new")
    expect(told).toEqual(["copy list-navigation", "new input-change"])
    // From elsewhere: the pointer may be at rest where the row is from a test before.
    await userEvent.hover(root.querySelector<HTMLElement>("#c-new")!)
    await userEvent.hover(root.querySelector<HTMLElement>("#c-open")!)
    await settled()
    expect(made.highlightedValue.peek()).toBe("open")
    expect(told.at(-1)).toBe("open item-hover")
  })

  it("lets a move be refused, and starts with none when asked for none", async () => {
    const { root, input, active, press } = palette({
      defaultHighlightedValue: null,
      onHighlightedValueChange: (value, by) => {
        if (value === "open") by.cancel()
      },
    })
    expect(root.querySelector("[data-highlighted]")).toBe(null)
    input.focus()
    await settled()
    // Focus with none highlighted puts it on the first.
    expect(active()).toBe("new")
    await press("ArrowDown")
    expect(active()).toBe("new")
  })

  it("shows the highlight its caller holds, and asks it for every move", async () => {
    const told: (string | null)[] = []
    const { root, input, props, made, active, press, heard } = palette({
      highlightedValue: "copy",
      onHighlightedValueChange: (value) => void told.push(value),
    })
    const lit = () => root.querySelector("[data-highlighted]")?.id.slice(2)
    // The caller's value wins over the first item shown, from the start.
    expect(lit()).toBe("copy")
    expect(made.highlightedValue.peek()).toBe("copy")
    input.focus()
    await settled()
    expect(active()).toBe("copy")
    // The keys step from the caller's item, and only ask.
    await press("ArrowUp")
    expect(told).toEqual(["open"])
    expect(lit()).toBe("copy")
    expect(active()).toBe("copy")
    // Enter chooses what is shown highlighted: the caller's.
    await press("Enter")
    expect(heard).toEqual(["copy virtual"])
    props.set({ ...props.peek(), highlightedValue: "open" })
    await settled()
    expect(lit()).toBe("open")
    expect(active()).toBe("open")
    await press("ArrowDown")
    expect(told).toEqual(["open", "copy"])
    // `null`: none is highlighted, though the list would highlight the first by itself.
    props.set({ ...props.peek(), highlightedValue: null })
    await settled()
    expect(lit()).toBe(undefined)
    expect(active()).toBe(undefined)
    expect(made.highlightedValue.peek()).toBe(null)
    expect(told).toEqual(["open", "copy"])
    await press("Enter")
    expect(heard).toEqual(["copy virtual"])
    // What is typed asks for the first item still shown, at each change of the text.
    await userEvent.keyboard("ne")
    await settled()
    expect(told).toEqual(["open", "copy", "new", "new"])
    expect(lit()).toBe(undefined)
    props.set({ ...props.peek(), highlightedValue: "new" })
    await settled()
    expect(lit()).toBe("new")
  })

  it("keeps an item and a group that always render under a filter that matches nothing", async () => {
    const { root, input, list, made, shown, active, heard, press } = palette(
      {},
      { items: { paste: { disabled: false, alwaysRender: true } }, always: ["file"] }
    )
    input.focus()
    await userEvent.keyboard("zzz")
    await settled()
    // The kept item is shown, and the keys reach it; its group is shown with it.
    expect(shown()).toEqual(["paste"])
    expect(find(root, "edit").hidden).toBe(false)
    // The kept group stays, with none of its items.
    expect(find(root, "file").hidden).toBe(false)
    expect(find(root, "c-new").hidden).toBe(true)
    // Nothing matched: the list says so still.
    expect(made.empty.peek()).toBe(true)
    expect(list.hasAttribute("data-empty")).toBe(true)
    expect(active()).toBe("paste")
    await press("Enter")
    expect(heard).toEqual(["paste virtual"])
  })
})
