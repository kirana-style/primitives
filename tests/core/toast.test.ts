import { describe, expect, it, onTestFinished } from "vite-plus/test"
import { userEvent } from "vite-plus/test/browser"

import { bind } from "../../packages/core/src/bind.ts"
import { effect, signal } from "../../packages/core/src/reactivity.ts"
import {
  TOAST_FLICK,
  TOAST_SWIPE,
  createToast,
  createToaster,
} from "../../packages/core/src/toast.ts"
import type { ToastProps, Toaster } from "../../packages/core/src/toast.ts"
import { find, focused, mount, style } from "./page.ts"

/** Draws a toaster's toasts with no framework: an element per toast, the newest first. */
function toasts(
  options: { timeout?: number; duration?: number; limit?: number } = {},
  given: Partial<ToastProps> = {}
) {
  style(`
    .toast { display: flex; transition: opacity 60ms; }
    .toast .title { height: 40px; }
    .toast[data-starting-style], .toast[data-ending-style] { opacity: 0; }`)
  const root = mount(`<button id="outside">Outside</button><div id="region"></div>`)
  const toaster: Toaster = createToaster({ duration: 60_000, ...options })
  return { root, toaster, ...draw(root, toaster, "region", given) }
}

/** One more viewport of a toaster, drawn into a new region of `root`. */
function draw(root: HTMLElement, toaster: Toaster, id: string, given: Partial<ToastProps> = {}) {
  let region = root.querySelector<HTMLElement>(`#${id}`)
  if (!region) {
    region = document.createElement("div")
    region.id = id
    root.append(region)
  }
  const made = createToast(signal<ToastProps>({ id, toaster, ...given }))
  onTestFinished(bind(region, made.viewport))
  onTestFinished(made.mount())
  const drawn = new Map<string, { element: HTMLElement; stop: () => void }>()
  const into = region
  onTestFinished(
    effect(() => {
      const all = made.toasts.get()
      for (const [key, each] of drawn) {
        if (all.some((toast) => toast.id === key)) continue
        each.stop()
        each.element.remove()
        drawn.delete(key)
      }
      all.forEach((toast, at) => {
        let each = drawn.get(toast.id)
        if (!each) {
          const element = document.createElement("div")
          element.className = "toast"
          element.innerHTML = `<div class="title"></div><div class="description"></div><button class="close">Close</button><button class="action">Undo</button>`
          into.insertBefore(element, into.children[at] ?? null)
          const parts = made.toast(toast.id)
          const stops = [
            bind(element, parts.root),
            bind(element.querySelector<HTMLElement>(".title")!, parts.title),
            bind(element.querySelector<HTMLElement>(".description")!, parts.description),
            bind(element.querySelector<HTMLElement>(".close")!, parts.close),
            bind(element.querySelector<HTMLElement>(".action")!, parts.action),
          ]
          drawn.set(toast.id, (each = { element, stop: () => stops.forEach((stop) => stop()) }))
        }
        each.element.querySelector(".title")!.textContent = toast.title ?? ""
      })
    })
  )
  const ids = () => [...into.children].map((each) => each.id)
  const of = (toast: string) => into.querySelector<HTMLElement>(`#${id}-${toast}`)!
  return { region: into, made, ids, of }
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))
/** Until its entrance has ended: one closed while it is still unseen leaves at once. */
const entered = (toast: HTMLElement) => expect.poll(() => getComputedStyle(toast).opacity).toBe("1")
const pointer = (target: Element, type: string, x: number, y = 0) =>
  target.dispatchEvent(
    new PointerEvent(type, { clientX: x, clientY: y, button: 0, pointerId: 1, bubbles: true })
  )

describe("a toast a design sizes", () => {
  it("is measured as tall as it is, and the region says how tall the newest is", async () => {
    const { toaster, region, of } = toasts()
    style(`
      .toast { height: var(--toast-frontmost-height); }
      .toast .title { height: 30px; }`)
    toaster.add({ id: "a", title: "One" })
    await wait(20)
    const tall = of("a").style.getPropertyValue("--toast-height")
    expect(tall).toBe("30px")
    expect(region.style.getPropertyValue("--toast-frontmost-height")).toBe(tall)
    // An older toast is held to the newest's height by the design: its own is still known.
    of("a").querySelector<HTMLElement>(".title")!.style.height = "60px"
    toaster.add({ id: "b", title: "Two" })
    await wait(20)
    const front = region.style.getPropertyValue("--toast-frontmost-height")
    expect(of("b").style.getPropertyValue("--toast-height")).toBe(front)
    expect(front).toBe("30px")
    expect(of("a").offsetHeight).toBe(30)
    expect(of("a").style.getPropertyValue("--toast-height")).toBe("60px")
    toaster.dismiss()
    await wait(200)
    expect(region.style.getPropertyValue("--toast-frontmost-height")).toBe("")
  })

  it("says what is behind the newest, and is measured again when what it holds changes", async () => {
    const { toaster, made, of } = toasts()
    toaster.add({ id: "a", title: "One" })
    toaster.add({ id: "b", title: "Two" })
    await wait(20)
    const content = document.createElement("div")
    of("a").append(content)
    onTestFinished(bind(content, made.toast("a").content))
    expect(content.hasAttribute("data-behind")).toBe(true)
    const before = of("a").style.getPropertyValue("--toast-height")
    content.textContent = "A line more"
    content.style.height = "50px"
    await expect.poll(() => of("a").style.getPropertyValue("--toast-height")).not.toBe(before)
    toaster.dismiss("b")
    await expect.poll(() => content.hasAttribute("data-behind")).toBe(false)
  })
})

describe("a toaster", () => {
  it("shows one toast for a promise: loading, then what came of it", async () => {
    const toaster = createToaster({ duration: 1000 })
    let done!: (value: number) => void
    const work = new Promise<number>((resolve) => void (done = resolve))
    const given = toaster.promise(work, {
      loading: "Saving",
      success: (rows) => ({ title: `Saved ${rows}`, description: "All of it" }),
      error: "Failed",
    })
    expect(given).toBe(work)
    expect(toaster.toasts.peek()).toMatchObject([
      { title: "Saving", type: "loading", duration: Infinity },
    ])
    done(3)
    await work
    await Promise.resolve()
    expect(toaster.toasts.peek()).toMatchObject([
      { title: "Saved 3", description: "All of it", type: "success", duration: 1000 },
    ])

    const failing = Promise.reject(new Error("no"))
    void toaster.promise(failing, {
      loading: "Sending",
      success: "Sent",
      error: (error) => `Not sent: ${(error as Error).message}`,
    })
    await failing.catch(() => {})
    await Promise.resolve()
    expect(toaster.toasts.peek()[0]).toMatchObject({ title: "Not sent: no", type: "error" })

    // Closed while it waited: nothing comes back for it.
    let late!: () => void
    const slow = new Promise<void>((resolve) => void (late = resolve))
    void toaster.promise(slow, { loading: "Slow", success: "Done", error: "Failed" })
    toaster.dismiss(toaster.toasts.peek()[0]!.id)
    late()
    await slow
    await Promise.resolve()
    expect(toaster.toasts.peek()[0]).toMatchObject({ title: "Slow", closing: true })
  })

  it("reads Base UI's `timeout` as the older `duration`, `timeout` winning and its 0 no end", () => {
    const toaster = createToaster({ timeout: 2000, duration: 9000 })
    const plain = toaster.add({ title: "Plain" })
    const old = toaster.add({ title: "Old", duration: 300 })
    const both = toaster.add({ title: "Both", timeout: 400, duration: 300 })
    const never = toaster.add({ title: "Never", timeout: 0 })
    const times = () =>
      Object.fromEntries(toaster.toasts.peek().map((each) => [each.id, each.timeout]))
    expect(times()).toEqual({ [plain]: 2000, [old]: 300, [both]: 400, [never]: Infinity })
    // The older name says the same, on the record too.
    expect(toaster.toasts.peek().map((each) => each.duration)).toEqual(
      toaster.toasts.peek().map((each) => each.timeout)
    )
    toaster.update(old, { timeout: 0 })
    toaster.update(both, { duration: 100 })
    expect(times()).toMatchObject({ [old]: Infinity, [both]: 100 })
    const older = createToaster({ duration: 700 })
    older.add({ title: "Older" })
    expect(older.toasts.peek()[0]!.timeout).toBe(700)
    const endless = createToaster({ timeout: 0 })
    endless.add({ title: "Endless" })
    expect(endless.toasts.peek()[0]!.timeout).toBe(Infinity)
  })

  it("holds its toasts apart from what draws them, the newest first", () => {
    const toaster = createToaster()
    const first = toaster.add({ title: "One" })
    const second = toaster.add({ title: "Two", type: "error", duration: 100 })
    expect(toaster.toasts.peek().map((each) => [each.id, each.title, each.duration])).toEqual([
      [second, "Two", 100],
      [first, "One", 5000],
    ])
    toaster.update(first, { title: "One, changed" })
    expect(toaster.toasts.peek()[1]!.title).toBe("One, changed")
    // The same id again is the same toast.
    toaster.add({ id: first, title: "One, again" })
    expect(toaster.toasts.peek().map((each) => each.title)).toEqual(["One, again", "Two"])
  })

  it("hands on what a toast says as it was given, whatever it is", () => {
    // What a framework draws: here, elements. The toaster never reads them.
    const toaster = createToaster<HTMLElement | string>()
    const title = document.createElement("b")
    const description = document.createElement("a")
    const label = document.createElement("i")
    const before = title.outerHTML
    const id = toaster.add({ title, description, action: { label, onAction() {} } })
    const [toast] = toaster.toasts.peek()
    expect(toast!.title).toBe(title)
    expect(toast!.description).toBe(description)
    expect(toast!.action!.label).toBe(label)
    expect(title.outerHTML).toBe(before)
    // What draws it is given the same.
    const made = createToast(signal<ToastProps<HTMLElement | string>>({ id: "region", toaster }))
    expect(made.toast(id).record.peek()!.title).toBe(title)
    const next = document.createElement("em")
    toaster.update(id, { title: next })
    expect(made.toast(id).record.peek()).toMatchObject({ title: next, description })
    expect(made.toast(id).record.peek()!.action!.label).toBe(label)
    // A string is still a title, in a promise's states too.
    void toaster.promise(new Promise(() => {}), {
      loading: "Saving",
      success: { title: next },
      error: "Failed",
    })
    expect(toaster.toasts.peek()[0]!.title).toBe("Saving")
  })

  it("changes a toast's action with the rest of it", () => {
    const toaster = createToaster()
    const heard: string[] = []
    const id = toaster.add({ title: "Deleted" })
    expect(toaster.toasts.peek()[0]!.action).toBeUndefined()
    const undo = { label: "Undo", onAction: () => void heard.push("undo") }
    toaster.update(id, { action: undo })
    expect(toaster.toasts.peek()[0]).toMatchObject({ title: "Deleted", action: undo })
    // What an update does not name stays.
    toaster.update(id, { title: "Gone" })
    expect(toaster.toasts.peek()[0]).toMatchObject({ title: "Gone", action: undo })
    toaster.update(id, { action: undefined })
    expect(toaster.toasts.peek()[0]!.action).toBeUndefined()
  })

  it("gives each state of a promise its own action, and none that it did not ask for", async () => {
    const toaster = createToaster()
    const heard: string[] = []
    let done!: (value: string) => void
    const work = new Promise<string>((resolve) => void (done = resolve))
    void toaster.promise(work, {
      loading: {
        title: "Uploading",
        description: "Three files",
        action: { label: "Cancel", onAction: () => void heard.push("cancel") },
      },
      success: (name) => ({
        title: `Uploaded ${name}`,
        priority: "assertive",
        action: { label: "Open", onAction: () => void heard.push("open") },
      }),
      error: "Failed",
    })
    expect(toaster.toasts.peek()[0]).toMatchObject({
      type: "loading",
      description: "Three files",
      priority: "polite",
    })
    expect(toaster.toasts.peek()[0]!.action!.label).toBe("Cancel")
    done("a.txt")
    await work
    await Promise.resolve()
    const settled = toaster.toasts.peek()[0]!
    expect(settled).toMatchObject({
      title: "Uploaded a.txt",
      type: "success",
      priority: "assertive",
    })
    expect(settled.action!.label).toBe("Open")
    // What the state before said is not this one's.
    expect(settled.description).toBeUndefined()

    const failing = Promise.reject(new Error("no"))
    void toaster.promise(failing, {
      loading: { title: "Sending", action: { label: "Cancel", onAction() {} } },
      success: "Sent",
      error: "Not sent",
    })
    await failing.catch(() => {})
    await Promise.resolve()
    expect(toaster.toasts.peek()[0]).toMatchObject({ title: "Not sent", type: "error" })
    expect(toaster.toasts.peek()[0]!.action).toBeUndefined()
    expect(heard).toEqual([])
  })

  it("closes one, or every one, and says why", () => {
    const toaster = createToaster()
    const why: string[] = []
    const first = toaster.add({ title: "One", onClose: (details) => void why.push(details.reason) })
    toaster.add({ title: "Two", onClose: (details) => void why.push(details.reason) })
    toaster.dismiss(first)
    expect(toaster.toasts.peek().map((each) => each.closing)).toEqual([false, true])
    toaster.dismiss()
    expect(toaster.toasts.peek().every((each) => each.closing)).toBe(true)
    // Each hears it once.
    expect(why).toEqual(["dismiss", "dismiss"])
  })
})

describe("toasts in the page", () => {
  it("are a region that is read when it changes, each named by what it says", async () => {
    const { region, toaster, ids, of } = toasts()
    expect(region.getAttribute("role")).toBe("region")
    expect(region.getAttribute("aria-live")).toBe("polite")
    expect(region.getAttribute("aria-label")).toBe("Notifications")
    const id = toaster.add({ title: "Saved", type: "success" })
    const toast = of(id)
    expect(toast.getAttribute("data-type")).toBe("success")
    expect(toast.getAttribute("aria-labelledby")).toBe(`region-${id}-title`)
    expect(toast.getAttribute("aria-describedby")).toBe(`region-${id}-description`)
    expect(toast.querySelector(".close")!.getAttribute("type")).toBe("button")
    await userEvent.click(toast.querySelector(".close")!)
    await expect.poll(ids).toEqual([])
  })

  it("say their kind on every part, as Base UI's, and follow it as it changes", () => {
    const { toaster, of } = toasts()
    const id = toaster.add({ title: "Saving", type: "loading" })
    const kinds = () =>
      [".title", ".description", ".close", ".action"].map((each) =>
        of(id).querySelector(each)!.getAttribute("data-type")
      )
    expect(kinds()).toEqual(["loading", "loading", "loading", "loading"])
    toaster.update(id, { type: "success" })
    expect(kinds()).toEqual(["success", "success", "success", "success"])
    // A toast added with no kind says none.
    const plain = toaster.add({ title: "Plain" })
    expect(of(plain).querySelector(".title")!.hasAttribute("data-type")).toBe(false)
  })

  it("are read when the reader is idle, or at once when they say so", async () => {
    const { region, toaster, of } = toasts()
    const calm = toaster.add({ title: "Saved" })
    expect(toaster.toasts.peek()[0]!.priority).toBe("polite")
    expect(of(calm).getAttribute("role")).toBe("dialog")
    expect(of(calm).hasAttribute("aria-live")).toBe(false)
    expect(of(calm).hasAttribute("aria-atomic")).toBe(false)
    const urgent = toaster.add({ title: "Connection lost", priority: "assertive" })
    expect(toaster.toasts.peek()[0]!.priority).toBe("assertive")
    // An alert, read whole, that interrupts: its own word, over the region's.
    expect(of(urgent).getAttribute("role")).toBe("alertdialog")
    expect(of(urgent).getAttribute("aria-live")).toBe("assertive")
    expect(of(urgent).getAttribute("aria-atomic")).toBe("true")
    expect(of(urgent).getAttribute("aria-modal")).toBe("false")
    expect(region.getAttribute("aria-live")).toBe("polite")
    expect(region.hasAttribute("aria-atomic")).toBe(false)
    // One that is changed says what it now is; what an update does not name stays.
    toaster.update(urgent, { title: "Still lost" })
    expect(of(urgent).getAttribute("role")).toBe("alertdialog")
    toaster.update(urgent, { priority: "polite" })
    await expect.poll(() => of(urgent).getAttribute("role")).toBe("dialog")
    expect(of(urgent).hasAttribute("aria-live")).toBe(false)
    expect(of(urgent).hasAttribute("aria-atomic")).toBe(false)
  })

  it("say where each lies: its place, its height, and what is in front of it", async () => {
    const { toaster, of } = toasts()
    const first = toaster.add({ title: "One" })
    const second = toaster.add({ title: "Two" })
    await wait(20)
    expect(of(second).style.getPropertyValue("--toast-index")).toBe("0")
    expect(of(first).style.getPropertyValue("--toast-index")).toBe("1")
    expect(of(first).style.getPropertyValue("--toast-height")).toBe("40px")
    expect(of(second).style.getPropertyValue("--toast-offset-y")).toBe("0px")
    expect(of(first).style.getPropertyValue("--toast-offset-y")).toBe("40px")
  })

  it("come in from a first style, and stay through their exit", async () => {
    const { toaster, ids, of } = toasts()
    const id = toaster.add({ title: "One" })
    const toast = of(id)
    expect(toast.hasAttribute("data-starting-style")).toBe(false)
    expect(Number(getComputedStyle(toast).opacity)).toBeLessThan(1)
    // Its motion runs on the page's frames, which a busy browser draws late.
    await expect.poll(() => getComputedStyle(toast).opacity).toBe("1")
    // Closed here and read at once: a press takes long enough for a short exit to end.
    toaster.dismiss(id)
    expect(toast.hasAttribute("data-ending-style")).toBe(true)
    expect(ids()).toEqual([`region-${id}`])
    await expect.poll(ids).toEqual([])
  })

  it("leave when their time is up, and wait while the pointer or focus is on them", async () => {
    const { root, toaster, made, ids, of } = toasts({ duration: 150 })
    const id = toaster.add({ title: "One" })
    await wait(60)
    pointer(of(id), "pointermove", 5, 5)
    expect(made.expanded.peek()).toBe(true)
    expect(of(id).hasAttribute("data-expanded")).toBe(true)
    await wait(250)
    expect(ids()).toEqual([`region-${id}`])
    pointer(find(root, "outside"), "pointermove", 5, 5)
    expect(made.expanded.peek()).toBe(false)
    // What was left of its time, not the whole of it again.
    await wait(40)
    expect(of(id)?.hasAttribute("data-ending-style") ?? false).toBe(false)
    await expect.poll(ids, { timeout: 1000 }).toEqual([])

    const held = toaster.add({ title: "Two" })
    of(held).focus()
    await wait(250)
    expect(ids()).toEqual([`region-${held}`])
    find(root, "outside").focus()
    await expect.poll(ids, { timeout: 1000 }).toEqual([])
  })

  it("stay until closed when they say so", async () => {
    const { toaster, ids } = toasts({ duration: 50 })
    toaster.add({ title: "One", duration: Infinity })
    await wait(200)
    expect(ids().length).toBe(1)
  })

  it("leave after the toaster's `timeout`, and stay with a `timeout` of 0", async () => {
    const { toaster, ids } = toasts({ timeout: 50 })
    const stays = toaster.add({ title: "Stays", timeout: 0 })
    toaster.add({ title: "Goes" })
    await expect.poll(ids, { timeout: 1000 }).toEqual([`region-${stays}`])
  })

  it("show only so many at once", async () => {
    const { toaster, of } = toasts({ limit: 2 })
    const first = toaster.add({ title: "One" })
    toaster.add({ title: "Two" })
    const third = toaster.add({ title: "Three" })
    expect(of(first).hasAttribute("data-limited")).toBe(true)
    expect(of(third).hasAttribute("data-limited")).toBe(false)
    toaster.dismiss(third)
    await expect.poll(() => of(first).hasAttribute("data-limited")).toBe(false)
  })

  it("are reached with F6, and closed with Escape, focus staying with them", async () => {
    const { region, toaster, ids } = toasts()
    toaster.add({ title: "One" })
    await userEvent.keyboard("{F6}")
    expect(focused()).toBe("region")
    await userEvent.keyboard("{Tab}")
    expect(document.activeElement?.className).toBe("toast")
    await userEvent.keyboard("{Escape}")
    expect(focused()).toBe("region")
    await expect.poll(ids).toEqual([])
    expect(region.getAttribute("tabindex")).toBe("-1")
  })

  it("are dragged out the way they are told, and spring back from less", async () => {
    const { toaster, ids, of } = toasts({}, { swipeDirection: "right" })
    const why: string[] = []
    const id = toaster.add({ title: "One", onClose: (details) => void why.push(details.reason) })
    const toast = of(id)
    pointer(toast, "pointerdown", 100)
    pointer(toast, "pointermove", 100 + TOAST_SWIPE - 10)
    expect(toast.hasAttribute("data-swiping")).toBe(true)
    expect(toast.style.getPropertyValue("--toast-swipe-movement-x")).toBe(`${TOAST_SWIPE - 10}px`)
    // Held still before it is let go: no flick.
    await wait(150)
    pointer(toast, "pointerup", 100 + TOAST_SWIPE - 10)
    expect(toast.hasAttribute("data-swiping")).toBe(false)
    expect(toast.style.getPropertyValue("--toast-swipe-movement-x")).toBe("0px")
    // The other way is no drag at all.
    pointer(toast, "pointerdown", 100)
    pointer(toast, "pointermove", 20)
    expect(toast.style.getPropertyValue("--toast-swipe-movement-x")).toBe("0px")
    pointer(toast, "pointerup", 20)
    expect(why).toEqual([])
    pointer(toast, "pointerdown", 100)
    pointer(toast, "pointermove", 100 + TOAST_SWIPE + 5)
    pointer(toast, "pointerup", 100 + TOAST_SWIPE + 5)
    expect(why).toEqual(["swipe"])
    expect(toast.getAttribute("data-swipe-direction")).toBe("right")
    await expect.poll(ids).toEqual([])
  })

  it("leave a press on their own buttons to the buttons", async () => {
    const { toaster, ids, of } = toasts()
    const why: string[] = []
    const id = toaster.add({ title: "One", onClose: (details) => void why.push(details.reason) })
    const action = of(id).querySelector<HTMLElement>(".action")!
    pointer(action, "pointerdown", 100)
    pointer(action, "pointermove", 200)
    expect(of(id).hasAttribute("data-swiping")).toBe(false)
    await userEvent.click(action)
    expect(why).toEqual(["action-press"])
    await expect.poll(ids).toEqual([])
  })

  it("tell their action it was pressed, then close", async () => {
    const { toaster, ids, of } = toasts()
    const heard: string[] = []
    const id = toaster.add({
      title: "Deleted",
      action: {
        label: "Undo",
        onAction: (details) =>
          void heard.push(`action ${details.reason} ${details.event?.type} ${details.source}`),
      },
      onClose: (details) => void heard.push(`close ${details.reason}`),
    })
    await userEvent.click(of(id).querySelector(".action")!)
    // The action first, while the toast is still whole; then it leaves, for that reason.
    expect(heard).toEqual(["action action-press click mouse", "close action-press"])
    expect(toaster.toasts.peek()[0]!.closing).toBe(true)
    await expect.poll(ids).toEqual([])
  })

  it("stay when their action refuses, until it does not", async () => {
    const { toaster, ids, of } = toasts()
    const heard: string[] = []
    const id = toaster.add({
      title: "Delete everything?",
      action: {
        label: "Delete",
        onAction(details) {
          heard.push("action")
          details.cancel()
        },
      },
      onClose: (details) => void heard.push(`close ${details.reason}`),
    })
    const action = of(id).querySelector<HTMLElement>(".action")!
    await userEvent.click(action)
    await wait(120)
    expect(heard).toEqual(["action"])
    expect(toaster.toasts.peek()[0]!.closing).toBe(false)
    expect(ids()).toEqual([`region-${id}`])
    // The action it has now is the one a press tells: here, one that lets it go.
    toaster.update(id, {
      action: { label: "Delete", onAction: () => void heard.push("sure") },
    })
    await userEvent.click(action)
    expect(heard).toEqual(["action", "sure", "close action-press"])
    await expect.poll(ids).toEqual([])
  })
})

describe("a toast dragged away", () => {
  const drag = (toast: Element, moves: [number, number][]) => {
    pointer(toast, "pointerdown", 100, 100)
    for (const [x, y] of moves) pointer(toast, "pointermove", x, y)
  }
  const movement = (toast: HTMLElement) => [
    toast.style.getPropertyValue("--toast-swipe-movement-x"),
    toast.style.getPropertyValue("--toast-swipe-movement-y"),
  ]

  it("says it has gone nowhere while at rest, as Base UI does, so a transform reading it holds", async () => {
    const { toaster, of } = toasts({}, { swipeDirection: "right" })
    const id = toaster.add({ title: "One" })
    await entered(of(id))
    expect(movement(of(id))).toEqual(["0px", "0px"])
    // As Base UI's own example and shadcn/ui's move a toast: invalid, it would compute to none.
    of(id).style.transform =
      "translateX(var(--toast-swipe-movement-x)) translateY(var(--toast-swipe-movement-y))"
    expect(getComputedStyle(of(id)).transform).toBe("matrix(1, 0, 0, 1, 0, 0)")
    // A drag the browser takes away puts it back where it lay.
    drag(of(id), [[130, 100]])
    expect(movement(of(id))).toEqual(["30px", "0px"])
    pointer(of(id), "pointercancel", 130, 100)
    expect(movement(of(id))).toEqual(["0px", "0px"])
    expect(of(id).hasAttribute("data-swiping")).toBe(false)
  })

  it("goes either of two ways, down or right, by the first axis it moves along", async () => {
    const { toaster, ids, of } = toasts({}, { swipeDirection: ["down", "right"] })
    const down = toaster.add({ title: "Down" })
    await entered(of(down))
    // Down first: the drag is down, and moving across after it is not.
    drag(of(down), [
      [100, 102 + TOAST_SWIPE],
      [190, 102 + TOAST_SWIPE],
    ])
    expect(movement(of(down))).toEqual(["0px", `${2 + TOAST_SWIPE}px`])
    pointer(of(down), "pointerup", 190, 102 + TOAST_SWIPE)
    expect(of(down).getAttribute("data-swipe-direction")).toBe("down")
    await expect.poll(ids).toEqual([])

    const right = toaster.add({ title: "Right" })
    await entered(of(right))
    drag(of(right), [
      [110, 101],
      [102 + TOAST_SWIPE, 160],
    ])
    expect(movement(of(right))).toEqual([`${2 + TOAST_SWIPE}px`, "0px"])
    pointer(of(right), "pointerup", 102 + TOAST_SWIPE, 160)
    expect(of(right).getAttribute("data-swipe-direction")).toBe("right")
    await expect.poll(ids).toEqual([])

    // Up is no way of its own: the drag is down's axis, and goes nowhere.
    const up = toaster.add({ title: "Up" })
    drag(of(up), [[100, 100 - TOAST_SWIPE - 10]])
    expect(movement(of(up))).toEqual(["0px", "0px"])
    await wait(150)
    pointer(of(up), "pointerup", 100, 100 - TOAST_SWIPE - 10)
    expect(of(up).hasAttribute("data-ending-style")).toBe(false)
  })

  it("goes either way along one axis, toward where it moves", async () => {
    const { toaster, ids, of } = toasts({}, { swipeDirection: ["left", "right"] })
    const why: string[] = []
    const id = toaster.add({ title: "One", onClose: (details) => void why.push(details.reason) })
    await entered(of(id))
    drag(of(id), [[98 - TOAST_SWIPE, 100]])
    expect(movement(of(id))).toEqual([`${-2 - TOAST_SWIPE}px`, "0px"])
    pointer(of(id), "pointerup", 98 - TOAST_SWIPE, 100)
    expect(why).toEqual(["swipe"])
    expect(of(id).getAttribute("data-swipe-direction")).toBe("left")
    await expect.poll(ids).toEqual([])
  })

  it("closes on a short fast flick, and springs back from a slow one or a wobble", async () => {
    const { toaster, ids, of } = toasts({}, { swipeDirection: "right" })
    const why: string[] = []
    const id = toaster.add({ title: "One", onClose: (details) => void why.push(details.reason) })
    await entered(of(id))
    // A wobble: too short to be a flick, however fast.
    drag(of(id), [[100 + TOAST_FLICK - 4, 100]])
    pointer(of(id), "pointerup", 100 + TOAST_FLICK - 4, 100)
    expect(why).toEqual([])
    // Slow: moved, then held before it is let go.
    drag(of(id), [[100 + TOAST_FLICK + 10, 100]])
    await wait(150)
    pointer(of(id), "pointerup", 100 + TOAST_FLICK + 10, 100)
    expect(why).toEqual([])
    expect(movement(of(id))).toEqual(["0px", "0px"])
    // A flick: well short of the distance, let go while it moves.
    drag(of(id), [[100 + TOAST_FLICK + 10, 100]])
    pointer(of(id), "pointerup", 100 + TOAST_FLICK + 10, 100)
    expect(why).toEqual(["swipe"])
    expect(of(id).getAttribute("data-swipe-direction")).toBe("right")
    await expect.poll(ids).toEqual([])
  })
})

describe("several viewports of one toaster", () => {
  function page(options: { limit?: number; duration?: number } = {}) {
    const all = toasts(options)
    const top = draw(all.root, all.toaster, "top", { placement: "top" })
    const bottom = draw(all.root, all.toaster, "bottom", { placement: "bottom" })
    return { ...all, top, bottom }
  }

  it("each draws the toasts of its placement, and the one with none the rest", () => {
    const { toaster, ids, top, bottom } = page()
    const plain = toaster.add({ title: "Plain" })
    const up = toaster.add({ title: "Up", placement: "top" })
    const nowhere = toaster.add({ title: "Nowhere", placement: "left" })
    const down = toaster.add({ title: "Down", placement: "bottom" })
    expect(ids()).toEqual([`region-${nowhere}`, `region-${plain}`])
    expect(top.ids()).toEqual([`top-${up}`])
    expect(bottom.ids()).toEqual([`bottom-${down}`])
  })

  it("send the rest to the fallback, and a viewport alone draws every toast", () => {
    const root = mount(`<div></div>`)
    const toaster = createToaster({ duration: 60_000 })
    const alone = draw(root, toaster, "alone", { placement: "top-left" })
    const one = toaster.add({ title: "One", placement: "bottom" })
    const two = toaster.add({ title: "Two" })
    expect(alone.ids()).toEqual([`alone-${two}`, `alone-${one}`])
    // Another, the fallback: what no viewport claims is its own.
    const centre = draw(root, toaster, "centre", { placement: "top-center", fallback: true })
    expect(alone.ids()).toEqual([])
    expect(centre.ids()).toEqual([`centre-${two}`, `centre-${one}`])
    const three = toaster.add({ title: "Three", placement: "top-left" })
    expect(alone.ids()).toEqual([`alone-${three}`])
  })

  it("are reached by one toaster's dismiss, update and promise, wherever each is drawn", async () => {
    const { toaster, ids, top, bottom } = page()
    const up = toaster.add({ title: "Up", placement: "top" })
    toaster.update(up, { title: "Up, changed" })
    expect(top.of(up).querySelector(".title")!.textContent).toBe("Up, changed")
    // Moved by an update: drawn where it now says.
    toaster.update(up, { placement: "bottom" })
    expect(top.ids()).toEqual([])
    expect(bottom.ids()).toEqual([`bottom-${up}`])
    await entered(bottom.of(up))
    toaster.dismiss(up)
    expect(bottom.of(up).hasAttribute("data-ending-style")).toBe(true)
    await expect.poll(bottom.ids).toEqual([])

    let done!: (value: number) => void
    const work = new Promise<number>((resolve) => void (done = resolve))
    void toaster.promise(work, {
      loading: { title: "Saving", placement: "top" },
      success: (rows) => `Saved ${rows}`,
      error: "Failed",
    })
    expect(top.ids().length).toBe(1)
    done(2)
    await work
    await Promise.resolve()
    // What came of it is where it waited.
    expect(top.ids().length).toBe(1)
    expect(top.region.querySelector(".title")!.textContent).toBe("Saved 2")
    expect(ids()).toEqual([])
    toaster.dismiss()
    await expect.poll(top.ids).toEqual([])
  })

  it("stack, limit, spread and wait each on their own", async () => {
    const { root, toaster, region, ids, of, top, made } = page({ limit: 1, duration: 150 })
    const first = toaster.add({ title: "One" })
    const second = toaster.add({ title: "Two" })
    const up = toaster.add({ title: "Up", placement: "top" })
    await wait(20)
    expect(top.of(up).style.getPropertyValue("--toast-index")).toBe("0")
    expect(top.of(up).style.getPropertyValue("--toast-offset-y")).toBe("0px")
    expect(top.of(up).hasAttribute("data-limited")).toBe(false)
    expect(of(second).style.getPropertyValue("--toast-index")).toBe("0")
    expect(of(first).style.getPropertyValue("--toast-index")).toBe("1")
    expect(of(first).style.getPropertyValue("--toast-offset-y")).toBe("40px")
    expect(of(first).hasAttribute("data-limited")).toBe(true)
    expect(top.region.style.getPropertyValue("--toast-frontmost-height")).toBe("40px")
    expect(region.style.getPropertyValue("--toast-frontmost-height")).toBe("40px")
    // The pointer on one stack spreads it and holds its time; the other goes on.
    pointer(top.of(up), "pointermove", 5, 5)
    expect(top.made.expanded.peek()).toBe(true)
    expect(top.region.hasAttribute("data-expanded")).toBe(true)
    expect(made.expanded.peek()).toBe(false)
    expect(region.hasAttribute("data-expanded")).toBe(false)
    await expect.poll(ids, { timeout: 1000 }).toEqual([])
    expect(top.ids()).toEqual([`top-${up}`])
    pointer(find(root, "outside"), "pointermove", 5, 5)
    await expect.poll(top.ids, { timeout: 1000 }).toEqual([])
  })

  it("hand F6 to the first that holds a toast", async () => {
    const { toaster } = page()
    toaster.add({ title: "Up", placement: "top" })
    await userEvent.keyboard("{F6}")
    expect(focused()).toBe("top")
  })
})
