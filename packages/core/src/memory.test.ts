import { setFlagsFromString } from "node:v8"
import { runInNewContext } from "node:vm"

import { describe, expect, it } from "vite-plus/test"

import { createListbox } from "./listbox.ts"
import { createMenu } from "./menu.ts"
import { createMenubar } from "./menubar.ts"
import type { Part } from "./part.ts"
import { createRadioGroup } from "./radio-group.ts"
import { effect, signal } from "./reactivity.ts"
import { createSelect } from "./select.ts"
import { createTabs } from "./tabs.ts"

setFlagsFromString("--expose-gc")
const collect = runInNewContext("gc") as () => void

const ROUNDS = 40

/** A part as an adapter draws it: an effect reads the props, and is disposed as it leaves. */
function draw(part: Part): object {
  effect(() => void part.props.get())()
  return part.props
}

/** How many of what `one` made, and was done with, are still held by what they were in. */
async function held(one: (value: string) => object): Promise<number> {
  const made = Array.from({ length: ROUNDS }, (_, round) => new WeakRef(one(`value-${round % 4}`)))
  // What a `WeakRef` was made of in this turn is kept until the next.
  await new Promise((resolve) => setTimeout(resolve))
  collect()
  return made.filter((each) => each.deref()).length
}

describe("a part that has left", () => {
  const none = () => ({})

  it("is not held by the list it was in", async () => {
    const listbox = createListbox<string>(signal({ id: "listbox" }))
    const one = createSelect<string>(signal({ id: "select" }))
    const several = createSelect<string>(signal({ id: "several", multiple: true }))
    const radios = createRadioGroup<string>(signal({ id: "radios" }))
    const tabs = createTabs<string>(signal({ id: "tabs" }))
    expect({
      listbox: await held((value) => draw(listbox.item(value, none))),
      select: await held((value) => draw(one.item(value, none))),
      several: await held((value) => draw(several.item(value, none))),
      radios: await held((value) => draw(radios.item(value, none))),
      tabs: await held((value) => draw(tabs.tab(value))),
    }).toEqual({ listbox: 0, select: 0, several: 0, radios: 0, tabs: 0 })
    // The list is there to the end, or it would let them go by going itself.
    expect([listbox, one, several, radios, tabs]).toHaveLength(5)
  })

  it("is not held by the bar it was in, when it is a menu", async () => {
    const bar = createMenubar(signal({ id: "bar" }))
    let menus = 0
    expect(
      await held(() => {
        const menu = createMenu(signal({ id: `menu-${menus++}` }), { menubar: bar })
        const leave = menu.mount()
        draw(menu.trigger)
        leave()
        return menu.open
      })
    ).toBe(0)
    expect(bar.root.props.peek().role).toBe("menubar")
  })
})
