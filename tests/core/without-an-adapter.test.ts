// What the core's `llms.txt` says under "On a framework without an adapter": its example is the
// file beside this one (`scripts/llms.ts` prints it there), driven here with plain DOM.
import { describe, expect, it, onTestFinished, vi } from "vite-plus/test"
import { userEvent } from "vite-plus/test/browser"

import { bind, signal } from "../../packages/core/src/index.ts"
import { createDialog } from "../../packages/core/src/dialog.ts"
import type { DialogProps } from "../../packages/core/src/dialog.ts"
import { createMessageScroller } from "../../packages/core/src/message-scroller.ts"
import type {
  MessageScrollerActions,
  MessageScrollerProps,
  MessageScrollerState,
} from "../../packages/core/src/message-scroller.ts"
import { find, mount, style } from "./page.ts"
import { conversation } from "./without-an-adapter.ts"

const settled = () => new Promise((resolve) => setTimeout(resolve, 60))

function page() {
  style(`
    .view { height: 100px; overflow-y: auto; }
    .row { height: 20px; margin: 0; }`)
  const root = mount(
    `<div id="root"><div id="view" class="view"><div id="content"></div></div><button id="button">Go</button></div>`
  )
  return {
    root: find(root, "root"),
    viewport: find(root, "view"),
    content: find(root, "content"),
    button: find(root, "button"),
  }
}

function row(text: string) {
  const element = document.createElement("p")
  element.className = "row"
  element.textContent = text
  return element
}

function chat(given: Partial<MessageScrollerProps> = {}, count = 10) {
  const elements = page()
  const made = conversation(elements, { id: "chat", peek: 20, ...given })
  onTestFinished(() => made.dispose())
  const rows = Array.from({ length: count }, (_each, at) => {
    const element = row(`Message ${at + 1}`)
    return { element, ...made.add(element, { value: `m${at + 1}` }) }
  })
  return { ...elements, made, rows }
}

describe("the core on a framework without an adapter", () => {
  it("puts each part on its element, and begins at the newest message", async () => {
    const { root, viewport, button } = chat()
    await expect.poll(() => Math.round(viewport.scrollTop)).toBe(100)
    expect(root.id).toBe("chat")
    expect(viewport.id).toBe("chat-viewport")
    expect(button.getAttribute("data-direction")).toBe("bottom")
    expect(button.hasAttribute("inert")).toBe(true)
  })

  it("follows a part's options as their signal is set", async () => {
    const { viewport, button, made, rows } = chat()
    await settled()
    made.point("top")
    expect(button.getAttribute("data-direction")).toBe("top")
    await userEvent.click(button)
    await expect.poll(() => Math.round(viewport.scrollTop)).toBe(0)

    // The message whose id comes after it is drawn, and one that becomes a turn.
    expect(made.toItem("late")).toBe(false)
    rows[6]!.update({ value: "late", anchor: true })
    expect(made.toItem("late")).toBe(true)
    expect(Math.round(viewport.scrollTop)).toBe(100)
    // Marked as the turn the reader is in, which only an anchor is.
    await expect.poll(() => rows[6]!.element.hasAttribute("data-current")).toBe(true)
  })

  it("does not follow a getter that reads a variable, until something else wakes the core", async () => {
    const elements = page()
    for (let n = 0; n < 10; n++) elements.content.append(row(`Message ${n + 1}`))
    const scroller = createMessageScroller(signal<MessageScrollerProps>({ id: "chat" }))
    let direction: "top" | "bottom" = "bottom"
    const stops = [
      bind(elements.viewport, scroller.viewport),
      bind(elements.content, scroller.content),
      bind(
        elements.button,
        scroller.buttonPart(() => ({ direction }))
      ),
    ]
    onTestFinished(() => {
      for (const stop of stops.reverse()) stop()
    })
    direction = "top"
    await settled()
    expect(elements.button.getAttribute("data-direction")).toBe("bottom")
    // The reader leaves the end: a signal the button reads has changed, so it is read again.
    elements.viewport.scrollTo({ top: 40 })
    await expect.poll(() => elements.button.getAttribute("data-direction")).toBe("top")
  })

  it("follows a prop that changes, and reads `initial` once", async () => {
    const heard: string[] = []
    const { viewport, made } = chat({
      initial: "top",
      onAtBottomChange: (at) => void heard.push(`first ${at}`),
    })
    await settled()
    expect(viewport.scrollTop).toBe(0)
    made.update({
      initial: "bottom",
      threshold: 50,
      onAtBottomChange: (at) => void heard.push(`second ${at}`),
    })
    await settled()
    expect(viewport.scrollTop).toBe(0)
    // Fifty pixels from the end is at the end now, and the callback is the one it was given last.
    viewport.scrollTo({ top: 50 })
    await expect.poll(() => heard).toEqual(["second true"])
  })

  it("copies a signal into the page's own state: once at first, then at each change", async () => {
    const { viewport, made } = chat()
    await settled()
    const states: MessageScrollerState[] = []
    made.follow((state) => void states.push(state))
    expect(states).toHaveLength(1)
    viewport.scrollTo({ top: 0 })
    await expect.poll(() => states.at(-1)!.itemsInView).toContain("m3")
    expect(states.length).toBeGreaterThan(1)
  })

  it("leaves nothing bound once it is disposed of", async () => {
    const actionsRef: { current: MessageScrollerActions | null } = { current: null }
    const onAtBottomChange = vi.fn()
    const { viewport, content, button, made, rows } = chat({ actionsRef, onAtBottomChange })
    await settled()
    expect(actionsRef.current).not.toBeNull()
    const states = vi.fn()
    made.follow(states)
    rows.pop()!.remove()
    await settled()
    made.dispose()
    onAtBottomChange.mockClear()
    states.mockClear()
    expect(actionsRef.current).toBeNull()

    // What a part wrote stays on its element as it last was, and nothing writes there again.
    button.removeAttribute("inert")
    const written = () =>
      [viewport, content, button, rows[0]!.element].map((each) =>
        [...each.attributes].map(({ name, value }) => `${name}=${value}`)
      )
    const before = written()
    viewport.scrollTo({ top: 0 })
    made.point("top")
    rows[0]!.update({ value: "other", anchor: true })
    made.update({ threshold: 1 })
    content.append(row("After"))
    await settled()
    button.click()
    await settled()
    expect(viewport.scrollTop).toBe(0)
    expect(onAtBottomChange).not.toHaveBeenCalled()
    expect(states).not.toHaveBeenCalled()
    expect(written()).toEqual(before)
  })
})

describe("a part that comes and goes, without an adapter", () => {
  it("is in the page while the controller's `mounted` holds, and a held value is given back", async () => {
    const root = mount(`<button id="open">Open</button>`)
    const props = signal<DialogProps>({
      id: "dialog",
      open: false,
      onOpenChange: (open) => props.set({ ...props.peek(), open }),
    })
    const dialog = createDialog(props)
    let popup: HTMLElement | undefined
    let unbind = () => {}
    const draw = () => {
      if (dialog.mounted.peek() === Boolean(popup)) return
      if (popup) {
        unbind()
        popup.remove()
        popup = undefined
      } else {
        popup = document.createElement("div")
        document.body.append(popup)
        unbind = bind(popup, dialog.popup)
      }
    }
    const stops = [
      bind(find(root, "open"), dialog.trigger),
      dialog.mount(),
      dialog.mounted.subscribe(draw),
    ]
    draw()
    onTestFinished(() => {
      for (const stop of stops.reverse()) stop()
      unbind()
      popup?.remove()
    })
    expect(popup).toBeUndefined()
    await userEvent.click(find(root, "open"))
    expect(popup?.getAttribute("role")).toBe("dialog")
    expect(props.peek().open).toBe(true)
    await userEvent.keyboard("{Escape}")
    await expect.poll(() => popup).toBeUndefined()
    // The caller decides: a change it does not give back is no change.
    props.set({ ...props.peek(), onOpenChange: () => {} })
    await userEvent.click(find(root, "open"))
    expect(dialog.open.peek()).toBe(false)
  })
})
