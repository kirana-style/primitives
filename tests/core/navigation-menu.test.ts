import { beforeEach, describe, expect, it, onTestFinished } from "vite-plus/test"
import { userEvent } from "vite-plus/test/browser"

import { bind } from "../../packages/core/src/bind.ts"
import { NAVIGATION_DELAY, createNavigationMenu } from "../../packages/core/src/navigation-menu.ts"
import type {
  NavigationMenuActions,
  NavigationMenuProps,
} from "../../packages/core/src/navigation-menu.ts"
import type { Part } from "../../packages/core/src/part.ts"
import { computed, effect, signal, untracked } from "../../packages/core/src/reactivity.ts"
import { SAFE_AREA_REST } from "../../packages/core/src/services/safe-area.ts"
import { find, focused, mount, park, style } from "./page.ts"

beforeEach(park)

const PAGE = `
  <button id="before">Before</button>
  <nav id="nav"><ul id="list">
    <li><button id="t-products">Products</button></li>
    <li><button id="t-docs">Docs</button></li>
    <li><a id="pricing" href="#pricing">Pricing</a></li>
  </ul></nav>
  <button id="after">After</button>`

const LINKS: Record<string, string[]> = { products: ["apps", "tools"], docs: ["guide"] }

/** The contents sized by their own box, the popup by its own. */
const SIZED = `
  #viewport > div { width: 200px; height: 80px; }
  #viewport > div[id$="content-1"] { width: 120px; height: 40px; }
  #popup { transition: opacity 80ms linear; }`

/**
 * A navigation drawn as an adapter draws one, in plain DOM. `popup` stands in for the popup's
 * part: an adapter that hands the events of the content inside it elsewhere (React, whose portal's
 * events go along its components, not the page) gives it none of its handlers.
 */
function navigation(
  given: Partial<NavigationMenuProps<string>> = {},
  { css = SIZED, popup = (part: Part) => part } = {}
) {
  style(css)
  const root = mount(PAGE)
  const reasons: string[] = []
  const made = createNavigationMenu(
    signal<NavigationMenuProps<string>>({
      id: "n",
      delay: 30,
      closeDelay: 30,
      onValueChange: (_value, by) => void reasons.push(by.reason),
      ...given,
    })
  )
  const stops = [
    bind(find(root, "nav"), made.root),
    bind(find(root, "list"), made.list),
    bind(find(root, "pricing"), made.link()),
  ]
  // The popup, while it is in the page, with the viewport the contents are drawn in.
  let positioner: HTMLElement | undefined
  let undo: (() => void)[] = []
  stops.push(
    effect(() => {
      const mounted = made.mounted.get()
      untracked(() => {
        if (mounted && !positioner) {
          positioner = document.createElement("div")
          positioner.innerHTML = `<div id="popup"><div id="viewport"></div></div>`
          root.append(positioner)
          undo = [
            bind(positioner, made.positioner),
            bind(find(positioner, "popup"), popup(made.popup)),
            bind(find(positioner, "viewport"), made.viewport),
          ]
        } else if (!mounted && positioner) {
          for (const each of undo.reverse()) each()
          positioner.remove()
          positioner = undefined
        }
      })
    })
  )
  for (const key of Object.keys(LINKS)) {
    const item = made.item(key)
    stops.push(bind(find(root, `t-${key}`), item.trigger), item.mount())
    let element: HTMLElement | undefined
    let leave: (() => void)[] = []
    // An item's content is drawn in the shared viewport, while it is mounted and there is one.
    stops.push(
      effect(() => {
        const viewport = made.viewportElement.get()
        const wanted = item.mounted.get() && viewport !== undefined
        untracked(() => {
          if (wanted && !element) {
            element = document.createElement("div")
            for (const name of LINKS[key]!) {
              const link = document.createElement("a")
              link.id = name
              link.href = `#${name}`
              link.textContent = name
              element.append(link)
              leave.push(bind(link, made.link()))
            }
            viewport!.append(element)
            leave.push(bind(element, item.content))
          } else if (!wanted && element) {
            for (const each of leave.reverse()) each()
            leave = []
            element.remove()
            element = undefined
          }
        })
      })
    )
  }
  stops.push(made.mount())
  onTestFinished(() => {
    for (const stop of stops.reverse()) stop()
    positioner?.remove()
  })
  return { root, made, reasons }
}

const press = (key: string) => userEvent.keyboard(key.length === 1 ? key : `{${key}}`)
const settled = () => new Promise((resolve) => setTimeout(resolve, 20))
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

describe("a navigation menu", () => {
  it("a press on a trigger shows its content in the shared viewport, and another hides it", async () => {
    const { root, made, reasons } = navigation()
    const trigger = find(root, "t-products")
    expect(trigger.getAttribute("aria-expanded")).toBe("false")
    expect(trigger.hasAttribute("aria-controls")).toBe(false)
    trigger.click()
    await settled()
    expect(made.value.peek()).toBe("products")
    expect(trigger.getAttribute("aria-expanded")).toBe("true")
    const content = root.querySelector<HTMLElement>("#viewport > div")!
    expect(trigger.getAttribute("aria-controls")).toBe(content.id)
    expect(content.hasAttribute("data-open")).toBe(true)
    // Focus stays on the trigger: Tab is what goes in.
    trigger.focus()
    trigger.click()
    expect(made.value.peek()).toBe(null)
    expect(reasons).toEqual(["trigger-press", "trigger-press"])
  })

  it("moves from one item to the next in the same popup, sized to the content shown", async () => {
    const { root, made } = navigation()
    find(root, "t-products").click()
    await settled()
    const popup = find(root, "popup")
    expect(popup.style.getPropertyValue("--popup-width")).toBe("200px")
    expect(popup.style.getPropertyValue("--popup-height")).toBe("80px")
    find(root, "t-docs").click()
    await settled()
    // The same popup: another trigger of the list is not a press outside it.
    expect(find(root, "popup")).toBe(popup)
    expect(made.value.peek()).toBe("docs")
    expect(popup.style.getPropertyValue("--popup-width")).toBe("120px")
    expect(popup.style.getPropertyValue("--popup-height")).toBe("40px")
    const shown = root.querySelector<HTMLElement>("#viewport > [data-open]")!
    expect(shown.getAttribute("data-activation-direction")).toBe("right")
    find(root, "t-products").click()
    await settled()
    expect(
      root.querySelector("#viewport > [data-open]")!.getAttribute("data-activation-direction")
    ).toBe("left")
    // Placed against the trigger of the item that is open.
    await expect
      .poll(() => Math.round(popup.parentElement!.getBoundingClientRect().left))
      .toBe(Math.round(find(root, "t-products").getBoundingClientRect().left))
  })

  it("Tab goes from a trigger into its content and on to what follows the trigger", async () => {
    const { root, made } = navigation()
    find(root, "t-products").focus()
    await press("Enter")
    await settled()
    expect(focused()).toBe("t-products")
    await press("Tab")
    expect(focused()).toBe("apps")
    await press("Tab")
    expect(focused()).toBe("tools")
    await userEvent.keyboard("{Shift>}{Tab}{/Shift}")
    await userEvent.keyboard("{Shift>}{Tab}{/Shift}")
    expect(focused()).toBe("t-products")
    await press("Tab")
    await press("Tab")
    await press("Tab")
    // Past the content's last stop: on along the list, and the content has gone.
    expect(focused()).toBe("t-docs")
    expect(made.value.peek()).toBe(null)
  })

  it("the arrows go along the list, and the one into a content opens it there", async () => {
    const { root, made } = navigation()
    find(root, "t-products").focus()
    await press("ArrowRight")
    expect(focused()).toBe("t-docs")
    await press("ArrowRight")
    // A link of the list is a stop of the arrows too.
    expect(focused()).toBe("pricing")
    await press("ArrowRight")
    expect(focused()).toBe("pricing")
    await press("ArrowLeft")
    await press("ArrowDown")
    await settled()
    expect(made.value.peek()).toBe("docs")
    expect(focused()).toBe("guide")
    await press("Escape")
    expect(made.value.peek()).toBe(null)
    expect(focused()).toBe("t-docs")
  })

  it("a followed link closes it; a press outside does too", async () => {
    const { root, made, reasons } = navigation()
    find(root, "t-products").click()
    await settled()
    find(root, "apps").click()
    expect(made.value.peek()).toBe(null)
    find(root, "t-docs").click()
    await settled()
    await userEvent.click(find(root, "before"))
    expect(made.value.peek()).toBe(null)
    expect(reasons).toEqual(["trigger-press", "link-press", "trigger-press", "outside-press"])
    expect(find(root, "pricing").hasAttribute("aria-current")).toBe(false)
  })

  it("a link that says so leaves it open: `closeOnSelect`, or `closeOnClick`, the new name winning", async () => {
    for (const [options, stays] of [
      [{ closeOnSelect: false }, true],
      [{ closeOnClick: false }, true],
      [{ closeOnSelect: true, closeOnClick: false }, false],
      [{ closeOnSelect: false, closeOnClick: true }, true],
    ] as const) {
      const { root, made } = navigation()
      find(root, "t-products").click()
      await settled()
      const link = document.createElement("a")
      link.href = "#kept"
      root.append(link)
      onTestFinished(
        bind(
          link,
          made.link(() => options)
        )
      )
      link.click()
      expect(made.value.peek() !== null, JSON.stringify(options)).toBe(stays)
      root.remove()
    }
  })

  it("opens for a pointer that rests on a trigger, stays under it, and goes when it leaves", async () => {
    const { root, made, reasons } = navigation()
    const trigger = find(root, "t-products")
    // Not asked whether it is still closed here: a busy browser can take longer to say the
    // pointer has arrived than the rest lasts. That a pass does not open is hover.test.ts's.
    await userEvent.hover(trigger)
    await wait(NAVIGATION_DELAY + 40)
    expect(made.value.peek()).toBe("products")
    // The press that follows the pointer's opening is not a wish to close.
    trigger.click()
    expect(made.value.peek()).toBe("products")
    await userEvent.hover(find(root, "popup"))
    await wait(80)
    expect(made.value.peek()).toBe("products")
    await userEvent.hover(find(root, "after"))
    await wait(80)
    expect(made.value.peek()).toBe(null)
    expect(reasons).toEqual(["trigger-hover", "trigger-hover"])
  })

  it("stays open with the pointer on the content, though the popup's handlers never reach it", async () => {
    // React hands a portal's events to the components around it, not to the elements around it
    // in the page: the content is drawn from its item, so the popup's own handlers never hear
    // the pointer come in from the trigger. The popup hears it on its element.
    const { root, made, reasons } = navigation(
      {},
      {
        popup: (part) => ({
          props: computed(() =>
            Object.fromEntries(
              Object.entries(part.props.get()).filter(([name]) => !/^on[A-Z]/.test(name))
            )
          ),
          attach: part.attach,
        }),
      }
    )
    await userEvent.hover(find(root, "t-products"))
    await wait(NAVIGATION_DELAY + 40)
    expect(made.value.peek()).toBe("products")
    await userEvent.hover(find(root, "tools"))
    await wait(80)
    expect(made.value.peek()).toBe("products")
    await userEvent.hover(find(root, "after"))
    await wait(80)
    expect(made.value.peek()).toBe(null)
    expect(reasons).toEqual(["trigger-hover", "trigger-hover"])
  })

  it("sizes the popup by what the content holds, when the content fills the popup", async () => {
    // Base UI's viewport, as shadcn/ui styles it: the popup takes the size it is given, and the
    // content fills it. Measured as it lies, the content would be the popup's last size.
    const { root } = navigation(
      {},
      {
        css: `
          #popup {
            width: var(--popup-width);
            height: var(--popup-height);
            overflow: hidden;
            transition: width 1s, height 1s;
          }
          #viewport { width: 100%; height: 100%; }
          #viewport > div { height: 100%; }
          #viewport a { display: block; width: 200px; height: 40px; }
          #viewport #guide { width: 120px; }`,
      }
    )
    find(root, "t-products").click()
    await settled()
    const popup = find(root, "popup")
    expect(popup.style.getPropertyValue("--popup-width")).toBe("200px")
    expect(popup.style.getPropertyValue("--popup-height")).toBe("80px")
    find(root, "t-docs").click()
    await settled()
    expect(popup.style.getPropertyValue("--popup-width")).toBe("120px")
    expect(popup.style.getPropertyValue("--popup-height")).toBe("40px")
    // Measured without touching the popup: it moves from one size to the next as its style
    // says, and measuring again as the content follows it does not stop that.
    const moving = () =>
      popup
        .getAnimations()
        .some((animation) => (animation as CSSTransition).transitionProperty === "width")
    expect(moving()).toBe(true)
    await wait(100)
    expect(moving()).toBe(true)
    expect(popup.style.getPropertyValue("--popup-width")).toBe("120px")
    find(root, "t-products").click()
    await settled()
    expect(popup.style.getPropertyValue("--popup-width")).toBe("200px")
    expect(popup.style.getPropertyValue("--popup-height")).toBe("80px")
  })

  it("marks the link of the page the reader is on", () => {
    const root = mount(`<a id="here" href="#here">Here</a>`)
    const made = createNavigationMenu(signal<NavigationMenuProps<string>>({ id: "n" }))
    onTestFinished(
      bind(
        find(root, "here"),
        made.link(() => ({ active: true }))
      )
    )
    expect(find(root, "here").getAttribute("aria-current")).toBe("page")
    expect(find(root, "here").hasAttribute("data-active")).toBe(true)
  })

  it("makes nothing for an item that is only a link", () => {
    const made = createNavigationMenu(signal<NavigationMenuProps<string>>({ id: "n" }))
    // Asked for, as an adapter asks for every item, and none of its parts is ever read.
    const link = made.item("link-only")
    const stop = link.mount()
    // The first item with a trigger is the first item made: its content takes the first id.
    const first = made.item("first")
    expect(first.content.props.peek().id).toBe("n-content-0")
    expect(made.item("first")).toBe(first)
    stop()
  })

  it("runs an item whose parts are first drawn once it is in the page", async () => {
    const root = mount(`<button id="late">Late</button>`)
    const made = createNavigationMenu(signal<NavigationMenuProps<string>>({ id: "n" }))
    const item = made.item("late")
    // In the page with nothing but a link in it; a trigger is drawn in it afterwards.
    onTestFinished(item.mount())
    onTestFinished(bind(find(root, "late"), item.trigger))
    expect(item.mounted.peek()).toBe(false)
    find(root, "late").click()
    expect(find(root, "late").getAttribute("aria-expanded")).toBe("true")
    // Its presence follows the value: it was started when the trigger made the item.
    expect(item.mounted.peek()).toBe(true)
    find(root, "late").click()
    await settled()
    expect(item.mounted.peek()).toBe(false)
  })
})

describe("a navigation menu's handle", () => {
  it("shows an item's content, goes to another's, closes, and follows a person too", async () => {
    const ref: { current: NavigationMenuActions<string> | null } = { current: null }
    const { root, reasons } = navigation({ actionsRef: ref })
    const handle = ref.current!
    const heard: (string | null)[] = []
    onTestFinished(handle.subscribe((state) => void heard.push(state.value)))
    expect(handle.state()).toEqual({ open: false, value: null })
    find(root, "before").focus()
    handle.open("products")
    await expect.poll(() => root.querySelector("#apps")).not.toBe(null)
    expect(handle.state()).toEqual({ open: true, value: "products" })
    expect(find(root, "t-products").getAttribute("aria-expanded")).toBe("true")
    expect(focused()).toBe("before")
    // The same again is no change; another takes its place.
    handle.open("products")
    handle.open("docs")
    await expect.poll(() => root.querySelector("#guide")).not.toBe(null)
    find(root, "t-docs").click()
    expect(handle.state().open).toBe(false)
    handle.open("docs")
    handle.close()
    expect(heard).toEqual(["products", "docs", null, "docs", null])
    expect(reasons).toEqual([
      "imperative-action",
      "imperative-action",
      "trigger-press",
      "imperative-action",
      "imperative-action",
    ])
  })
})

describe("a navigation menu, in Base UI's words", () => {
  it("says it is open on its root and its list, and its trigger pressed while its content shows", async () => {
    const { root } = navigation()
    const nav = find(root, "nav")
    const list = find(root, "list")
    const trigger = find(root, "t-products")
    expect(nav.hasAttribute("data-open")).toBe(false)
    expect(nav.hasAttribute("data-nested")).toBe(false)
    trigger.click()
    await settled()
    expect(nav.hasAttribute("data-open")).toBe(true)
    expect(list.hasAttribute("data-open")).toBe(true)
    expect(trigger.hasAttribute("data-pressed")).toBe(true)
    trigger.click()
    expect(nav.hasAttribute("data-open")).toBe(false)
    expect(trigger.hasAttribute("data-pressed")).toBe(false)
  })

  it("moves its positioner at once as it is first drawn, and lets it move a moment later", async () => {
    const { root } = navigation()
    const instants: boolean[] = []
    find(root, "t-products").click()
    const positioner = find(root, "popup").parentElement!
    instants.push(positioner.hasAttribute("data-instant"))
    await settled()
    instants.push(positioner.hasAttribute("data-instant"))
    expect(instants).toEqual([true, false])
    expect(positioner.hasAttribute("data-anchor-hidden")).toBe(false)
    expect(find(root, "popup").hasAttribute("data-anchor-hidden")).toBe(false)
    // The window resized: at once again, for a moment.
    window.dispatchEvent(new Event("resize"))
    expect(positioner.hasAttribute("data-instant")).toBe(true)
    await expect.poll(() => positioner.hasAttribute("data-instant")).toBe(false)
  })

  it("says the content came from above or below in a column", async () => {
    const { root } = navigation({ orientation: "vertical" })
    find(root, "t-products").click()
    await settled()
    find(root, "t-docs").click()
    await settled()
    const shown = () => root.querySelector<HTMLElement>("#viewport > [data-open]")!
    expect(shown().getAttribute("data-activation-direction")).toBe("down")
    find(root, "t-products").click()
    await settled()
    expect(shown().getAttribute("data-activation-direction")).toBe("up")
  })

  it("a disabled trigger says so and shows nothing, by a press or the pointer", async () => {
    const root = mount(`<nav id="nav"><button id="t">Off</button></nav>`)
    const made = createNavigationMenu(signal<NavigationMenuProps<string>>({ id: "n", delay: 0 }))
    const item = made.item("off")
    const trigger = find(root, "t")
    onTestFinished(
      bind(
        trigger,
        item.triggerPart(() => ({ disabled: true }))
      )
    )
    onTestFinished(item.mount())
    onTestFinished(made.mount())
    expect(trigger.hasAttribute("data-disabled")).toBe(true)
    expect((trigger as HTMLButtonElement).disabled).toBe(true)
    trigger.dispatchEvent(new MouseEvent("click", { bubbles: true }))
    trigger.dispatchEvent(new PointerEvent("pointerenter", { pointerType: "mouse" }))
    await wait(20)
    expect(made.value.peek()).toBe(null)
  })

  it("says a menu inside another's content is nested", () => {
    const root = mount(`<nav id="outer"></nav><div id="inner"></div>`)
    const outer = createNavigationMenu(signal<NavigationMenuProps<string>>({ id: "o" }))
    const inner = createNavigationMenu(signal<NavigationMenuProps<string>>({ id: "i" }), {
      parent: outer,
    })
    onTestFinished(bind(find(root, "outer"), outer.root))
    onTestFinished(bind(find(root, "inner"), inner.root))
    expect(find(root, "outer").hasAttribute("data-nested")).toBe(false)
    expect(find(root, "inner").hasAttribute("data-nested")).toBe(true)
  })
})

describe("the way from a navigation's trigger to its popup", () => {
  const pointer = (type: string, target: Element | Document, x: number, y: number) =>
    target.dispatchEvent(
      new PointerEvent(type, {
        pointerType: "mouse",
        clientX: x,
        clientY: y,
        // As the page sends them: a move goes up to the document, coming in and leaving do not.
        bubbles: type === "pointermove",
      })
    )

  /** Products open by the pointer, its popup a gap below the trigger. */
  async function opened() {
    const drawn = navigation()
    drawn.made.positioning.set({ sideOffset: 40 })
    const trigger = find(drawn.root, "t-products")
    const { left, bottom } = trigger.getBoundingClientRect()
    pointer("pointerenter", trigger, left + 4, bottom - 2)
    await wait(NAVIGATION_DELAY + 40)
    expect(drawn.made.value.peek()).toBe("products")
    const popup = find(drawn.root, "popup")
    await expect.poll(() => popup.getBoundingClientRect().top - bottom).toBeGreaterThan(30)
    const box = popup.getBoundingClientRect()
    return { ...drawn, trigger, popup, box, from: [left + 4, bottom + 1] as const }
  }

  it("keeps the popup while the pointer crosses the gap, for longer than the close delay", async () => {
    const { made, trigger, popup, box, from } = await opened()
    pointer("pointerleave", trigger, ...from)
    // Six steps down the gap, 20ms apart: four times the close delay the fixture gives.
    for (let step = 1; step <= 6; step++) {
      pointer("pointermove", document.body, from[0], from[1] + ((box.top - from[1]) * step) / 7)
      await wait(20)
    }
    expect(made.value.peek()).toBe("products")
    pointer("pointerenter", popup, from[0], box.top + 2)
    await wait(80)
    expect(made.value.peek()).toBe("products")
  })

  it("does not open the trigger beside it for a pointer crossing it on the way", async () => {
    const { root, made, trigger } = await opened()
    const beside = find(root, "t-docs")
    const edge = beside.getBoundingClientRect()
    // Out through the trigger's side, low on the next one, towards the popup's far end.
    const out = [trigger.getBoundingClientRect().right, edge.bottom - 6] as const
    pointer("pointerleave", trigger, ...out)
    pointer("pointerenter", beside, out[0] + 1, out[1] + 1)
    for (let step = 1; step <= 4; step++) {
      pointer("pointermove", beside, out[0] + step * 2, out[1] + step)
      await wait(20)
    }
    expect(made.value.peek()).toBe("products")
  })

  it("lets the trigger beside it open once the pointer is off the way", async () => {
    const { root, made, trigger } = await opened()
    const beside = find(root, "t-docs")
    const edge = beside.getBoundingClientRect()
    const out = [trigger.getBoundingClientRect().right, edge.top + edge.height / 2] as const
    pointer("pointerleave", trigger, ...out)
    pointer("pointerenter", beside, out[0] + 1, out[1])
    // Along the list, and a little up: no way to a popup that lies below.
    pointer("pointermove", beside, out[0] + 12, out[1] - 3)
    await wait(NAVIGATION_DELAY + 40)
    expect(made.value.peek()).toBe("docs")
  })

  it("closes for a pointer that leaves away from the popup, after the close delay", async () => {
    const { made, trigger, from } = await opened()
    const top = trigger.getBoundingClientRect().top
    pointer("pointerleave", trigger, from[0], top - 1)
    pointer("pointermove", document.body, from[0], top - 6)
    await wait(80)
    expect(made.value.peek()).toBe(null)
  })

  it("closes for a pointer that stops in the gap", async () => {
    const { made, trigger, box, from } = await opened()
    pointer("pointerleave", trigger, ...from)
    pointer("pointermove", document.body, from[0], (from[1] + box.top) / 2)
    await wait(120)
    expect(made.value.peek()).toBe("products")
    await wait(SAFE_AREA_REST)
    expect(made.value.peek()).toBe(null)
  })
})
