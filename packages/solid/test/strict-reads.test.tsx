import { render } from "@solidjs/web"
import { afterEach, beforeEach, expect, it, vi } from "vite-plus/test"

import { App } from "../../../fixtures/solid/src/App.tsx"
import { Open } from "../../../fixtures/solid/src/Open.tsx"
import { drawn } from "./reactive-props.ts"

// The fixture pages, drawn by Solid's development build with every part of `@kirana-ui/solid`
// given its props through a signal (`reactive-props.ts`, swapped in by this project's
// configuration): a part that reads a prop in its body outside a tracking scope, without
// `untrack`, makes Solid warn `STRICT_READ_UNTRACKED`. A part the fixtures draw is held here
// without a line of its own, and so is a part that is drawn only once a trigger is pressed.

let warned: string[]
let root: HTMLElement
let dispose: (() => void) | undefined

beforeEach(() => {
  warned = []
  for (const level of ["warn", "error"] as const) {
    vi.spyOn(console, level).mockImplementation((...args: unknown[]) => {
      const said = args.map(String).join(" ")
      if (said.includes("STRICT_READ_UNTRACKED")) warned.push(where(said))
    })
  }
  root = document.createElement("div")
  document.body.append(root)
  // A press must not leave the page.
  document.addEventListener("submit", stop, true)
})

afterEach(() => {
  dispose?.()
  root.remove()
  document.removeEventListener("submit", stop, true)
  vi.restoreAllMocks()
})

/** Where the warning was read, named by the part it came from: `<Item> in <Carousel.Item>`. */
function where(said: string): string {
  const [first = "", ...rest] = said.split("\n")
  const subject = first.match(/read (?:directly )?in ([^.]+?)(?: will not update)?\./)?.[1] ?? first
  const around = rest.find((line) => line.trim().startsWith("in "))?.trim() ?? ""
  const named = around.match(/<[A-Z]\w*\.\w+>/g)?.at(-1)
  return named ? `${subject} in ${named}` : first
}

function stop(event: Event) {
  event.preventDefault()
}

const settle = () => new Promise((done) => setTimeout(done, 0))

/** Presses every button of the page, one at a time, closing what each opened. */
async function pressEverything() {
  const pressed = new Set<Element>()
  for (let round = 0; round < 3; round++) {
    const buttons = [...document.querySelectorAll("button, [role='button'], [role='tab']")]
    for (const button of buttons) {
      if (pressed.has(button) || !button.isConnected) continue
      pressed.add(button)
      ;(button as HTMLElement).click()
      await settle()
      document.activeElement?.dispatchEvent(
        new KeyboardEvent("keydown", { key: "Escape", bubbles: true })
      )
      await settle()
    }
  }
}

function unique(lines: string[]): string[] {
  return [...new Set(lines)].toSorted()
}

it("the first page reads no prop untracked", async () => {
  dispose = render(() => <App />, root)
  await settle()
  await pressEverything()
  expect(unique(warned)).toEqual([])
  // What the pages draw only once a trigger is pressed was drawn too, and through a signal.
  for (const part of [
    "Carousel.Item",
    "Carousel.Indicator",
    "TimeField.Segment",
    "DateField.Segment",
    "Toast.Root",
    "Calendar.HeadCell",
    "DatePicker.Preset",
    "Pagination.Item",
    "Select.Item",
    "Menu.Item",
  ])
    expect(drawn).toContain(part)
})

it("the second page reads no prop untracked", async () => {
  dispose = render(() => <Open />, root)
  await settle()
  await pressEverything()
  expect(unique(warned)).toEqual([])
})
