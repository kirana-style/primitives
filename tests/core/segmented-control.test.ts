import { describe, expect, it, onTestFinished } from "vite-plus/test"

import { bind } from "../../packages/core/src/bind.ts"
import { createField } from "../../packages/core/src/field.ts"
import type { Field } from "../../packages/core/src/field.ts"
import { asAgent } from "../../packages/core/src/part.ts"
import { signal } from "../../packages/core/src/reactivity.ts"
import { createSegmentedControl } from "../../packages/core/src/segmented-control.ts"
import type { SegmentedControlProps } from "../../packages/core/src/segmented-control.ts"
import { recorder, settled } from "../../packages/core/src/testing.ts"
import { mount, style } from "./page.ts"

const VALUES = ["list", "grid", "board"]

/**
 * A segmented control bound to markup the test writes: a root that is what the indicator is
 * placed against (a border of 2 and a padding of 3), the indicator, and an item with its hidden
 * radio for each value, 40, 56.5 and 48 pixels wide.
 */
function control(
  given: Partial<SegmentedControlProps<string>> = {},
  {
    dir = "ltr",
    field,
    off = [],
    fieldset = false,
  }: { dir?: string; field?: Field; off?: string[]; fieldset?: boolean } = {}
) {
  style(`
    .sc-root { position: relative; display: inline-flex; padding: 3px; border: 2px solid; }
    .sc-root[data-orientation="vertical"] { flex-direction: column; }
    .sc-mark { position: absolute; left: var(--checked-item-left); top: var(--checked-item-top);
      width: var(--checked-item-width); height: var(--checked-item-height); }
    .sc-item { display: block; height: 20px; }
  `)
  const widths = [40, 56.5, 48]
  const page = mount(`
    <form>${fieldset ? "<fieldset disabled>" : ""}<div class="sc-root" dir="${dir}">
      <span class="sc-mark"></span>
      ${VALUES.map(
        (each, at) =>
          `<span class="sc-item" data-value="${each}" style="width:${widths[at]}px">${each}<input class="sc-input" /></span>`
      ).join("")}
    </div>${fieldset ? "</fieldset>" : ""}<button type="reset">Reset</button></form>`)
  const changed = recorder<string | null>()
  const props = signal<SegmentedControlProps<string>>({
    id: "sc",
    name: "view",
    onValueChange: changed.listen,
    ...given,
  })
  const made = createSegmentedControl(props, { field })
  const root = page.querySelector<HTMLElement>(".sc-root")!
  const mark = page.querySelector<HTMLElement>(".sc-mark")!
  const items = [...page.querySelectorAll<HTMLElement>(".sc-item")]
  const inputs = [...page.querySelectorAll<HTMLInputElement>(".sc-input")]
  // Children before their root, as React hands them over.
  onTestFinished(bind(mark, made.indicator))
  items.forEach((each, at) => {
    const value = each.dataset.value!
    const options = () => ({ disabled: off.includes(value) })
    onTestFinished(bind(each, made.item(value, options)))
    onTestFinished(bind(inputs[at]!, made.itemInput(value, options)))
  })
  onTestFinished(bind(root, made.root))
  const box = () =>
    Object.fromEntries(
      ["left", "right", "top", "bottom", "width", "height"].map((side) => [
        side,
        mark.style.getPropertyValue(`--checked-item-${side}`),
      ])
    )
  const key = (name: string) =>
    (document.activeElement as HTMLElement).dispatchEvent(
      new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true })
    )
  const told = () => changed.calls.map((each) => each.value)
  return { page, made, root, mark, items, inputs, changed, told, props, box, key }
}

/** A task: what an effect queued has run, and a resize observer has reported. */
const later = () => new Promise((resolve) => setTimeout(resolve, 50))

describe("a segmented control", () => {
  it("is a radio group whose items are radios, with one stop for Tab", () => {
    const { root, items, inputs, mark } = control({ defaultValue: "grid" })
    expect(root.getAttribute("role")).toBe("radiogroup")
    expect(root.getAttribute("aria-orientation")).toBe("horizontal")
    expect(root.getAttribute("data-orientation")).toBe("horizontal")
    expect(mark.getAttribute("role")).toBe("presentation")
    expect(items.map((each) => each.getAttribute("role"))).toEqual(["radio", "radio", "radio"])
    expect(items.map((each) => each.getAttribute("aria-checked"))).toEqual([
      "false",
      "true",
      "false",
    ])
    expect(items.map((each) => each.getAttribute("tabindex"))).toEqual(["-1", "0", "-1"])
    expect(items[1]!.hasAttribute("data-checked")).toBe(true)
    expect(items[0]!.hasAttribute("data-unchecked")).toBe(true)
    expect(inputs.map((each) => each.checked)).toEqual([false, true, false])
    expect(inputs.every((each) => each.type === "radio" && each.name === "view")).toBe(true)
    expect(inputs.some((each) => each.required)).toBe(false)
  })

  it("carries the chosen item's box on its indicator, from the root's padding box", async () => {
    const { mark, items, box } = control({ defaultValue: "grid" })
    await later()
    // The first item is the padding's 3 from the padding box's edge.
    expect(box()).toEqual({
      left: `${3 + 40}px`,
      right: `${48 + 3}px`,
      top: "3px",
      bottom: "3px",
      width: "56.5px",
      height: "20px",
    })
    // An indicator placed by them lies over the item, to a fraction of a pixel.
    const item = items[1]!.getBoundingClientRect()
    const drawn = mark.getBoundingClientRect()
    expect(drawn.left).toBeCloseTo(item.left, 3)
    expect(drawn.width).toBeCloseTo(item.width, 3)
    expect(drawn.top).toBeCloseTo(item.top, 3)
    expect(drawn.height).toBeCloseTo(item.height, 3)
  })

  it("is drawn on the chosen item exactly, where an item before it ends between pixels", async () => {
    const { mark, items } = control({ defaultValue: "grid" })
    // A width on Chromium's and WebKit's grain of a sixty-fourth: written to a thousandth, the
    // edge fell short of the grain, which those engines drop, and the mark lay a sixty-fourth
    // off the item.
    items[0]!.style.width = "40.484375px"
    await later()
    const item = items[1]!.getBoundingClientRect()
    const drawn = mark.getBoundingClientRect()
    expect(drawn.left).toBe(item.left)
    expect(drawn.right).toBe(item.right)
  })

  it("writes the same measure wherever the page puts it", async () => {
    const { mark, items, root } = control({ defaultValue: "grid" })
    // A box ending between pixels, measured from two places on the page: the browser's
    // arithmetic leaves different noise in the last figures of each (Firefox's sixtieths).
    items[0]!.style.width = "40.633333px"
    const at = async (offset: string) => {
      root.style.marginLeft = offset
      items[2]!.click()
      await later()
      items[1]!.click()
      await later()
      return mark.style.getPropertyValue("--checked-item-left")
    }
    const first = await at("0.3px")
    expect(await at("17.71px")).toBe(first)
    const length = Number.parseFloat(first)
    expect(length * 960).toBeCloseTo(Math.round(length * 960), 6)
  })

  it("follows the choice, and says which way it moved", async () => {
    const { made, mark, items, root, box, told } = control({ defaultValue: "list" })
    await later()
    expect(mark.getAttribute("data-activation-direction")).toBe("none")
    items[2]!.click()
    expect(told()).toEqual(["board"])
    expect(made.value.peek()).toBe("board")
    expect(root.getAttribute("data-activation-direction")).toBe("right")
    expect(mark.getAttribute("data-activation-direction")).toBe("right")
    await later()
    expect(box().left).toBe(`${3 + 40 + 56.5}px`)
    expect(box().width).toBe("48px")
    items[0]!.click()
    expect(mark.getAttribute("data-activation-direction")).toBe("left")
    await later()
    expect(box().left).toBe("3px")
  })

  it("goes to the next item leftwards where the text runs right to left", async () => {
    const { items, mark, key, box } = control({ defaultValue: "list" }, { dir: "rtl" })
    await later()
    items[0]!.focus()
    key("ArrowLeft")
    expect(document.activeElement).toBe(items[1])
    expect(items[1]!.getAttribute("aria-checked")).toBe("true")
    expect(mark.getAttribute("data-activation-direction")).toBe("left")
    await later()
    // The second item lies left of the first: its right edge is the first's width in.
    expect(box().right).toBe(`${3 + 40}px`)
  })

  it("is laid out down when told, and its move is told along that axis", async () => {
    const { root, items, mark, key, box } = control({
      defaultValue: "list",
      orientation: "vertical",
    })
    await later()
    expect(root.getAttribute("aria-orientation")).toBe("vertical")
    expect(items[0]!.getAttribute("data-orientation")).toBe("vertical")
    expect(mark.getAttribute("data-orientation")).toBe("vertical")
    items[0]!.focus()
    // The arrows of both axes, as between native radios.
    key("ArrowRight")
    expect(items[1]!.getAttribute("aria-checked")).toBe("true")
    expect(mark.getAttribute("data-activation-direction")).toBe("down")
    await later()
    expect(box().top).toBe(`${3 + 20}px`)
    key("ArrowUp")
    expect(items[0]!.getAttribute("aria-checked")).toBe("true")
    expect(mark.getAttribute("data-activation-direction")).toBe("up")
    await later()
    expect(box().top).toBe("3px")
    expect(box().left).toBe("3px")
  })

  it("goes round from the last item to the first unless told not to", () => {
    const round = control({ defaultValue: "board" })
    round.items[2]!.focus()
    round.key("ArrowRight")
    expect(document.activeElement).toBe(round.items[0])
    expect(round.made.value.peek()).toBe("list")
    const stops = control({ defaultValue: "board", loopFocus: false })
    stops.items[2]!.focus()
    stops.key("ArrowRight")
    expect(document.activeElement).toBe(stops.items[2])
    expect(stops.made.value.peek()).toBe("board")
  })

  it("passes over a disabled item, which a press does not choose", () => {
    const { items, key, made } = control({ defaultValue: "list" }, { off: ["grid"] })
    expect(items[1]!.getAttribute("aria-disabled")).toBe("true")
    expect(items[1]!.hasAttribute("data-disabled")).toBe(true)
    items[1]!.click()
    expect(made.value.peek()).toBe("list")
    items[0]!.focus()
    key("ArrowRight")
    expect(document.activeElement).toBe(items[2])
    expect(made.value.peek()).toBe("board")
  })

  it("chooses nothing while it is disabled", () => {
    const { items, made, props, root } = control({ defaultValue: "list", disabled: true })
    expect(root.getAttribute("aria-disabled")).toBe("true")
    expect(items.every((each) => each.getAttribute("tabindex") === "-1")).toBe(true)
    expect(items.every((each) => each.hasAttribute("data-disabled"))).toBe(true)
    items[1]!.click()
    expect(made.value.peek()).toBe("list")
    props.set({ ...props.peek(), disabled: false })
    items[1]!.click()
    expect(made.value.peek()).toBe("grid")
  })

  it("is read but not changed while it is read-only: the arrows move focus alone", () => {
    const { root, items, key, made, told } = control({ defaultValue: "list", readOnly: true })
    expect(root.getAttribute("aria-readonly")).toBe("true")
    expect(items[0]!.hasAttribute("data-readonly")).toBe(true)
    items[1]!.click()
    expect(made.value.peek()).toBe("list")
    items[0]!.focus()
    key("ArrowRight")
    expect(document.activeElement).toBe(items[1])
    expect(made.value.peek()).toBe("list")
    expect(told()).toEqual([])
  })

  it("draws no box while nothing is chosen, and does not slide in when something is", async () => {
    const { box, items, mark } = control()
    await later()
    expect(box().width).toBe("")
    expect(box().left).toBe("")
    // Every item can take focus until one has, as native radios.
    expect(items.map((each) => each.getAttribute("tabindex"))).toEqual(["0", "0", "0"])
    items[1]!.click()
    expect(mark.getAttribute("data-activation-direction")).toBe("none")
    await later()
    expect(box().width).toBe("56.5px")
  })

  it("is measured as it is laid out, in a page that is scaled and with an item pressed in", async () => {
    const { box, items, page } = control({ defaultValue: "grid" })
    page.style.cssText = "transform: scale(0.5); transform-origin: 0 0"
    items[1]!.style.transform = "scale(0.9)"
    // A transform alone is not a change of size: one of its own makes the item heard again.
    items[1]!.style.width = "56.25px"
    await later()
    // Firefox puts a transformed box on its own sixtieths of a pixel: a hundredth either way.
    const length = (side: string) => Number.parseFloat(box()[side]!)
    expect(length("left")).toBeCloseTo(43, 1)
    expect(length("top")).toBeCloseTo(3, 1)
    expect(box().width).toBe("56.25px")
    expect(box().height).toBe("20px")
  })

  it("follows an item before it that changes size, and a caller who holds the value", async () => {
    const { box, items, props, told, changed } = control({ value: "grid" })
    await later()
    items[0]!.style.width = "60px"
    await later()
    expect(box().left).toBe("63px")
    // Refused by a caller who keeps the value: nothing moves.
    changed.refuse()
    items[2]!.click()
    expect(told()).toEqual(["board"])
    await later()
    expect(box().left).toBe("63px")
    changed.refuse(false)
    // Asked again, and handed back later, in the caller's own time.
    items[2]!.click()
    expect(items[2]!.getAttribute("aria-checked")).toBe("false")
    props.set({ ...props.peek(), value: "board" })
    await later()
    expect(box().left).toBe(`${3 + 60 + 56.5}px`)
    expect(items[2]!.getAttribute("aria-checked")).toBe("true")
  })

  it("follows its root when only the root changes size, though bound after the indicator", async () => {
    const { box, root } = control({ defaultValue: "grid" })
    await later()
    expect(box().left).toBe("43px")
    // The items move with the root's end, and none of them changes size.
    root.style.cssText = "width: 300px; justify-content: flex-end; box-sizing: border-box"
    await later()
    expect(box().left).toBe(`${300 - 2 - 3 - 48 - 56.5 - 2}px`)
    expect(box().right).toBe("51px")
  })

  it("is measured once it is shown, where it began hidden", async () => {
    const { box, page, items } = control({ defaultValue: "grid" })
    page.hidden = true
    items[2]!.click()
    await later()
    expect(box().left).not.toMatch(/^-/)
    page.hidden = false
    await later()
    expect(box().left).toBe(`${3 + 40 + 56.5}px`)
    expect(box().width).toBe("48px")
  })

  it("goes back to the value it began with when its form is reset", async () => {
    const { page, items, inputs, made } = control({ defaultValue: "list" })
    items[2]!.click()
    expect(inputs[2]!.checked).toBe(true)
    page.querySelector("form")!.reset()
    await settled()
    expect(made.value.peek()).toBe("list")
    expect(inputs.map((each) => each.checked)).toEqual([true, false, false])
    expect(new FormData(page.querySelector("form")!).get("view")).toBe("list")
  })

  it("is disabled by a fieldset that is", async () => {
    const { items, made } = control({ defaultValue: "list" }, { fieldset: true })
    await later()
    expect(items[0]!.hasAttribute("data-disabled")).toBe(true)
    items[1]!.click()
    expect(made.value.peek()).toBe("list")
  })

  it("is its field's control, and its hidden radios are never required", () => {
    const field = createField(signal({ id: "fd", name: "density" }))
    const { root, items, inputs } = control({ required: true, name: undefined }, { field })
    expect(root.id).toBe(field.controlId)
    expect(root.getAttribute("aria-required")).toBe("true")
    expect(inputs.every((each) => each.name === "density")).toBe(true)
    expect(inputs.some((each) => each.required)).toBe(false)
    expect(items[0]!.hasAttribute("data-required")).toBe(true)
  })

  it("tells an agent's change as the agent's", () => {
    const { items, changed } = control({ defaultValue: "list" })
    asAgent(() => items[1]!.click())
    expect(changed.calls.at(-1)?.source).toBe("agent")
  })
})
