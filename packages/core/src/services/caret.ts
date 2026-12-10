/**
 * A text field's caret: where it is drawn, and text written at it the way a person types it.
 * For a popup placed where something was typed (a trigger menu's), and for whatever writes into
 * a field its caller holds.
 */

/** A field a person types text into. */
export type TextField = HTMLInputElement | HTMLTextAreaElement

// What lays text out in a field: copied onto the stand-in that is measured in its place.
const COPIED = [
  "direction",
  "border-top-width",
  "border-right-width",
  "border-bottom-width",
  "border-left-width",
  "padding-top",
  "padding-right",
  "padding-bottom",
  "padding-left",
  "font-family",
  "font-size",
  "font-style",
  "font-variant",
  "font-weight",
  "font-stretch",
  "font-size-adjust",
  "font-feature-settings",
  "font-variation-settings",
  "font-kerning",
  "line-height",
  "letter-spacing",
  "word-spacing",
  "text-align",
  "text-transform",
  "text-indent",
  "tab-size",
  "word-break",
  "overflow-wrap",
]

interface Measured {
  value: string
  offset: number
  width: number
  height: number
  /** From the field's border box, as if it were not scrolled. */
  x: number
  y: number
  line: number
}

// The last place measured in each field: asked again for the same text, offset and size, it is
// not laid out again (a popup placed against it asks at every scroll and resize).
const last = new WeakMap<TextField, Measured>()

/** Lays out a copy of the field's text, out of view, and reads where `offset` falls in it. */
function measure(field: TextField, offset: number): Measured {
  const page = field.ownerDocument
  const computed = page.defaultView!.getComputedStyle(field)
  const multiline = field.localName === "textarea"
  const number = (name: string) => Number.parseFloat(computed.getPropertyValue(name)) || 0
  const copy = page.createElement("div")
  const style = copy.style
  for (const name of COPIED) style.setProperty(name, computed.getPropertyValue(name))
  // Fixed, hidden and out of the flow: nothing in the page moves or scrolls for it, and it is
  // taken out before anything is drawn.
  style.setProperty("position", "fixed")
  style.setProperty("top", "0")
  style.setProperty("left", "0")
  style.setProperty("visibility", "hidden")
  style.setProperty("pointer-events", "none")
  style.setProperty("margin", "0")
  style.setProperty("border-style", "solid")
  style.setProperty("border-color", "transparent")
  style.setProperty("box-sizing", "content-box")
  style.setProperty("overflow", "hidden")
  const across = number("padding-left") + number("padding-right")
  const down = number("padding-top") + number("padding-bottom")
  const borders = number("border-left-width") + number("border-right-width")
  // As wide as the room for text inside the field: a text area's scrollbar is not, and an
  // input's `clientWidth` already leaves its padding out, so it is read from its outer width.
  const inner = multiline ? field.clientWidth - across : field.offsetWidth - borders - across
  style.setProperty("width", `${Math.max(0, inner)}px`)
  // A text area wraps as it is told; an input keeps its text on one line.
  style.setProperty("white-space", multiline ? computed.getPropertyValue("white-space") : "pre")
  const text = field.value
  // The character at the offset is measured in a mark of its own: a mark with nothing in it
  // would be a place the line may break, and a word that wraps would leave it behind.
  const at = text.codePointAt(offset)
  const character = at === undefined ? "​" : String.fromCodePoint(at)
  const mark = page.createElement("span")
  mark.textContent = character
  copy.append(text.slice(0, offset), mark, text.slice(offset + character.length))
  page.body.append(copy)
  try {
    const outer = copy.getBoundingClientRect()
    const box = mark.getBoundingClientRect()
    const rtl = computed.getPropertyValue("direction") === "rtl"
    // Before the character, in the text's own direction.
    const x = (rtl && at !== undefined ? box.right : box.left) - outer.left
    let y = box.top - outer.top
    if (!multiline) {
      // An input draws its one line in the middle of its height, whatever its line height.
      const room = field.clientHeight - down
      const own = copy.clientHeight - down
      y += (room - own) / 2
    }
    return {
      value: text,
      offset,
      width: field.clientWidth,
      height: field.clientHeight,
      x,
      y,
      line: box.height,
    }
  } finally {
    copy.remove()
  }
}

/**
 * Where the caret is drawn when it stands at `offset` in a field's text (before the character
 * there), in the viewport: a rectangle as tall as the text's line and of no width. `null` while
 * the field is not in the page. Measured on a copy of the field's text laid out the same way,
 * out of view and taken out at once, since a text field says where its text is to no script;
 * the field's own scroll is taken off.
 */
export function caretRect(field: TextField, offset: number): DOMRect | null {
  if (!field.isConnected) return null
  const at = Math.max(0, Math.min(offset, field.value.length))
  let place = last.get(field)
  if (
    !place ||
    place.value !== field.value ||
    place.offset !== at ||
    place.width !== field.clientWidth ||
    place.height !== field.clientHeight
  ) {
    place = measure(field, at)
    last.set(field, place)
  }
  const box = field.getBoundingClientRect()
  return new DOMRect(
    box.left + place.x - field.scrollLeft,
    box.top + place.y - field.scrollTop,
    0,
    place.line
  )
}

/**
 * Puts `text` in place of what lies between `start` and `end` of a field's text, as typing it
 * would: by the browser's own editing, so the field hears `input` as from a key (a framework
 * that holds the value is told, as of anything typed) and undo takes it back.
 * Where the browser does not edit for a script, the text is set and `input` told by hand. Focus
 * goes to the field, if it is not there, and the caret ends after the text.
 */
export function replaceText(field: TextField, start: number, end: number, text: string): void {
  const root = field.getRootNode() as Document | ShadowRoot
  if (root.activeElement !== field) field.focus({ preventScroll: true })
  field.setSelectionRange(start, end)
  let done = false
  try {
    const page = field.ownerDocument
    done =
      text === ""
        ? start === end || page.execCommand("delete", false)
        : page.execCommand("insertText", false, text)
  } catch {
    done = false
  }
  if (done) return
  field.setRangeText(text, start, end, "end")
  field.dispatchEvent(
    new InputEvent("input", {
      bubbles: true,
      inputType: text === "" ? "deleteContentBackward" : "insertText",
      data: text === "" ? null : text,
    })
  )
}
