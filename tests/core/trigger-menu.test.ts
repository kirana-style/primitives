import { describe, expect, it, onTestFinished } from "vite-plus/test"
import { userEvent } from "vite-plus/test/browser"

import { bind } from "../../packages/core/src/bind.ts"
import { effect, signal, untracked } from "../../packages/core/src/reactivity.ts"
import { caretRect } from "../../packages/core/src/services/caret.ts"
import { createTriggerMenu } from "../../packages/core/src/trigger-menu.ts"
import type { TriggerMenuProps } from "../../packages/core/src/trigger-menu.ts"
import { find, focused, mount, style } from "./page.ts"

const PEOPLE: [string, string, boolean?][] = [
  ["hollis", "Hollis Grant"],
  ["ines", "Inès Moreau"],
  ["kofi", "Kofi Mensah"],
  ["tomasz", "Tomasz Wójcik", true],
]
const COMMANDS = ["status", "clear"]

/**
 * A trigger menu drawn as an adapter draws one, in plain DOM: a field, and its popup while it
 * is `mounted`, with people for `@` and, in a group, commands for `/`.
 */
function menu(given: Partial<TriggerMenuProps> = {}, kind: "textarea" | "input" = "textarea") {
  style(`
    #field { font: 16px/20px monospace; width: 400px; padding: 4px; border: 1px solid; margin: 40px }
    [role="option"][hidden], [role="group"][hidden] { display: none }
  `)
  const root = mount(
    `<form id="form"><${kind} id="field"${kind === "input" ? " />" : "></textarea>"}</form>
     <button id="after" type="button">After</button>`
  )
  const heard: string[] = []
  const props = signal<TriggerMenuProps>({
    id: "m",
    triggers: ["@", "/"],
    onOpenChange: (open, by) => void heard.push(`${open ? "open" : "close"} ${by.reason}`),
    onSelect: (value, by) => void heard.push(`select ${value} ${by.trigger}${by.query}`),
    ...given,
  })
  const made = createTriggerMenu(props)
  const field = find<HTMLTextAreaElement>(root, "field")
  const stops = [bind(field, kind === "input" ? made.input : made.textarea)]
  let positioner: HTMLElement | undefined
  let popup: HTMLElement | undefined
  let undo: (() => void)[] = []
  stops.push(
    effect(() => {
      const mounted = made.mounted.get()
      untracked(() => {
        if (mounted && !positioner) {
          positioner = document.createElement("div")
          popup = document.createElement("div")
          positioner.append(popup)
          for (const [value, label, disabled] of PEOPLE) {
            const element = document.createElement("div")
            element.textContent = label
            popup.append(element)
            undo.push(
              bind(
                element,
                made.item(value, () => ({ id: `m-${value}`, label, disabled, trigger: "@" }))
              )
            )
          }
          const group = made.group("m-commands", () => "/")
          const box = document.createElement("div")
          const heading = document.createElement("div")
          heading.textContent = "Commands"
          box.append(heading)
          popup.append(box)
          undo.push(bind(box, group.part), bind(heading, group.label))
          for (const command of COMMANDS) {
            const element = document.createElement("div")
            element.textContent = command
            box.append(element)
            undo.push(
              bind(
                element,
                made.item(command, () => ({ id: `m-${command}` }), group)
              )
            )
          }
          document.body.append(positioner)
          undo.push(bind(positioner, made.positioner), bind(popup, made.popup))
        } else if (!mounted && positioner) {
          for (const each of undo.reverse()) each()
          undo = []
          positioner.remove()
          positioner = undefined
          popup = undefined
        }
      })
    }),
    made.mount()
  )
  onTestFinished(() => {
    for (const each of undo.reverse()) each()
    for (const stop of stops.reverse()) stop()
    positioner?.remove()
  })
  const shown = () =>
    [...(popup?.querySelectorAll<HTMLElement>('[role="option"]') ?? [])]
      .filter((each) => !each.hidden && !each.parentElement!.hidden)
      .map((each) => each.id.slice(2))
  const lit = () => popup?.querySelector("[data-highlighted]")?.id.slice(2)
  const active = () => field.getAttribute("aria-activedescendant")?.slice(2)
  const option = (value: string) => popup!.querySelector<HTMLElement>(`#m-${value}`)!
  return {
    root,
    made,
    props,
    field,
    heard,
    shown,
    lit,
    active,
    option,
    positioner: () => positioner,
    popup: () => popup,
  }
}

const press = (key: string) => userEvent.keyboard(key.length === 1 ? key : `{${key}}`)
const settled = () => new Promise((resolve) => setTimeout(resolve))
async function type(text: string) {
  await userEvent.keyboard(text)
  await settled()
}

describe("a trigger menu", () => {
  it("opens at a trigger typed at the start, after a space or an opener, never inside a word", async () => {
    const { field, made, heard } = menu()
    field.focus()
    await type("@")
    expect(made.open.peek()).toBe(true)
    expect(made.trigger.peek()).toBe("@")
    expect(heard).toEqual(["open input-change"])
    await press("Escape")
    await settled()
    await type(" email@")
    expect(made.open.peek()).toBe(false)
    await type(" (@")
    expect(made.open.peek()).toBe(true)
    await press("Escape")
    await type("{Shift>}{Enter}{/Shift}/")
    expect(made.open.peek()).toBe(true)
    expect(made.trigger.peek()).toBe("/")
    // Typed before another trigger, at the start of the text: the caret says where it went.
    await press("Escape")
    field.setSelectionRange(0, 0)
    await type("@")
    expect(made.open.peek()).toBe(true)
    expect(made.trigger.peek()).toBe("@")
    expect(made.query.peek()).toBe("")
  })

  it("lists the items of the trigger typed, filtered by what follows it, without regard to case or accents", async () => {
    const { field, shown, made } = menu()
    field.focus()
    await type("hi @")
    expect(shown()).toEqual(["hollis", "ines", "kofi", "tomasz"])
    await type("INE")
    expect(made.query.peek()).toBe("INE")
    expect(shown()).toEqual(["ines"])
    await press("Escape")
    await type(" /")
    expect(shown()).toEqual(["status", "clear"])
    await type("cl")
    expect(shown()).toEqual(["clear"])
  })

  it("keeps focus in the field, and names the highlighted item once an arrow key has moved it", async () => {
    const { field, lit, active, made } = menu()
    field.focus()
    await type("@")
    // The first is highlighted, for Enter, but not said while letters are being typed.
    expect(lit()).toBe("hollis")
    expect(active()).toBe(undefined)
    expect(field.getAttribute("aria-controls")).toBe("m-popup")
    expect(field.hasAttribute("role")).toBe(false)
    expect(field.hasAttribute("aria-expanded")).toBe(false)
    expect(field.getAttribute("data-trigger")).toBe("@")
    expect(field.getAttribute("data-triggers")).toBe("@ /")
    await press("ArrowDown")
    expect(active()).toBe("ines")
    expect(lit()).toBe("ines")
    expect(focused()).toBe("field")
    // The disabled one is passed over, and the last goes round to the first.
    await press("ArrowDown")
    await press("ArrowDown")
    expect(active()).toBe("hollis")
    await press("ArrowUp")
    expect(active()).toBe("kofi")
    // What is typed next is read back again: the name is not said until the next arrow.
    await type("k")
    expect(active()).toBe(undefined)
    expect(lit()).toBe("kofi")
    expect(made.open.peek()).toBe(true)
    // The caret did not move for the arrows.
    expect(field.value).toBe("@k")
    expect(field.selectionStart).toBe(2)
  })

  it("writes the chosen item in place of the trigger and what followed it, as typing would", async () => {
    const { field, heard, made } = menu()
    const written: string[] = []
    field.addEventListener("input", (event) =>
      written.push(`${(event as InputEvent).inputType} ${field.value}`)
    )
    field.focus()
    await type("hi , and")
    for (const _ of ", and") await press("ArrowLeft")
    // Typed before what is there already, which stays where it is.
    await type("@holl")
    expect(made.open.peek()).toBe(true)
    written.length = 0
    await press("Enter")
    expect(field.value).toBe("hi @Hollis Grant , and")
    expect(field.selectionStart).toBe("hi @Hollis Grant ".length)
    expect(heard).toContain("select hollis @holl")
    expect(heard.at(-1)).toBe("close item-press")
    expect(made.open.peek()).toBe(false)
    // A framework that holds the text hears it as it hears a key.
    expect(written).toEqual(["insertText hi @Hollis Grant , and"])
    expect(focused()).toBe("field")
    // Undo takes it back to what was typed.
    document.execCommand("undo")
    expect(field.value).toBe("hi @holl, and")
  })

  it("chooses an item pressed, with focus and the caret staying in the field", async () => {
    const { field, option, made } = menu()
    field.focus()
    await type("@k")
    await userEvent.click(option("kofi"))
    await settled()
    expect(field.value).toBe("@Kofi Mensah ")
    expect(focused()).toBe("field")
    expect(made.open.peek()).toBe(false)
    // A disabled item is not chosen.
    await type("@")
    await userEvent.click(option("tomasz"), { force: true })
    await settled()
    expect(field.value).toBe("@Kofi Mensah @")
  })

  it("closes on Escape, keeps the text and focus, and does not open again as typing goes on", async () => {
    const { field, made, heard } = menu()
    field.focus()
    await type("@ho")
    await press("Escape")
    await settled()
    expect(made.open.peek()).toBe(false)
    expect(heard.at(-1)).toBe("close escape-key")
    expect(field.value).toBe("@ho")
    expect(focused()).toBe("field")
    await type("l")
    expect(made.open.peek()).toBe(false)
    // A trigger typed again opens it again.
    await type(" @")
    expect(made.open.peek()).toBe(true)
  })

  it("opens for a trigger typed, not for typing in what followed one before", async () => {
    const { field, made } = menu()
    field.focus()
    await type("hi @hol, then")
    expect(made.open.peek()).toBe(false)
    for (const _ of ", then") await press("ArrowLeft")
    await type("l")
    expect(field.value).toBe("hi @holl, then")
    expect(made.open.peek()).toBe(false)
    // Focus that comes back to a trigger's text does not open it either.
    field.blur()
    field.focus()
    field.setSelectionRange(8, 8)
    await settled()
    expect(made.open.peek()).toBe(false)
  })

  it("closes when the caret leaves what was typed after the trigger", async () => {
    const { field, made, heard } = menu()
    field.focus()
    await type("say @kof")
    // Back inside what was typed, the query is what lies before the caret.
    await press("ArrowLeft")
    expect(made.open.peek()).toBe(true)
    expect(made.query.peek()).toBe("ko")
    await press("ArrowLeft")
    await press("ArrowLeft")
    expect(made.open.peek()).toBe(true)
    await press("ArrowLeft")
    await settled()
    expect(made.open.peek()).toBe(false)
    expect(heard.at(-1)).toBe("close caret-move")
    // Past the end of what was typed, too.
    await type("{End} @k")
    field.setSelectionRange(2, 2)
    await settled()
    expect(made.open.peek()).toBe(false)
  })

  it("closes on a space that no item answers, and stays open on one that some item's name has", async () => {
    const { field, made, shown } = menu()
    field.focus()
    await type("@hollis g")
    expect(made.open.peek()).toBe(true)
    expect(shown()).toEqual(["hollis"])
    await type("x")
    expect(made.open.peek()).toBe(false)
    // With nothing shown and no space, it stays, saying it is empty.
    await type(" @zz")
    expect(made.open.peek()).toBe(true)
    expect(made.empty.peek()).toBe(true)
    await type(" ")
    expect(made.open.peek()).toBe(false)
    // A trigger followed by a space is not one.
    await type("@ ")
    expect(made.open.peek()).toBe(false)
  })

  it("closes at a line's end, and on leaving the field", async () => {
    const { field, made, heard } = menu()
    field.focus()
    await type("@kofi")
    await type("{Shift>}{Enter}{/Shift}")
    expect(made.open.peek()).toBe(false)
    expect(heard.at(-1)).toBe("close input-change")
    await type("@")
    expect(made.open.peek()).toBe(true)
    await press("Tab")
    await settled()
    // Tab with an item highlighted chooses it, and focus stays.
    expect(field.value).toBe("@kofi\n@Hollis Grant ")
    expect(focused()).toBe("field")
    await type("@")
    field.blur()
    await settled()
    expect(made.open.peek()).toBe(false)
    expect(heard.at(-1)).toBe("close focus-out")
  })

  it("lets Enter be the field's own while no item is highlighted", async () => {
    const { field, made } = menu({ autoHighlight: false })
    field.focus()
    await type("@k")
    expect(made.open.peek()).toBe(true)
    await press("Enter")
    expect(field.value).toBe("@k\n")
    expect(made.open.peek()).toBe(false)
    await type("@")
    await press("ArrowDown")
    await press("Enter")
    expect(field.value).toBe("@k\n@Hollis Grant ")
  })

  it("is placed under the trigger, and stays there as the query grows", async () => {
    const { field, positioner } = menu()
    field.focus()
    await type("well @")
    await settled()
    const at = caretRect(field, 5)!
    const placed = () => positioner()!.getBoundingClientRect()
    expect(Math.abs(placed().left - at.left)).toBeLessThan(1)
    expect(placed().top).toBeGreaterThanOrEqual(at.bottom - 1)
    await type("hol")
    await settled()
    expect(Math.abs(placed().left - at.left)).toBeLessThan(1)
    expect(positioner()!.getAttribute("data-side")).toBe("bottom")
    expect(positioner()!.getAttribute("data-trigger")).toBe("@")
  })

  it("hears what a caller says of opening, choosing and what to write", async () => {
    const refused = menu({ onOpenChange: (_open, by) => by.cancel() })
    refused.field.focus()
    await type("@ho")
    expect(refused.made.open.peek()).toBe(false)
    refused.field.blur()

    const kept = menu({ onSelect: (_value, by) => by.cancel() })
    kept.field.focus()
    await type("@ho")
    await press("Enter")
    // Nothing written, and closed all the same.
    expect(kept.field.value).toBe("@ho")
    expect(kept.made.open.peek()).toBe(false)
    kept.field.blur()

    const own = menu({
      insertText: ({ value, trigger, query }) => (trigger === "/" ? "" : `<${value}:${query}>`),
    })
    own.field.focus()
    await type("hi @in")
    await press("Enter")
    expect(own.field.value).toBe("hi <ines:in>")
    await type(" /cl")
    await press("Enter")
    expect(own.field.value).toBe("hi <ines:in> ")
  })

  it("is followed after a caller who holds the text has heard what was typed", async () => {
    const { field, made } = menu()
    // A framework that holds the text: it hears what is typed on the way up, from the page, and
    // draws at once whenever the menu changes, writing the text it holds back into the field.
    let held = ""
    const heard = (event: Event) => {
      if (event.target === field) held = field.value
    }
    document.addEventListener("input", heard)
    const draw = () => {
      if (field.value !== held) field.value = held
    }
    const stops = [made.open.subscribe(draw), made.query.subscribe(draw)]
    onTestFinished(() => {
      document.removeEventListener("input", heard)
      for (const stop of stops) stop()
    })
    field.focus()
    await type("Hi @ko")
    expect(field.value).toBe("Hi @ko")
    expect(made.open.peek()).toBe(true)
    expect(made.query.peek()).toBe("ko")
  })

  it("follows the query it is told of, for a caller who draws the items", async () => {
    const queries: string[] = []
    const { field } = menu({
      filter: null,
      onQueryChange: (query, by) => void queries.push(`${by.trigger}${query}`),
    })
    field.focus()
    await type("@ab")
    await press("Backspace")
    expect(queries).toEqual(["@a", "@ab", "@a"])
  })

  it("reads what an input method commits once, and takes its full-width trigger", async () => {
    const { field, made } = menu()
    field.focus()
    // As a Japanese input method writes "＠たな", then commits it.
    field.dispatchEvent(new CompositionEvent("compositionstart", { data: "" }))
    field.value = "＠たな"
    field.setSelectionRange(3, 3)
    field.dispatchEvent(new InputEvent("input", { isComposing: true, data: "＠たな" }))
    await settled()
    expect(made.open.peek()).toBe(false)
    field.dispatchEvent(new CompositionEvent("compositionend", { data: "＠たな" }))
    await settled()
    expect(made.open.peek()).toBe(true)
    expect(made.trigger.peek()).toBe("@")
    expect(made.query.peek()).toBe("たな")
  })

  it("opens for a trigger pasted with a word after it, not for one with a sentence", async () => {
    const { field, made } = menu()
    field.focus()
    document.execCommand("insertText", false, "ping @ine")
    await settled()
    expect(made.open.peek()).toBe(true)
    expect(made.query.peek()).toBe("ine")
    await press("Escape")
    document.execCommand("insertText", false, " cc @kofi about it")
    await settled()
    expect(made.open.peek()).toBe(false)
  })

  it("writes an item's text, not what is hidden in it", async () => {
    const { field, option } = menu()
    field.focus()
    await type("@")
    const mark = document.createElement("span")
    mark.setAttribute("aria-hidden", "true")
    mark.textContent = " (away)"
    const tomorrow = option("hollis")
    tomorrow.append(mark)
    await settled()
    await press("Enter")
    expect(field.value).toBe("@Hollis Grant ")
  })

  it("names a group by its label, and lets a label stand with no group around it", async () => {
    const { field, made, popup } = menu()
    field.focus()
    await type("/")
    const group = popup()!.querySelector('[role="group"]')!
    expect(group.getAttribute("aria-labelledby")).toBe("m-commands-label")
    expect(document.getElementById("m-commands-label")!.textContent).toBe("Commands")
    const lone = document.createElement("div")
    lone.textContent = "Recent"
    popup()!.prepend(lone)
    const unbind = bind(lone, made.groupLabel)
    expect(lone.hasAttribute("id")).toBe(false)
    unbind()
    lone.remove()
  })

  it("is a combobox on an input, which says whether its list is open", async () => {
    const { field, made } = menu({}, "input")
    expect(field.getAttribute("role")).toBe("combobox")
    expect(field.getAttribute("aria-expanded")).toBe("false")
    expect(field.getAttribute("aria-haspopup")).toBe("listbox")
    field.focus()
    await type("to @ko")
    expect(made.open.peek()).toBe(true)
    expect(field.getAttribute("aria-expanded")).toBe("true")
    await press("Enter")
    expect(field.value).toBe("to @Kofi Mensah ")
    expect(field.getAttribute("aria-expanded")).toBe("false")
  })

  it("does not move the page as it opens and its highlight moves", async () => {
    const { field } = menu()
    const tall = document.createElement("div")
    tall.style.height = "3000px"
    document.body.append(tall)
    onTestFinished(() => tall.remove())
    field.focus()
    window.scrollTo(0, 0)
    const before = window.scrollY
    await type("@")
    await press("ArrowDown")
    await press("ArrowDown")
    await settled()
    expect(window.scrollY).toBe(before)
  })
})
