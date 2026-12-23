import { describe, expect, it, onTestFinished } from "vite-plus/test"
import { userEvent } from "vite-plus/test/browser"

import { createAutocomplete } from "../../packages/core/src/autocomplete.ts"
import type { AutocompleteProps } from "../../packages/core/src/autocomplete.ts"
import { bind } from "../../packages/core/src/bind.ts"
import { createCombobox } from "../../packages/core/src/combobox.ts"
import type { Combobox, ComboboxEntry, ComboboxProps } from "../../packages/core/src/combobox.ts"
import { effect, signal, untracked } from "../../packages/core/src/reactivity.ts"
import type { ReadonlySignal } from "../../packages/core/src/reactivity.ts"
import { find, mount } from "./page.ts"

const PAGE = `
  <form id="form"><input id="input" /><button id="toggle" type="button">Open</button></form>
  <div id="positioner"><div id="popup"></div></div>`
const FRUITS = [
  { value: "apple", label: "Apple" },
  { value: "apricot", label: "Apricot" },
  { value: "banana", label: "Banana" },
  { value: "cherry", label: "Cherry" },
]

const settled = () => new Promise<void>((resolve) => setTimeout(resolve))
const press = (key: string) => userEvent.keyboard(`{${key}}`)

/** A list drawn as an adapter's `Collection` draws one: an entry that stays keeps its element. */
function collection(
  made: Combobox<string>,
  into: HTMLElement,
  entries: ReadonlySignal<readonly ComboboxEntry<string>[]>
) {
  const drawn = new Map<string, { element: HTMLElement; stop: () => void }>()
  const stop = effect(() => {
    const next = entries.get()
    untracked(() => {
      const kept = new Set(next.map((each) => each.key))
      for (const [key, each] of drawn) {
        if (kept.has(key)) continue
        each.stop()
        each.element.remove()
        drawn.delete(key)
      }
      next.forEach((entry, at) => {
        if (entry.type !== "item") return
        let own = drawn.get(entry.key)
        if (!own) {
          const element = document.createElement("div")
          element.textContent = entry.label
          into.insertBefore(element, into.children[at] ?? null)
          own = {
            element,
            stop: bind(
              element,
              made.item(entry.value, () => ({ id: `c-${entry.value}` }))
            ),
          }
          drawn.set(entry.key, own)
        } else if (into.children[at] !== own.element) {
          into.insertBefore(own.element, into.children[at] ?? null)
        }
      })
    })
  })
  return () => {
    stop()
    for (const each of drawn.values()) {
      each.stop()
      each.element.remove()
    }
  }
}

type Drawing = "markup" | "data"

/**
 * A combobox whose items name their values (`items`), its rows drawn in the markup or by a
 * `Collection`. What its input is told is heard as `[text, reason]`.
 */
function combobox(drawing: Drawing, given: Partial<ComboboxProps<string>> = {}, page = PAGE) {
  const root = mount(page)
  const told: [string, string][] = []
  const { onInputValueChange, ...rest } = given
  const props = signal<ComboboxProps<string>>({
    id: "c",
    items: FRUITS,
    onInputValueChange(text, by) {
      told.push([text, by.reason])
      onInputValueChange?.(text, by)
    },
    ...rest,
  })
  const made = createCombobox(props)
  const popup = find(root, "popup")
  const stops = [
    made.mount(),
    bind(find(root, "input"), made.input),
    bind(find(root, "toggle"), made.trigger),
    bind(find(root, "positioner"), made.positioner),
  ]
  if (drawing === "data") stops.push(collection(made, popup, made.entries()))
  else {
    for (const fruit of FRUITS) {
      const element = document.createElement("div")
      element.textContent = fruit.label
      popup.append(element)
      stops.push(
        bind(
          element,
          made.item(fruit.value, () => ({ id: `c-${fruit.value}` }))
        )
      )
    }
  }
  stops.push(bind(popup, made.popup))
  onTestFinished(() => {
    for (const stop of stops.reverse()) stop()
  })
  const input = find<HTMLInputElement>(root, "input")
  /** Sets props as a caller does: the others as they were. */
  const set = (next: Partial<ComboboxProps<string>>) => props.set({ ...props.peek(), ...next })
  const shown = () =>
    [...popup.querySelectorAll<HTMLElement>('[role="option"]')]
      .filter((each) => !each.hidden)
      .map((each) => each.textContent)
  return { root, made, input, popup, props, set, told, shown }
}

for (const drawing of ["markup", "data"] as const) {
  const where = drawing === "markup" ? "its rows in the markup" : "its rows drawn from data"

  describe(`a combobox whose caller sets its value after it is in the page, ${where}`, () => {
    it("shows the label of the value its caller sets", async () => {
      const { input, made, set, told, root } = combobox(drawing, { value: "banana" })
      expect(input.value).toBe("Banana")
      set({ value: "cherry" })
      await settled()
      expect(input.value).toBe("Cherry")
      expect(made.inputValue.peek()).toBe("Cherry")
      // Told as the text closing writes: put back to what is chosen.
      expect(told).toEqual([["Cherry", "input-reset"]])
      // And the row is the chosen one.
      expect(root.querySelector("#c-cherry")!.getAttribute("aria-selected")).toBe("true")
      // Again, from a value it did not start with.
      set({ value: "apple" })
      await settled()
      expect(input.value).toBe("Apple")
    })

    it("shows the label of a value its caller starts holding", async () => {
      const { input, set } = combobox(drawing, { defaultValue: "banana" })
      expect(input.value).toBe("Banana")
      set({ value: "apricot" })
      await settled()
      expect(input.value).toBe("Apricot")
    })

    it("empties its input when its caller sets `null`", async () => {
      const { input, set, told } = combobox(drawing, { value: "banana" })
      set({ value: null })
      await settled()
      expect(input.value).toBe("")
      expect(told).toEqual([["", "input-reset"]])
    })

    it("names a value no item names by the value itself, and by its label once one comes", async () => {
      const { input, set } = combobox(drawing, { value: "banana" })
      set({ value: "durian" })
      await settled()
      expect(input.value).toBe("durian")
      set({ items: [...FRUITS, { value: "durian", label: "Durian" }] })
      await settled()
      expect(input.value).toBe("Durian")
    })

    it("shows the label while its list is open with nothing typed", async () => {
      const { input, set, made, shown } = combobox(drawing, { value: "banana" })
      input.focus()
      await press("ArrowDown")
      await settled()
      expect(made.open.peek()).toBe(true)
      set({ value: "cherry" })
      await settled()
      expect(input.value).toBe("Cherry")
      // Nothing was typed: every item is still shown.
      expect(shown()).toEqual(["Apple", "Apricot", "Banana", "Cherry"])
    })

    it("over what the reader typed, shows the label of a value its caller sets, as Base UI's does", async () => {
      const { input, set, made } = combobox(drawing, { value: "banana" })
      input.focus()
      await userEvent.clear(input)
      // Emptied, nothing is chosen: the caller is asked for `null`, and gives it.
      set({ value: null })
      await userEvent.keyboard("ap")
      await settled()
      expect(made.open.peek()).toBe(true)
      expect(input.value).toBe("ap")
      set({ value: "cherry" })
      await settled()
      expect(input.value).toBe("Cherry")
    })

    it("keeps what the reader typed after a change of its own that its caller gives back later", async () => {
      // As a framework's binding does: it gives back what it was last told, a moment later.
      let answer = () => {}
      const held = combobox(drawing, {
        value: "banana",
        onValueChange: (next) => void (answer = () => held.set({ value: next })),
      })
      const { input } = held
      input.focus()
      // Emptied: `null` is asked for, and typed on before the caller gives it back.
      await userEvent.clear(input)
      await userEvent.keyboard("ch")
      answer()
      await settled()
      expect(input.value).toBe("ch")
      // Chosen by the keys, then typed at before the caller gives the choice back.
      await press("ArrowDown")
      await press("Enter")
      expect(input.value).toBe("Cherry")
      await press("Backspace")
      expect(input.value).toBe("Cherr")
      answer()
      await settled()
      expect(held.made.value.peek()).toBe("cherry")
      expect(input.value).toBe("Cherr")
    })

    it("leaves a text its caller holds: the caller writes it", async () => {
      const { input, set, told } = combobox(drawing, { value: "banana", inputValue: "Banana" })
      set({ value: "cherry" })
      await settled()
      expect(input.value).toBe("Banana")
      expect(told).toEqual([])
    })

    it("leaves a text its caller gave it to start with, as Base UI's does", async () => {
      const { input, set, told } = combobox(drawing, { value: "banana", defaultInputValue: "ban" })
      expect(input.value).toBe("ban")
      set({ value: "cherry" })
      await settled()
      expect(input.value).toBe("ban")
      expect(told).toEqual([])
    })
  })
}

describe("a combobox whose caller sets its value after it is in the page", () => {
  it("in a form, goes back to its first value when the form is reset, told as the reset", async () => {
    const held = combobox("markup", {
      value: "banana",
      name: "fruit",
      // Written back while it is told, as a caller's own state can be.
      onValueChange: (next) => {
        held.set({ value: next })
      },
    })
    held.set({ value: "cherry" })
    await settled()
    expect(held.input.value).toBe("Cherry")
    find<HTMLFormElement>(held.root, "form").reset()
    expect(held.made.value.peek()).toBe("banana")
    expect(held.input.value).toBe("Banana")
    // The value the reset asked for is not taken for one its caller set.
    expect(held.told.at(-1)).toEqual(["Banana", "form-reset"])
  })

  it("with its input in the popup, leaves the input to what is looked for", async () => {
    const PAGE_INSIDE = `
      <form id="form"><button id="toggle" type="button">Pick</button></form>
      <div id="positioner"><div id="popup"><input id="input" /></div></div>`
    const { input, set, told } = combobox("markup", { value: "banana" }, PAGE_INSIDE)
    await settled()
    // In the popup the text is only what is looked for: it starts empty.
    expect(input.value).toBe("")
    told.length = 0
    set({ value: "cherry" })
    await settled()
    expect(input.value).toBe("")
    expect(told).toEqual([])
  })

  it("with several values, leaves its input to what is typed", async () => {
    const root = mount(PAGE)
    const told: string[] = []
    const props = signal<ComboboxProps<string, true>>({
      id: "c",
      items: FRUITS,
      multiple: true,
      value: ["apple"],
      onInputValueChange: (text) => void told.push(text),
    })
    const made = createCombobox(props)
    for (const stop of [made.mount(), bind(find(root, "input"), made.input)]) onTestFinished(stop)
    const input = find<HTMLInputElement>(root, "input")
    expect(input.value).toBe("")
    props.set({ ...props.peek(), value: ["apple", "cherry"] })
    await settled()
    expect(made.values.peek()).toEqual(["apple", "cherry"])
    expect(input.value).toBe("")
    input.focus()
    await userEvent.keyboard("ba")
    props.set({ ...props.peek(), value: ["banana"] })
    await settled()
    expect(input.value).toBe("ba")
    expect(told).toEqual(["b", "ba"])
  })

  it("always in the page, its input keeps what was typed, as it does when an item is chosen", async () => {
    const root = mount(`<input id="input" /><div id="list"></div>`)
    const props = signal<ComboboxProps<string>>({
      id: "p",
      inline: true,
      items: FRUITS,
      value: null,
    })
    const made = createCombobox(props)
    const host = find(root, "list")
    for (const fruit of FRUITS) {
      const element = document.createElement("div")
      element.textContent = fruit.label
      host.append(element)
      onTestFinished(
        bind(
          element,
          made.item(fruit.value, () => ({ id: `p-${fruit.value}` }))
        )
      )
    }
    for (const stop of [
      made.mount(),
      bind(find(root, "input"), made.input),
      bind(host, made.popup),
    ])
      onTestFinished(stop)
    const input = find<HTMLInputElement>(root, "input")
    input.focus()
    await userEvent.keyboard("ap")
    props.set({ ...props.peek(), value: "cherry" })
    await settled()
    expect(made.value.peek()).toBe("cherry")
    expect(input.value).toBe("ap")
  })
})

describe("an autocomplete whose caller sets its value after it is in the page", () => {
  it("shows the text its caller sets: the text is its value", async () => {
    const root = mount(PAGE)
    const props = signal<AutocompleteProps>({ id: "a", value: "app" })
    const made = createAutocomplete(props)
    for (const stop of [made.mount(), bind(find(root, "input"), made.input)]) onTestFinished(stop)
    const input = find<HTMLInputElement>(root, "input")
    expect(input.value).toBe("app")
    props.set({ ...props.peek(), value: "banana" })
    await settled()
    expect(input.value).toBe("banana")
    props.set({ ...props.peek(), value: "" })
    await settled()
    expect(input.value).toBe("")
  })
})
