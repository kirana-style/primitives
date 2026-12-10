import { describe, expect, it } from "vite-plus/test"

import { caretRect, replaceText } from "../../packages/core/src/services/caret.ts"
import { find, mount, style } from "./page.ts"

// One font everywhere, whose letters are all as wide: where a caret falls is then arithmetic.
const FIELD = `
  font: 16px/20px monospace; padding: 4px 6px; border: 2px solid; margin: 0; box-sizing: border-box;
`

/** How wide a text is in the fields' font. */
function widthOf(text: string): number {
  const probe = document.createElement("span")
  probe.style.cssText = "font: 16px/20px monospace; white-space: pre; position: absolute"
  probe.textContent = text
  document.body.append(probe)
  const width = probe.getBoundingClientRect().width
  probe.remove()
  return width
}

describe("a caret's place", () => {
  it("is where the text before it ends, in a text area", () => {
    style(`#t { ${FIELD} width: 300px; height: 120px; resize: none }`)
    const root = mount(`<textarea id="t"></textarea>`)
    const field = find<HTMLTextAreaElement>(root, "t")
    field.value = "abc def"
    const box = field.getBoundingClientRect()
    const at = caretRect(field, 4)!
    expect(Math.abs(at.left - (box.left + 2 + 6 + widthOf("abc ")))).toBeLessThan(1)
    expect(Math.abs(at.top - (box.top + 2 + 4))).toBeLessThan(2)
    expect(at.width).toBe(0)
    expect(at.height).toBeGreaterThan(10)
    // At the very start, and past the end.
    expect(Math.abs(caretRect(field, 0)!.left - (box.left + 8))).toBeLessThan(1)
    expect(Math.abs(caretRect(field, 7)!.left - (box.left + 8 + widthOf("abc def")))).toBeLessThan(
      1
    )
  })

  it("goes down a line after a line's end, and where the text wraps", () => {
    style(`#t { ${FIELD} width: 120px; height: 200px; resize: none }`)
    const root = mount(`<textarea id="t"></textarea>`)
    const field = find<HTMLTextAreaElement>(root, "t")
    field.value = "ab\ncd"
    const box = field.getBoundingClientRect()
    const first = caretRect(field, 1)!
    const second = caretRect(field, 4)!
    expect(Math.round(second.top - first.top)).toBe(20)
    expect(Math.abs(second.left - (box.left + 8 + widthOf("c")))).toBeLessThan(1)
    // A caret after a line's end that ends the text stands at the start of the next line.
    field.value = "ab\n"
    expect(Math.round(caretRect(field, 3)!.top - first.top)).toBe(20)
    expect(Math.abs(caretRect(field, 3)!.left - (box.left + 8))).toBeLessThan(1)
  })

  it("goes down with the word it stands before when that word wraps", () => {
    // Ten letters fit on a line of 100px or so: the second word cannot.
    style(
      `#t { ${FIELD} width: ${widthOf("x".repeat(10)) + 16 + 4}px; height: 200px; resize: none }`
    )
    const root = mount(`<textarea id="t"></textarea>`)
    const field = find<HTMLTextAreaElement>(root, "t")
    field.value = "hello @everyone"
    const box = field.getBoundingClientRect()
    const trigger = caretRect(field, 6)!
    const start = caretRect(field, 0)!
    // Where the browser draws "@": the start of the second line, not the end of the first.
    expect(Math.round(trigger.top - start.top)).toBe(20)
    expect(Math.abs(trigger.left - (box.left + 8))).toBeLessThan(1)
  })

  it("takes off what the field has scrolled", () => {
    style(`#t { ${FIELD} width: 200px; height: 60px; resize: none; overflow: auto }`)
    style(`#i { ${FIELD} width: 120px }`)
    const root = mount(`<textarea id="t"></textarea><input id="i" />`)
    const area = find<HTMLTextAreaElement>(root, "t")
    area.value = Array.from({ length: 20 }, (_, line) => `line ${line}`).join("\n")
    const before = caretRect(area, area.value.indexOf("line 10"))!
    area.scrollTop = 100
    const after = caretRect(area, area.value.indexOf("line 10"))!
    expect(Math.round(before.top - after.top)).toBe(100)
    const input = find<HTMLInputElement>(root, "i")
    input.value = "x".repeat(60)
    const near = caretRect(input, 30)!
    input.scrollLeft = 50
    expect(Math.round(near.left - caretRect(input, 30)!.left)).toBe(50)
  })

  it("is in the middle of an input's height, where an input draws its line", () => {
    style(`#i { ${FIELD} width: 200px; height: 60px }`)
    const root = mount(`<input id="i" value="abc" />`)
    const field = find<HTMLInputElement>(root, "i")
    const box = field.getBoundingClientRect()
    const at = caretRect(field, 1)!
    expect(Math.abs(at.top + at.height / 2 - (box.top + box.height / 2))).toBeLessThan(2)
    expect(Math.abs(at.left - (box.left + 8 + widthOf("a")))).toBeLessThan(1)
  })

  it("stands before its character in text that runs right to left", () => {
    style(`#i { ${FIELD} width: 200px }`)
    const root = mount(`<input id="i" dir="rtl" value="שלום" />`)
    const field = find<HTMLInputElement>(root, "i")
    const box = field.getBoundingClientRect()
    // The text starts at the right edge, inside the border and the padding.
    expect(Math.abs(caretRect(field, 0)!.left - (box.right - 8))).toBeLessThan(1)
  })

  it("leaves nothing behind it, and moves nothing in the page", () => {
    style(`#t { ${FIELD} width: 200px; height: 60px }`)
    const root = mount(`<div style="height: 2000px"></div><textarea id="t">some text</textarea>`)
    const field = find<HTMLTextAreaElement>(root, "t")
    window.scrollTo(0, 500)
    const children = document.body.childElementCount
    const changes: MutationRecord[] = []
    const watching = new MutationObserver((records) => changes.push(...records))
    watching.observe(root, { subtree: true, childList: true, attributes: true })
    caretRect(field, 4)
    expect(document.body.childElementCount).toBe(children)
    expect(window.scrollY).toBe(500)
    expect(watching.takeRecords()).toEqual([])
    watching.disconnect()
    window.scrollTo(0, 0)
  })

  it("is null for a field that is not in the page", () => {
    const field = document.createElement("textarea")
    field.value = "abc"
    expect(caretRect(field, 1)).toBe(null)
  })
})

describe("text written at a caret", () => {
  it("is written as editing writes it: the field hears it, and undo takes it back", () => {
    const root = mount(`<textarea id="t"></textarea>`)
    const field = find<HTMLTextAreaElement>(root, "t")
    field.focus()
    document.execCommand("insertText", false, "hi @ho there")
    const heard: string[] = []
    field.addEventListener("input", (event) =>
      heard.push(`${(event as InputEvent).inputType} ${field.value}`)
    )
    replaceText(field, 3, 6, "@Hollis Grant ")
    expect(field.value).toBe("hi @Hollis Grant  there")
    expect(heard).toEqual(["insertText hi @Hollis Grant  there"])
    // The caret is after what was written.
    expect(field.selectionStart).toBe(17)
    expect(field.selectionEnd).toBe(17)
    document.execCommand("undo")
    expect(field.value).toBe("hi @ho there")
  })

  it("takes the text away for an empty text, and gives focus to the field", () => {
    const root = mount(`<input id="i" /><button id="b">elsewhere</button>`)
    const field = find<HTMLInputElement>(root, "i")
    field.value = "run /clear now"
    find(root, "b").focus()
    replaceText(field, 4, 11, "")
    expect(field.value).toBe("run now")
    expect(document.activeElement).toBe(field)
    expect(field.selectionStart).toBe(4)
  })
})
