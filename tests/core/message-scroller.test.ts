import { describe, expect, it, onTestFinished } from "vite-plus/test"
import { page as browser, userEvent } from "vite-plus/test/browser"

import { bind } from "../../packages/core/src/bind.ts"
import { details as told, forElement } from "../../packages/core/src/part.ts"
import { createMessageScroller } from "../../packages/core/src/message-scroller.ts"
import type {
  MessageScrollerActions,
  MessageScrollerProps,
} from "../../packages/core/src/message-scroller.ts"
import { signal } from "../../packages/core/src/reactivity.ts"
import { find, mount, style } from "./page.ts"

function chat(given: Partial<MessageScrollerProps> = {}, lines = 8) {
  style(`
    .view { height: 100px; overflow-y: auto; }
    .line { height: 20px; margin: 0; }`)
  const root = mount(
    `<div id="root"><div id="view" class="view"><div id="content"></div></div><button id="button">Newest</button></div>`
  )
  const content = find(root, "content")
  const add = (count = 1) => {
    for (let n = 0; n < count; n++) {
      const line = document.createElement("p")
      line.className = "line"
      line.textContent = "Message"
      content.append(line)
    }
  }
  add(lines)
  const heard: [boolean, string][] = []
  const made = createMessageScroller(
    signal<MessageScrollerProps>({
      id: "root",
      onAtBottomChange: (at, details) => void heard.push([at, details.reason]),
      ...given,
    })
  )
  const view = find(root, "view")
  onTestFinished(bind(find(root, "root"), made.root))
  onTestFinished(bind(view, made.viewport))
  onTestFinished(bind(content, made.content))
  onTestFinished(bind(find(root, "button"), made.button))
  const top = () => Math.round(view.scrollTop)
  return { root, view, content, add, made, heard, top }
}

describe("a conversation that follows what is written", () => {
  it("is a log in a named region the keyboard reaches", () => {
    const { view, content } = chat()
    expect(view.getAttribute("role")).toBe("region")
    expect(view.getAttribute("aria-label")).toBe("Messages")
    expect(view.getAttribute("tabindex")).toBe("0")
    expect(content.getAttribute("role")).toBe("log")
    expect(content.getAttribute("aria-relevant")).toBe("additions")
  })

  it("is named by its caller, with a label or with another element", () => {
    const root = mount(
      `<div><h2 id="title">Support</h2><div id="one" aria-label="Talk"></div><div id="two" aria-labelledby="title"></div></div>`
    )
    const one = find(root, "one")
    const two = find(root, "two")
    for (const view of [one, two]) {
      const made = createMessageScroller(signal<MessageScrollerProps>({ id: view.id }))
      onTestFinished(bind(view, made.viewport))
    }
    const named = (name: string) =>
      browser.getByRole("region", { name, exact: true }).elements() as Element[]
    expect(named("Talk")).toEqual([one])
    expect(named("Support")).toEqual([two])
    expect(named("Messages")).toEqual([])
  })

  it("is named in the page's words by labels, and the viewport's own aria-label wins", () => {
    const root = mount(`<div><div id="plain"></div><div id="own" aria-label="Talk"></div></div>`)
    const props = signal<MessageScrollerProps>({ id: "chat", labels: { viewport: "Discussion" } })
    const made = createMessageScroller(props)
    const plain = find(root, "plain")
    const own = find(root, "own")
    onTestFinished(bind(plain, made.viewport))
    onTestFinished(bind(own, createMessageScroller(props).viewport))
    const named = () => [plain, own].map((view) => view.getAttribute("aria-label"))
    expect(named()).toEqual(["Discussion", "Talk"])
    props.set({ id: "chat", labels: { viewport: "Nachrichten" } })
    expect(named()).toEqual(["Nachrichten", "Talk"])
    props.set({ id: "chat" })
    expect(named()).toEqual(["Messages", "Talk"])
    // A framework lays each part's props over its caller's the same way.
    props.set({ id: "chat", labels: { viewport: "Discussion" } })
    const placed = forElement(made.viewport.props.peek(), { "aria-label": "Talk" }, "div")
    expect(placed["aria-label"]).toBeUndefined()
  })

  it("keeps the role and the aria-relevant its caller gives the two boxes", () => {
    const root = mount(
      `<div><div id="view" role="group"><div id="content" role="list" aria-relevant="all"></div></div></div>`
    )
    const made = createMessageScroller(signal<MessageScrollerProps>({ id: "own" }))
    const view = find(root, "view")
    const content = find(root, "content")
    onTestFinished(bind(content, made.content))
    onTestFinished(bind(view, made.viewport))
    expect(view.getAttribute("role")).toBe("group")
    expect(view.getAttribute("aria-label")).toBe("Messages")
    expect(content.getAttribute("role")).toBe("list")
    expect(content.getAttribute("aria-relevant")).toBe("all")
  })

  it("begins at its newest message", () => {
    const { root, top } = chat()
    expect(top()).toBe(60)
    expect(find(root, "root").hasAttribute("data-at-bottom")).toBe(true)
    expect(find(root, "button").hasAttribute("inert")).toBe(true)
  })

  it("begins at the first message when it is told to", () => {
    const { root, made, top } = chat({ initial: "top" })
    expect(top()).toBe(0)
    expect(made.atBottom.peek()).toBe(false)
    expect(find(root, "button").hasAttribute("inert")).toBe(false)
  })

  it("follows a message that comes, and one that grows", async () => {
    const { content, add, top } = chat()
    add()
    await expect.poll(top).toBe(80)
    // A message being written gets taller without another being added.
    ;(content.lastElementChild as HTMLElement).style.height = "70px"
    await expect.poll(top).toBe(130)
  })

  it("leaves a reader who scrolled up where they are, and says so", async () => {
    const { root, view, add, made, heard, top } = chat()
    view.scrollTo({ top: 10 })
    await expect.poll(() => made.atBottom.peek()).toBe(false)
    expect(heard).toEqual([[false, "scroll"]])
    expect(find(root, "button").hasAttribute("inert")).toBe(false)
    add(3)
    await new Promise((resolve) => setTimeout(resolve, 60))
    expect(top()).toBe(10)
  })

  it("follows again once the reader is back at the end", async () => {
    const { view, add, made, top } = chat()
    view.scrollTo({ top: 10 })
    await expect.poll(() => made.atBottom.peek()).toBe(false)
    view.scrollTo({ top: 60 })
    await expect.poll(() => made.atBottom.peek()).toBe(true)
    add()
    await expect.poll(top).toBe(80)
  })

  it("counts as the end anything within its threshold", async () => {
    const { view, add, made, top } = chat({ threshold: 30 })
    view.scrollTo({ top: 40 })
    await new Promise((resolve) => setTimeout(resolve, 60))
    expect(made.atBottom.peek()).toBe(true)
    add()
    await expect.poll(top).toBe(80)
  })

  it("goes to the newest by its button, and follows from there", async () => {
    const { root, view, add, made, heard, top } = chat()
    view.scrollTo({ top: 0 })
    await expect.poll(() => made.atBottom.peek()).toBe(false)
    add(2)
    await userEvent.click(find(root, "button"))
    await expect.poll(top).toBe(100)
    await expect.poll(() => made.atBottom.peek()).toBe(true)
    expect(heard.at(-1)![0]).toBe(true)
    add()
    await expect.poll(top).toBe(120)
  })

  it("stays at the end when it is made shorter", async () => {
    const { view, top } = chat()
    view.style.height = "60px"
    await expect.poll(top).toBe(100)
  })
})

/**
 * A conversation of items, each 20px tall in a box 100px tall: `anchors` names the items that
 * begin a turn. The items are bound before the viewport, as React's children attach first.
 */
function turns(
  given: Partial<MessageScrollerProps> = {},
  count = 10,
  anchors: number[] = [],
  late = false
) {
  style(`
    .view { height: 100px; overflow-y: auto; }
    .row { height: 20px; margin: 0; }`)
  const root = mount(
    `<div id="root"><div id="view" class="view"><div id="content"></div></div><button id="up">First</button><button id="down">Newest</button></div>`
  )
  const content = find(root, "content")
  const view = find(root, "view")
  const made = createMessageScroller(signal<MessageScrollerProps>({ id: "root", ...given }))
  let numbered = 0
  const row = (anchor = false, where: "end" | "start" = "end", later = false) => {
    const element = document.createElement("p")
    element.className = "row"
    const value = `m${++numbered}`
    element.textContent = value
    if (where === "end") content.append(element)
    else content.prepend(element)
    const bindIt = () =>
      onTestFinished(
        bind(
          element,
          made.item(() => ({ value, anchor }))
        )
      )
    if (!later) bindIt()
    return Object.assign(element, { bind: bindIt })
  }
  // Bound after the viewport, as Angular's directives start parent first.
  const rows = Array.from({ length: count }, (_each, at) => row(anchors.includes(at), "end", late))
  onTestFinished(bind(content, made.content))
  onTestFinished(bind(view, made.viewport))
  if (late) for (const bound of rows) bound.bind()
  onTestFinished(bind(find(root, "root"), made.root))
  onTestFinished(
    bind(
      find(root, "up"),
      made.buttonPart(() => ({ direction: "top" }))
    )
  )
  onTestFinished(
    bind(
      find(root, "down"),
      made.buttonPart(() => ({ direction: "bottom" }))
    )
  )
  const top = () => Math.round(view.scrollTop)
  const at = (element: HTMLElement) =>
    Math.round(element.getBoundingClientRect().top - view.getBoundingClientRect().top)
  const settle = () => new Promise((resolve) => setTimeout(resolve, 60))
  return { root, view, content, made, row, top, at, settle }
}

describe("a conversation of turns", () => {
  it("brings a turn added as an anchor to the top, with a peek of the one before", async () => {
    const { content, row, top, at, made, settle } = turns({ peek: 20 })
    expect(top()).toBe(100)
    const asked = row(true)
    await expect.poll(top).toBe(180)
    // The item before shows its last 20px above the turn.
    expect(at(asked)).toBe(20)
    // Room is written under the messages for it, and the newest message is in view.
    expect(content.style.minHeight).not.toBe("")
    expect(made.atBottom.peek()).toBe(true)
    // The reply is written under it, and the turn stays where it is.
    const reply = row()
    await settle()
    expect(top()).toBe(180)
    // Grown past the view, the reply is followed from there, and the room is gone.
    reply.style.height = "120px"
    await expect.poll(top).toBe(240)
    expect(content.style.minHeight).toBe("")
    reply.style.height = "140px"
    await expect.poll(top).toBe(260)
  })

  it("keeps the margin above the turn too", async () => {
    const { row, at, settle } = turns({ peek: 20, scrollMargin: 10 })
    const asked = row(true)
    await settle()
    expect(at(asked)).toBe(30)
  })

  it("lets a turn go when the reader scrolls", async () => {
    const { view, row, top, settle } = turns({ peek: 20 })
    row(true)
    await expect.poll(top).toBe(180)
    view.scrollTo({ top: 60 })
    await settle()
    const reply = row()
    reply.style.height = "200px"
    await settle()
    expect(top()).toBe(60)
  })

  it("leaves a row that is not an anchor to be followed as before", async () => {
    const { row, top } = turns({ peek: 20 })
    row()
    await expect.poll(top).toBe(120)
  })

  it("begins at the last anchored turn when told to", async () => {
    const { top, made } = turns({ initial: "last-anchor", peek: 20 }, 10, [1, 3])
    // The fourth item is at 60, less the peek.
    await expect.poll(top).toBe(40)
    expect(made.atBottom.peek()).toBe(false)
  })

  it("begins at the newest when all from the last anchor on fits", async () => {
    const { top } = turns({ initial: "last-anchor", peek: 20 }, 10, [8])
    await expect.poll(top).toBe(100)
  })

  it("takes the items it began with as old, whenever they attach", async () => {
    const { top, settle } = turns({ peek: 20 }, 10, [9], true)
    await settle()
    expect(top()).toBe(100)
  })

  it("begins at the last anchored turn when its items attach after it", async () => {
    const { top } = turns({ initial: "last-anchor", peek: 20 }, 10, [1, 3], true)
    await expect.poll(top).toBe(40)
  })

  it("begins at the newest when there is no anchor", async () => {
    const { top } = turns({ initial: "last-anchor" })
    await expect.poll(top).toBe(100)
  })

  it("does not follow when following is off", async () => {
    const { row, top, settle } = turns({ follow: false })
    expect(top()).toBe(100)
    row()
    await settle()
    expect(top()).toBe(100)
  })
})

/**
 * A conversation drawn as a design draws one: a gap between the messages, padding around them,
 * a content at least as tall as its box, and rows the browser leaves unmeasured until they are
 * near the view (`content-visibility: auto`), each standing 160px tall until then.
 */
function drawn(given: Partial<MessageScrollerProps> = {}, css = "", before = 8) {
  style(`
    .view { height: 280px; width: 300px; overflow-y: auto; contain: content; }
    .content { display: flex; flex-direction: column; gap: 16px; padding: 16px; min-height: 100%;
      box-sizing: border-box; }
    .message { flex-shrink: 0; content-visibility: auto; contain-intrinsic-size: auto 160px; }
    .message > div { height: 90px; }
    .message[data-turn] > div { height: 40px; }
    ${css}`)
  const root = mount(
    `<div id="root"><div id="view" class="view"><div id="content" class="content"></div></div></div>`
  )
  const view = find(root, "view")
  const content = find(root, "content")
  const made = createMessageScroller(signal<MessageScrollerProps>({ id: "root", ...given }))
  let numbered = 0
  const say = (anchor = false, height?: number) => {
    const element = document.createElement("div")
    element.className = "message"
    if (anchor) element.dataset.turn = ""
    const words = document.createElement("div")
    if (height !== undefined) words.style.height = `${height}px`
    element.append(words)
    content.append(element)
    const value = `m${++numbered}`
    onTestFinished(
      bind(
        element,
        made.item(() => ({ value, anchor }))
      )
    )
    return { element, words }
  }
  for (let n = 0; n < before; n++) say(n % 2 === 0)
  onTestFinished(bind(content, made.content))
  onTestFinished(bind(view, made.viewport))
  onTestFinished(bind(find(root, "root"), made.root))
  const viewTop = () => view.getBoundingClientRect().top
  const topOf = (element: HTMLElement) => element.getBoundingClientRect().top - viewTop()
  const bottomOf = (element: HTMLElement) => element.getBoundingClientRect().bottom - viewTop()
  const settle = () => new Promise((resolve) => setTimeout(resolve, 80))
  return { view, content, made, say, topOf, bottomOf, settle }
}

/** Every place `read` was at while `during` ran, as often as the page is drawn or scrolled. */
async function places(view: HTMLElement, read: () => number, during: () => Promise<void>) {
  const met = new Set<number>()
  const note = () => void met.add(Math.round(read()))
  let frame = requestAnimationFrame(function again() {
    note()
    frame = requestAnimationFrame(again)
  })
  view.addEventListener("scroll", note)
  await during()
  cancelAnimationFrame(frame)
  view.removeEventListener("scroll", note)
  note()
  return [...met]
}

/** How often the page said a resize observer went round in a circle, from here on. */
function circles() {
  let count = 0
  const heard = (event: ErrorEvent) => {
    if (!/ResizeObserver loop/.test(event.message)) return
    count++
    event.preventDefault()
    event.stopImmediatePropagation()
  }
  window.addEventListener("error", heard, { capture: true })
  onTestFinished(() => window.removeEventListener("error", heard, { capture: true }))
  return () => count
}

describe("an anchored turn, drawn with a gap", () => {
  for (const { gap, padding, rests } of [
    { gap: 16, padding: 16, rests: 80 },
    { gap: 32, padding: 16, rests: 80 },
    { gap: 16, padding: 40, rests: 104 },
  ])
    it(`rests at the peek inside the content's padding: gap ${gap}, padding ${padding}`, async () => {
      const { say, topOf, bottomOf, settle, made } = drawn(
        {},
        `.content { gap: ${gap}px; padding: ${padding}px; }`
      )
      await settle()
      const before = say().element
      const asked = say(true).element
      await expect.poll(() => Math.round(topOf(asked))).toBe(rests)
      expect(Math.round(bottomOf(before))).toBe(rests - gap)
      // At rest, it is the turn the reader is in.
      await expect.poll(() => asked.hasAttribute("data-current")).toBe(true)
      expect(made.state.peek().currentItem).toBe("m10")
      expect(before.hasAttribute("data-in-view")).toBe(false)
    })

  it("rests where it is laid out, not where its entrance draws it", async () => {
    // Every message is held at the first moment of its entrance: 30px above its place, smaller.
    const { say, topOf, bottomOf, settle } = drawn(
      {},
      `@keyframes rise { from { transform: translateY(-30px) scale(0.9) } }
       .late { animation: rise 1s paused }`
    )
    await settle()
    const before = say().element
    const asked = say(true).element
    for (const each of [before, asked]) each.classList.add("late")
    await settle()
    expect(Math.round(topOf(asked))).not.toBe(80)
    await expect.poll(() => asked.hasAttribute("data-current")).toBe(true)
    // The entrance over, both are where they were laid out.
    for (const each of [before, asked]) each.classList.remove("late")
    await expect.poll(() => Math.round(topOf(asked))).toBe(80)
    expect(Math.round(bottomOf(before))).toBe(64)
  })

  it("is held again when the browser moves the box for a row above that took another size", async () => {
    const { view, say, topOf, settle, made } = drawn()
    await settle()
    const before = say()
    const asked = say(true).element
    await settle()
    expect(Math.round(topOf(asked))).toBe(80)
    // The row above is measured late, and the box is moved as a browser moves it that keeps an
    // element of its own choosing in place: by less than the turn went.
    before.words.style.height = "50px"
    view.scrollTop -= 7
    await settle()
    expect(Math.round(topOf(asked))).toBe(80)
    // Still the turn held: the reply comes under it and it stays.
    say(false, 20)
    await settle()
    expect(Math.round(topOf(asked))).toBe(80)
    expect(made.state.peek().currentItem).toBe("m10")
  })

  for (const follow of [true, false])
    it(`stays where it rests while the reply comes and grows, follow ${follow}`, async () => {
      const { view, say, topOf, settle, made } = drawn({ follow })
      await settle()
      for (let turn = 0; turn < 3; turn++) {
        const asked = say(true).element
        await settle()
        const rest = Math.round(topOf(asked))
        const top = () => topOf(asked)
        // The reply is taken for 160px until it is laid out, which would fill the view.
        const met = await places(view, top, async () => {
          const reply = say(false, 20)
          await settle()
          for (let height = 30; height <= 110; height += 20) {
            reply.words.style.height = `${height}px`
            reply.words.append("word ")
            await settle()
          }
        })
        expect(met).toEqual([rest])
        expect(made.atBottom.peek()).toBe(true)
      }
    })

  it("is let go once the reply fills the view, which is then followed", async () => {
    const { view, content, say, topOf, settle } = drawn()
    await settle()
    const asked = say(true).element
    const reply = say(false, 20)
    await settle()
    expect(content.style.minHeight).not.toBe("")
    reply.words.append("word")
    reply.words.style.height = "400px"
    const over = () => view.scrollHeight - view.clientHeight - view.scrollTop
    await expect.poll(() => content.style.minHeight).toBe("")
    await expect.poll(() => Math.round(over())).toBe(0)
    expect(topOf(asked)).toBeLessThan(0)
  })

  it("holds a turn taller than the view at its top, whatever the reply does", async () => {
    const { say, topOf, settle } = drawn()
    await settle()
    const asked = say(true, 500).element
    await settle()
    const rest = Math.round(topOf(asked))
    expect(rest).toBeGreaterThan(0)
    say(false, 300)
    await settle()
    expect(Math.round(topOf(asked))).toBe(rest)
  })

  // From the first message on: a content as tall as its box before there is much in it, and one
  // whose messages are set apart by margins, which reach out of it.
  const margins = `.content { display: block; min-height: 0; padding: 0; }
    .message { margin-block: 16px; }`
  for (const [set, css] of [
    ["a gap", ""],
    ["margins", margins],
  ] as const)
    it(`never resizes what it watches as it is told of a size, set apart by ${set}`, async () => {
      const looped = circles()
      const { say, settle } = drawn({}, css, 1)
      await settle()
      for (let turn = 0; turn < 4; turn++) {
        say(true)
        await settle()
        const reply = say(false, 20)
        for (let height = 30; height <= 330; height += 30) {
          // A word is written in it one time, and it grows with nothing written the next.
          if (height % 20) reply.words.append("word ")
          reply.words.style.height = `${height}px`
          await new Promise((resolve) => setTimeout(resolve, 20))
        }
        await settle()
      }
      expect(looped()).toBe(0)
    })
})

describe("history put above", () => {
  it("keeps the item the reader was reading where it was, from the top", async () => {
    const { content, row, top, at, settle } = turns({ initial: "top" })
    const first = content.firstElementChild as HTMLElement
    expect(top()).toBe(0)
    await settle()
    row(false, "start")
    row(false, "start")
    row(false, "start")
    await expect.poll(top).toBe(60)
    expect(at(first)).toBe(0)
  })

  it("and from the middle, where the browser does not anchor its scroll", async () => {
    style(".view { overflow-anchor: none; }")
    const { view, content, row, top, at, settle } = turns({ initial: "top" })
    view.scrollTo({ top: 30 })
    await settle()
    const read = content.children[1] as HTMLElement
    const was = at(read)
    row(false, "start")
    row(false, "start")
    await expect.poll(top).toBe(70)
    expect(at(read)).toBe(was)
  })

  it("and from the middle where it does, moving only once", async () => {
    const { view, content, row, top, at, settle } = turns({ initial: "top" })
    view.scrollTo({ top: 30 })
    await settle()
    const read = content.children[1] as HTMLElement
    const was = at(read)
    row(false, "start")
    row(false, "start")
    await settle()
    expect(top()).toBe(70)
    expect(at(read)).toBe(was)
  })

  it("leaves it to the browser when told not to keep the place", async () => {
    const { row, top, settle } = turns({ initial: "top", keepPlace: false })
    await settle()
    row(false, "start")
    await settle()
    expect(top()).toBe(0)
  })
})

describe("scrolled from outside", () => {
  it("goes to an item by its value, keeping the margin, and says when there is none", async () => {
    const actionsRef: { current: MessageScrollerActions | null } = { current: null }
    const { top, settle } = turns({ initial: "top", scrollMargin: 10, actionsRef })
    await settle()
    expect(actionsRef.current!.scrollToItem("m5")).toBe(true)
    await expect.poll(top).toBe(70)
    expect(actionsRef.current!.scrollToItem("nothing")).toBe(false)
    expect(top()).toBe(70)
  })

  it("goes to the first message and to the newest, and says where it is", async () => {
    const actionsRef: { current: MessageScrollerActions | null } = { current: null }
    const heard: [boolean, string][] = []
    const { root, made, top, settle } = turns({
      actionsRef,
      onAtTopChange: (at, details) => void heard.push([at, details.reason]),
    })
    await settle()
    expect(made.atTop.peek()).toBe(false)
    expect(made.scrollable.peek()).toBe(true)
    actionsRef.current!.scrollToTop()
    await expect.poll(top).toBe(0)
    await expect.poll(() => made.atTop.peek()).toBe(true)
    expect(heard).toEqual([[true, "imperative-action"]])
    expect(find(root, "root").hasAttribute("data-at-top")).toBe(true)
    expect(find(root, "root").hasAttribute("data-at-bottom")).toBe(false)
    actionsRef.current!.scrollToBottom()
    await expect.poll(top).toBe(100)
    await expect.poll(() => made.atBottom.peek()).toBe(true)
    expect(find(root, "root").hasAttribute("data-at-top")).toBe(false)
  })

  it("goes to an item by the value it has now, given after it was drawn", async () => {
    const actionsRef: { current: MessageScrollerActions | null } = { current: null }
    const { content, made, top, settle } = turns({ initial: "top", actionsRef })
    // A message drawn before its id is known: the id arrives with the reply that saves it.
    const value = signal<string | undefined>(undefined)
    const late = content.children[4] as HTMLElement
    onTestFinished(
      bind(
        late,
        made.item(() => ({ value: value.get() }))
      )
    )
    await settle()
    expect(actionsRef.current!.scrollToItem("saved")).toBe(false)
    value.set("saved")
    expect(actionsRef.current!.scrollToItem("saved")).toBe(true)
    await expect.poll(top).toBe(80)
  })

  it("follows an item's value and anchor through the core's signals its options read", async () => {
    const { content, made, settle } = turns({ initial: "top", peek: 0 })
    const value = signal<string | undefined>("draft")
    const anchor = signal(false)
    onTestFinished(
      bind(
        content.children[0] as HTMLElement,
        made.item(() => ({ value: value.get(), anchor: anchor.get() }))
      )
    )
    await settle()
    expect(made.state.peek().currentItem).toBe(null)
    expect(made.state.peek().itemsInView[0]).toBe("draft")
    // Nothing else happens in the page: the signals alone tell the scroller.
    anchor.set(true)
    await expect.poll(() => made.state.peek().currentItem).toBe("draft")
    value.set("saved")
    await expect.poll(() => made.state.peek().currentItem).toBe("saved")
    expect(made.state.peek().itemsInView[0]).toBe("saved")
    anchor.set(false)
    await expect.poll(() => made.state.peek().currentItem).toBe(null)
  })

  it("hands its actions to an object given after it began", () => {
    const actionsRef: { current: MessageScrollerActions | null } = { current: null }
    const props = signal<MessageScrollerProps>({ id: "late" })
    const made = createMessageScroller(props)
    const element = document.createElement("div")
    document.body.append(element)
    onTestFinished(() => element.remove())
    onTestFinished(bind(element, made.viewport))
    props.set({ id: "late", actionsRef })
    expect(actionsRef.current).not.toBeNull()
  })

  it("leaves the caller's object once its viewport is gone", () => {
    const actionsRef: { current: MessageScrollerActions | null } = { current: null }
    const made = createMessageScroller(signal<MessageScrollerProps>({ id: "gone", actionsRef }))
    const element = document.createElement("div")
    document.body.append(element)
    const unbind = bind(element, made.viewport)
    expect(actionsRef.current).not.toBeNull()
    unbind()
    element.remove()
    expect(actionsRef.current).toBeNull()
  })

  it("says when there is nothing to scroll", async () => {
    const { root, made, settle } = turns({}, 3)
    await settle()
    expect(made.scrollable.peek()).toBe(false)
    expect(find(root, "root").hasAttribute("data-has-overflow-y")).toBe(false)
  })
})

describe("a button each way", () => {
  it("goes to the first message or the newest, and is inert at its end", async () => {
    const { root, top, settle } = turns()
    await settle()
    const up = find(root, "up")
    const down = find(root, "down")
    expect(up.getAttribute("data-direction")).toBe("top")
    expect(down.getAttribute("data-direction")).toBe("bottom")
    expect(down.hasAttribute("inert")).toBe(true)
    expect(down.hasAttribute("data-active")).toBe(false)
    expect(up.hasAttribute("inert")).toBe(false)
    expect(up.hasAttribute("data-active")).toBe(true)
    await userEvent.click(up)
    await expect.poll(top).toBe(0)
    await expect.poll(() => up.hasAttribute("inert")).toBe(true)
    expect(up.hasAttribute("data-active")).toBe(false)
    expect(down.hasAttribute("data-active")).toBe(true)
    await userEvent.click(down)
    await expect.poll(top).toBe(100)
    await expect.poll(() => down.hasAttribute("inert")).toBe(true)
  })

  it("goes the way its caller says now, switched after it was drawn", async () => {
    const { root, made, top, settle } = turns()
    await settle()
    const button = document.createElement("button")
    root.append(button)
    const direction = signal<"top" | "bottom">("bottom")
    onTestFinished(
      bind(
        button,
        made.buttonPart(() => ({ direction: direction.get() }))
      )
    )
    expect(button.getAttribute("data-direction")).toBe("bottom")
    expect(button.hasAttribute("inert")).toBe(true)
    direction.set("top")
    expect(button.getAttribute("data-direction")).toBe("top")
    expect(button.hasAttribute("inert")).toBe(false)
    await userEvent.click(button)
    await expect.poll(top).toBe(0)
  })
})

describe("where the reader is, by item", () => {
  const marked = (content: HTMLElement, attribute: string) =>
    [...content.children]
      .filter((each) => each.hasAttribute(attribute))
      .map((each) => each.textContent)

  it("marks the items in view below the line a turn rests at, and the turn the reader is in", async () => {
    const current: [string | null, string][] = []
    const inView: string[][] = []
    const { view, content, made, settle } = turns(
      {
        initial: "top",
        peek: 20,
        onCurrentItemChange: (value, details) => void current.push([value, details.reason]),
        onItemsInViewChange: (values) => void inView.push([...values]),
      },
      10,
      [2, 6]
    )
    await settle()
    // The line is 20px down: the first item is above it, the sixth below the view.
    expect(marked(content, "data-in-view")).toEqual(["m2", "m3", "m4", "m5"])
    expect(made.state.peek()).toEqual({ currentItem: null, itemsInView: ["m2", "m3", "m4", "m5"] })
    expect(marked(content, "data-current")).toEqual([])
    view.scrollTo({ top: 60 })
    await settle()
    // The third item's top has passed the line; the seventh's is still below it.
    expect(marked(content, "data-in-view")).toEqual(["m5", "m6", "m7", "m8"])
    expect(marked(content, "data-current")).toEqual(["m3"])
    expect(made.state.peek().currentItem).toBe("m3")
    expect(current).toEqual([["m3", "scroll"]])
    expect(inView.at(-1)).toEqual(["m5", "m6", "m7", "m8"])
    // The seventh's top at the line: it is the turn now.
    view.scrollTo({ top: 100 })
    await settle()
    expect(marked(content, "data-current")).toEqual(["m7"])
    expect(current.at(-1)).toEqual(["m7", "scroll"])
  })

  it("reads the same items in view wherever on the page it is drawn", async () => {
    // An item that ends at the line, or begins at the view's end, is out of view. Their edges
    // are the same number only until the page puts the view at a fraction of a pixel, where
    // the two are rounded apart: one page then counted an item more than another.
    const { view, content, made, settle } = turns({ initial: "top", peek: 20 }, 10)
    const page = document.documentElement
    onTestFinished(() => void page.style.removeProperty("padding-top"))
    for (const shift of [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9]) {
      page.style.paddingTop = `${4000 + shift}px`
      view.scrollTo({ top: 0 })
      await settle()
      view.scrollTo({ top: 60 })
      await settle()
      expect(marked(content, "data-in-view"), `at ${shift}px`).toEqual(["m5", "m6", "m7", "m8"])
      expect(made.state.peek().itemsInView, `at ${shift}px`).toEqual(["m5", "m6", "m7", "m8"])
    }
  })

  it("keeps the margin in the line, and reads a value given after the item was drawn", async () => {
    const { content, made, settle } = turns({ initial: "top", peek: 0, scrollMargin: 30 })
    await settle()
    expect(made.state.peek().itemsInView).toEqual(["m2", "m3", "m4", "m5"])
    const late = content.children[2] as HTMLElement
    const value = signal<string | undefined>(undefined)
    onTestFinished(
      bind(
        late,
        made.item(() => ({ value: value.get(), anchor: true }))
      )
    )
    await settle()
    value.set("saved")
    await settle()
    expect(made.state.peek().itemsInView).toContain("saved")
  })

  it("says the turn brought to the top is the one the reader is in", async () => {
    const { row, made, settle } = turns({ peek: 20 })
    const asked = row(true)
    await settle()
    expect(asked.hasAttribute("data-current")).toBe(true)
    expect(made.state.peek().currentItem).toBe(asked.textContent)
  })

  it("reads only the items near the view, however many there are", async () => {
    const { view, made, settle } = turns({ initial: "top", peek: 0 }, 2000, [0, 1000])
    await settle()
    let reads = 0
    const read = Element.prototype.getBoundingClientRect
    Element.prototype.getBoundingClientRect = function (this: Element) {
      reads++
      return read.call(this)
    }
    onTestFinished(() => void (Element.prototype.getBoundingClientRect = read))
    view.scrollTo({ top: 20_010 })
    await settle()
    expect(made.state.peek().currentItem).toBe("m1001")
    expect(reads).toBeLessThan(150)
  })
})

describe("a jump the caller shapes", () => {
  function asking(view: HTMLElement) {
    const asked: (ScrollToOptions | undefined)[] = []
    const scrollTo = view.scrollTo.bind(view) as (options?: ScrollToOptions) => void
    view.scrollTo = ((options?: ScrollToOptions) => {
      asked.push(options)
      scrollTo(options)
    }) as typeof view.scrollTo
    return asked
  }

  it("puts an item at the start, the middle, the end or the nearest edge, with a margin of its own", async () => {
    const actionsRef: { current: MessageScrollerActions | null } = { current: null }
    const { top, settle } = turns({ initial: "top", scrollMargin: 10, actionsRef })
    await settle()
    const go = actionsRef.current!
    go.scrollToItem("m5", { block: "end" })
    await expect.poll(top).toBe(10)
    go.scrollToItem("m6", { block: "center" })
    await expect.poll(top).toBe(60)
    go.scrollToItem("m4", { scrollMargin: 0 })
    await expect.poll(top).toBe(60)
    // In view already, the nearest edge is where it is.
    go.scrollToItem("m5", { block: "nearest" })
    await settle()
    expect(top()).toBe(60)
    go.scrollToItem("m2", { block: "nearest" })
    await expect.poll(top).toBe(10)
    go.scrollToItem("m9", { block: "nearest" })
    await expect.poll(top).toBe(90)
  })

  it("keeps the content's own padding between the item and the edge", async () => {
    const actionsRef: { current: MessageScrollerActions | null } = { current: null }
    const { content, view, top, at, settle } = turns({
      initial: "top",
      scrollMargin: 10,
      actionsRef,
    })
    content.style.padding = "16px 0 30px"
    await settle()
    const go = actionsRef.current!
    const row = (number: number) => content.children[number - 1] as HTMLElement
    const under = (number: number) => view.clientHeight - at(row(number)) - 20
    // The top is 16 of padding and 10 of margin below the view's.
    go.scrollToItem("m5")
    await expect.poll(top).toBe(70)
    expect(at(row(5))).toBe(26)
    // The bottom is 30 of padding and 10 of margin above the view's.
    go.scrollToItem("m5", { block: "end" })
    await expect.poll(top).toBe(56)
    expect(under(5)).toBe(40)
    // That is in view already.
    go.scrollToItem("m5", { block: "nearest" })
    await settle()
    expect(top()).toBe(56)
    // The middle of the 54 that the paddings leave, which begin 16 down.
    go.scrollToItem("m6", { block: "center" })
    await expect.poll(top).toBe(83)
    expect(at(row(6)) + 10).toBe(43)
    // The nearest edge, below and above.
    go.scrollToItem("m7", { block: "nearest" })
    await expect.poll(top).toBe(96)
    expect(under(7)).toBe(40)
    go.scrollToItem("m2", { block: "nearest" })
    await expect.poll(top).toBe(10)
    expect(at(row(2))).toBe(26)
    // With no margin, the first and the last rest where the conversation begins and ends.
    go.scrollToItem("m10", { block: "nearest", scrollMargin: 0 })
    await expect.poll(top).toBe(146)
    go.scrollToItem("m1", { scrollMargin: 0 })
    await expect.poll(top).toBe(0)
    // One too tall for what is left of the view shows its top.
    row(6).style.height = "50px"
    go.scrollToItem("m6", { block: "nearest" })
    await expect.poll(top).toBe(90)
    expect(at(row(6))).toBe(26)
  })

  it("goes as the caller says, or as the design does", async () => {
    const actionsRef: { current: MessageScrollerActions | null } = { current: null }
    const { root, view, made, settle } = turns({ initial: "top", actionsRef })
    await settle()
    const asked = asking(view)
    actionsRef.current!.scrollToItem("m3", { behavior: "instant" })
    actionsRef.current!.scrollToBottom({ behavior: "smooth" })
    actionsRef.current!.scrollToTop()
    expect(asked.map((each) => each?.behavior)).toEqual(["instant", "smooth", "auto"])
    const button = document.createElement("button")
    root.append(button)
    onTestFinished(
      bind(
        button,
        made.buttonPart(() => ({ behavior: "instant" }))
      )
    )
    button.click()
    expect(asked.at(-1)?.behavior).toBe("instant")
  })

  it("keeps a jump asked for before anything is drawn, and makes it once the items are", async () => {
    const actionsRef: { current: MessageScrollerActions | null } = { current: null }
    const { row, top, settle } = turns({ actionsRef }, 0)
    await settle()
    expect(actionsRef.current!.scrollToItem("m3", { scrollMargin: 0 })).toBe(true)
    for (let n = 0; n < 10; n++) row()
    await expect.poll(top).toBe(40)
    await settle()
    expect(top()).toBe(40)
  })

  it("drops a kept jump for another, and one no item drawn answers", async () => {
    const actionsRef: { current: MessageScrollerActions | null } = { current: null }
    const { row, top, settle } = turns({ actionsRef, initial: "top" }, 0)
    await settle()
    actionsRef.current!.scrollToItem("m3")
    actionsRef.current!.scrollToBottom()
    for (let n = 0; n < 10; n++) row()
    // At the newest, following, not at the third.
    await expect.poll(top).toBe(100)
    // With items drawn, a value none has is refused.
    expect(actionsRef.current!.scrollToItem("m40")).toBe(false)
  })

  it("still reads details alone in the controller's second place", async () => {
    const heard: string[] = []
    const { made, settle } = turns({
      initial: "top",
      onAtTopChange: (_at, details) => void heard.push(details.reason),
    })
    await settle()
    made.scrollToItem("m5", told("mine"))
    expect(heard).toEqual(["mine"])
  })
})
