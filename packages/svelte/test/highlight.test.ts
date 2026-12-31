// A list's highlight is its own until the page gives one: what a root writes back to a
// `$bindable()` prop stays in the prop when nothing is bound to it, and is not a caller's.
import { flushSync, mount, unmount } from "svelte"
import { describe, expect, it, onTestFinished } from "vite-plus/test"

import { held } from "./held.svelte.ts"
import HighlightPage from "./pages/HighlightPage.svelte"
import RepeatedCommandPage from "./pages/RepeatedCommandPage.svelte"

const task = () => new Promise((resolve) => setTimeout(resolve, 0))
const KINDS = ["autocomplete", "combobox", "command"] as const

async function draw(kind: (typeof KINDS)[number], bound: boolean) {
  const host = document.createElement("div")
  document.body.append(host)
  const props = held<{ kind: typeof kind; bound: boolean; lit?: string | null | undefined }>({
    kind,
    bound,
    lit: undefined,
  })
  const page = mount(HighlightPage, { target: host, props })
  onTestFinished(() => {
    void unmount(page)
    host.remove()
  })
  await task()
  const input = host.querySelector("input")!
  input.focus()
  await task()
  return {
    props,
    lit: () => [...host.querySelectorAll("[data-highlighted]")].map((each) => each.textContent),
    /** Presses the arrow in tasks of their own, with no wait for the page to draw between two. */
    async down(times: number) {
      for (let step = 0; step < times; step++) {
        input.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }))
        await task()
      }
    },
  }
}

for (const kind of KINDS) {
  // A command starts on its first item; the others on none, so their first arrow goes to it.
  const first = kind === "command" ? 1 : 0

  describe(`the highlight of a virtualized ${kind}`, () => {
    for (const bound of [false, true]) {
      it(`counts every arrow, however fast, ${bound ? "with a binding that starts empty" : "with nothing bound"}`, async () => {
        const page = await draw(kind, bound)
        await page.down(60)
        const last = `Item ${60 + first}`
        await expect.poll(page.lit).toEqual([last])
        if (bound) expect(page.props.lit).toBe(last)
      })
    }

    it("is the page's from when the page writes its binding", async () => {
      const page = await draw(kind, true)
      await page.down(2)
      page.props.lit = "Item 8"
      flushSync()
      await task()
      expect(page.lit()).toEqual(["Item 8"])
      await page.down(1)
      expect(page.lit()).toEqual(["Item 9"])
      expect(page.props.lit).toBe("Item 9")
    })
  })
}

describe("a command with two items of one value, and nothing bound", () => {
  it("highlights the one the arrows are on, and goes on past it", async () => {
    const host = document.createElement("div")
    document.body.append(host)
    const page = mount(RepeatedCommandPage, { target: host })
    onTestFinished(() => {
      void unmount(page)
      host.remove()
    })
    await task()
    const input = host.querySelector("input")!
    input.focus()
    await task()
    const seen: (string | undefined)[] = []
    for (let step = 0; step < 3; step++) {
      input.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }))
      await task()
      const lit = [...host.querySelectorAll<HTMLElement>("[data-highlighted]")]
      seen.push(lit.map((each) => each.dataset.row).join())
    }
    expect(seen).toEqual(["1", "2", "3"])
  })
})
