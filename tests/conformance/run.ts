/**
 * The conformance run: one set of scenarios, played on every adapter's fixture page in a real
 * browser. Each scenario asserts the behaviour (keyboard, focus, presence, forms), and after each
 * step the page's DOM is serialized; at the end the serializations are compared across adapters,
 * state by state. The adapters differ in nothing a stylesheet, a test or a tool can see, or the
 * run fails. Every `data-*` attribute met is also held to the vocabulary.
 *
 *   bun tests/conformance/run.ts [adapter…]      default: every fixture that is built
 *   bun tests/conformance/run.ts react --only menu --slow 6
 *   bun tests/conformance/run.ts --jobs 1        one subject at a time (default: up to 6 at once)
 *
 * It serves each fixture's `dist/` itself and stops its servers and its browser before it exits.
 */
import { existsSync, mkdirSync, writeFileSync } from "node:fs"
import { availableParallelism } from "node:os"
import { join } from "node:path"

import { chromium, firefox, webkit } from "playwright"
import type { Locator, Page } from "playwright"

import type { PartDefinition } from "../../packages/core/src/part.ts"
import { vocabulary } from "../../packages/core/src/vocabulary.ts"

const ENGINES = { chromium, firefox, webkit }
const ROOT = join(import.meta.dirname, "../..")
const OUT = join(import.meta.dirname, "out")
const ALL = ["react", "vue", "svelte", "solid", "angular", "web"]
// The custom elements cover some of the page so far: the scenarios their sections have, each
// named for its section (`data-fixture`). The rest of the page is the other adapters' only.
const WEB = [
  "collapsible",
  "collapsible-controlled",
  "own-attributes",
  "controls",
  "tabs",
  "accordion",
  "simple",
  "dialog",
  "slider",
  "field",
  "field-handles",
  "hover",
  "hover-handles",
  "popover",
  "popover-handle",
  "listbox",
  "toolbar",
  "scroll-area",
  "menu",
  "context-menu",
  "menu-handle",
  "menubar",
  "select",
  "select-multiple",
  "control",
  "combobox",
  "combobox-handle",
  "measures",
  "entry",
  "groups",
  "menu-more",
  "widgets",
  "navigation-menu",
  "navigation-handle",
  "field-controls",
  "pieces",
  // The scenario that drags the "pieces" section's carousel and plays its second.
  "carousel",
  "sheets",
  "command",
  "toast",
  "dates",
  // The scenarios that play the "dates" section's calendar and its date fields.
  "calendar",
  "date-field",
  "calendars",
  "picking",
  "placing",
  "popover-more",
  "checkbox-group",
  "read-only",
  "combobox-data",
  "editing",
  "tagging",
  "exploring",
  "segmented",
  "sorting",
  "grid",
  "mentions",
  "months",
  "years",
]

/**
 * A serialized page, the given sections of it: what lies in another section is left out, and
 * what is drawn at the page's end, focus and the page's own state are kept.
 */
function sectionsOf(dom: string, names: readonly string[]): string {
  const kept: string[] = []
  let keeping = true
  for (const line of dom.split("\n")) {
    const section = /^ {2}<section data-fixture="([^"]+)"/.exec(line)
    if (section) keeping = names.includes(section[1]!)
    // Back at the page's own level: the section is over.
    else if (!line.startsWith("    ") && !line.startsWith("  <section")) keeping = true
    if (keeping) kept.push(line)
  }
  return kept.join("\n")
}

const asked = process.argv.slice(2)
// `--browser firefox`, or several (`--browser chromium,firefox,webkit`): the whole run once in each.
const flag = asked.indexOf("--browser")
const engines = (flag < 0 ? "chromium" : asked.splice(flag, 2)[1]!).split(
  ","
) as (keyof typeof ENGINES)[]
/** An option with a value, taken out of what was asked. */
function option(name: string): string | undefined {
  const at = asked.indexOf(name)
  return at < 0 ? undefined : asked.splice(at, 2)[1]
}
// `--only menu`: one scenario. `--slow 6`: Chromium's processor six times slower, as a shared
// runner's is: what depends on how fast a framework draws shows there.
// `--jobs 1`: one subject at a time (the default plays several at once, each in its own
// browser context; a fault that only shows under load is looked at alone).
const jobsAsked = option("--jobs") ?? process.env.CONFORMANCE_JOBS
/**
 * How many subjects at once. Chromium carries six, measured: 352 s one at a time, 120 s with six
 * and its timed scenarios alone, every run passing. Firefox gained nothing from three and failed one run in two, on scenarios
 * that time a press or a frame: it and WebKit play one at a time unless asked.
 */
const jobsFor = (engine: string) =>
  Math.max(1, Number(jobsAsked ?? Math.min(engine === "chromium" ? 6 : 1, availableParallelism())))
// Scenarios that measure a wait or look for one frame (a tooltip's delay, a dialog's first
// style): played with nothing else on the machine, or what is measured is the machine and not
// the component. Firefox failed both with six pages at once.
const TIMED = new Set(["hover", "dialog", "popover-more", "design", "carousel"])
let playing = 0
let held = false
let asking = 0
const waiting: (() => void)[] = []
const turn = () => new Promise<void>((resolve) => void waiting.push(resolve))
const wake = () => {
  for (const each of waiting.splice(0)) each()
}

/** With the others. Waits while a timed scenario has, or is asking for, the machine. */
async function together(run: () => Promise<void>): Promise<void> {
  while (held || asking > 0) await turn()
  playing++
  try {
    await run()
  } finally {
    playing--
    wake()
  }
}

/** With nothing else being played. */
async function alone(run: () => Promise<void>): Promise<void> {
  asking++
  while (held || playing > 0) await turn()
  asking--
  held = true
  try {
    await run()
  } finally {
    held = false
    wake()
  }
}

const only = option("--only")
const sharing = option("--shard")
const slow = Number(option("--slow") ?? 1)
const adapters = (asked.length > 0 ? asked : ALL).filter((each) => {
  const built = existsSync(join(ROOT, "fixtures", each, "dist/index.html"))
  if (!built) console.log(`skipped ${each}: fixtures/${each}/dist is not built`)
  return built
})
if (adapters.length === 0) {
  console.error("no fixture is built: run `vp run build` first")
  process.exit(1)
}

// Each adapter's page, and the same page rendered on a server and hydrated, where it is built.
// Then the second page (`src/Open.*`), the same two ways: no id is given on it, and a popover is
// open when it is first drawn.
const every = adapters.flatMap((adapter) => {
  const built = (file: string) => existsSync(join(ROOT, "fixtures", adapter, "dist", file))
  const all = [
    { adapter, label: adapter, path: "/", hydrated: false, second: false },
    { adapter, label: `${adapter}+ssr`, path: "/ssr.html", hydrated: true, second: false },
    { adapter, label: `${adapter} second`, path: "/open.html", hydrated: false, second: true },
    {
      adapter,
      label: `${adapter}+ssr second`,
      path: "/open-ssr.html",
      hydrated: true,
      second: true,
    },
  ]
  // React once more as a development build in StrictMode: every effect run, undone and run
  // again, every ref handed over twice, and React's own warnings (a hydration mismatch, a
  // controlled input) reported as errors.
  if (adapter === "react") {
    all.push(
      {
        adapter,
        label: "react+strict",
        path: "/strict/index.html",
        hydrated: false,
        second: false,
      },
      {
        adapter,
        label: "react+strict+ssr",
        path: "/strict/ssr.html",
        hydrated: true,
        second: false,
      },
      {
        adapter,
        label: "react+strict second",
        path: "/strict/open.html",
        hydrated: false,
        second: true,
      },
      {
        adapter,
        label: "react+strict+ssr second",
        path: "/strict/open-ssr.html",
        hydrated: true,
        second: true,
      }
    )
  }
  return all.filter((each) => each.path === "/" || built(each.path.slice(1)))
})
// `--shard 2/4`: a share of the subjects, for a run split over several machines. Each page's
// first subject is what the others are compared with, so every share plays it; the rest are
// dealt out in turn. The shares together play every subject, and compare each with the same one.
const subjects = (() => {
  if (!sharing) return every
  const [share = 0, shares = 0] = sharing.split("/").map(Number)
  if (!(share >= 1 && share <= shares)) {
    console.error(`--shard takes <i>/<n>, 1 <= i <= n: ${sharing}`)
    process.exit(1)
  }
  // Dealt page by page: the first page's subjects are the long ones, and a share of the run
  // is a share of them.
  const dealt = new Map<boolean, number>()
  return every.filter((each) => {
    const place = dealt.get(each.second)
    dealt.set(each.second, (place ?? -1) + 1)
    return place === undefined || place % shares === share - 1
  })
})()

/**
 * A serialized page without what only a browser adds: the geometry it measures, and the name a
 * part takes from an optional part (a progress bar's label, a fieldset's legend, a field's
 * description, a command group's heading), which is known once that part is in the page. So is
 * the name a switch, a checkbox or a radio takes from its hidden input's `<label>`, and the id
 * that label is given for it.
 */
const withoutStyles = (dom: string) =>
  dom
    .replace(/ style="[^"]*"/g, "")
    .replace(/ aria-labelledby="[^"]*-(label|legend|heading)"/g, "")
    .replace(/ aria-describedby="[^"]*-description"/g, "")
    .replace(/^(\s*<label[^\n]*?) id="[^"]*-label"/gm, "$1")
    // A label is for what its control is called once the control is in the page: a server,
    // which writes the label first, writes the field's id where the caller gave its own.
    .replace(/^(\s*<label#(?:fd3|fc6)-label[^\n]*?) for="[^"]*"/gm, "$1")
    // So are a number field's buttons: a server, which writes them before the input, names the
    // input by the id it makes where the caller gave its own.
    .replace(/^(\s*<button#nf1-(?:down|up)[^\n]*?) aria-controls="[^"]*"/gm, "$1")
    // The tags' hidden inputs after the first are the core's to draw, once the first is in the
    // page: a server sends one for a control that holds two.
    .replace(/^\s*<input[^\n]* name="colors"[^\n]*\n/gm, "")
    // Whether a field has a value is its control's to say, once the control is in the page.
    .replace(/ data-filled/g, "")
    // A tab panel's place is among the panels in the page, as Base UI counts it: a server,
    // which has no page, writes none.
    .replace(/^\s*<[^\n]*role="tabpanel"[^\n]*$/gm, (line) => line.replace(/ data-index="\d+"/, ""))
    // Whether a combobox's button stands alone (its input is in the popup) is known once the
    // page shows no input beside it: a server draws the button as the one beside an input.
    .replace(/^(\s*<button#(?:pl3|cd1)-trigger)[^\n]*$/gm, "$1>")
    // A tree node's place among its siblings is read from the page, and its name is its text
    // part's once that part is in it: a server, which has no page, writes its level alone.
    .replace(/^\s*<[^\n]*role="treeitem"[^\n]*$/gm, (line) =>
      line.replace(/ aria-(?:posinset|setsize)="\d+"| aria-labelledby="[^"]*-text-[^"]*"/g, "")
    )
    // Which messages are in view, and which turn the reader is in, are read from the view: a
    // server, which has none, marks no message.
    .replace(/^\s*<[^\n]*class="chat-line"[^\n]*$/gm, (line) =>
      line.replace(/ data-(?:current|in-view)(?=[ >]|$)/g, "")
    )
    .replace(/\nfocus: .*$/s, "")

function serve(adapter: string) {
  const dist = join(ROOT, "fixtures", adapter, "dist")
  return Bun.serve({
    port: 0,
    async fetch(request) {
      const path = new URL(request.url).pathname
      const file = Bun.file(join(dist, path === "/" ? "index.html" : path))
      return (await file.exists()) ? new Response(file) : new Response("not found", { status: 404 })
    },
  })
}

/** The page as a stylesheet, a test or a tool sees it, without what only a framework writes. */
function serialize(): string {
  // `_hk` is Solid's hydration key, on what a server rendered; `ngh`,
  // `ng-server-context` and `jsaction` are Angular's (the last marks a listener whose events it
  // replays after hydration).
  const SKIP = new Set(["ng-version", "data-testid", "_hk", "ngh", "ng-server-context", "jsaction"])
  const lines: string[] = []
  // A page whose ids are generated: each framework writes its own (`_r_1_`, `v-0`, `kui-3`), so
  // an id is named by where it first stands in the page, and one that is not in the page (a
  // popup a server did not draw) by that.
  const generated = document.querySelector("main")!.hasAttribute("data-generated-ids")
  const names = new Map<string, string>()
  if (generated) {
    for (const each of document.querySelectorAll("main [id], body > [data-kirana-portal] [id]"))
      if (!names.has(each.id)) names.set(each.id, `id-${names.size + 1}`)
  }
  const REFERENCES = new Set([
    "id",
    "for",
    "aria-controls",
    "aria-labelledby",
    "aria-describedby",
    "aria-details",
  ])
  // `within`: what is drawn around the node is inert already. An element says it is inert, not where
  // that is written: on itself, or on a custom element around it, which draws nothing.
  const walk = (node: Node, depth: number, within = false) => {
    if (node.nodeType === Node.TEXT_NODE) {
      // A run of text nodes is one text: how many nodes hold it, and the comments a framework
      // leaves between them, are its own business.
      const inRun = (each: Node | null): each is Node =>
        each?.nodeType === Node.TEXT_NODE || each?.nodeType === Node.COMMENT_NODE
      let before = node.previousSibling
      while (before?.nodeType === Node.COMMENT_NODE) before = before.previousSibling
      if (before?.nodeType === Node.TEXT_NODE) return
      let run = ""
      for (let each: Node | null = node; inRun(each); each = each.nextSibling) {
        if (each.nodeType === Node.TEXT_NODE) run += each.textContent
      }
      const text = run.replace(/\s+/g, " ").trim()
      if (text) lines.push(`${"  ".repeat(depth)}"${text}"`)
      return
    }
    if (!(node instanceof Element) || node.tagName === "SCRIPT") return
    // A custom element holds a component and draws nothing: its parts are the page's.
    if (node.localName.startsWith("kui-")) {
      for (const child of node.childNodes) walk(child, depth, within)
      return
    }
    const inert = node.closest("[inert]") !== null
    const attributes = [...node.attributes]
      // An Angular directive's selector stays on its element (the primitives' `kpdialogtrigger`,
      // lowercased, and on an SVG element as written, `kpQrCodeFrame`; the fixture's own design
      // system's `kuidialog`): how the adapter is written, the one difference an Angular page is
      // allowed. A custom element's part says what it is with the page's own `kui-…`
      // attributes (`kui-part`, `kui-id`), which no other page has: the same prefix, hyphened.
      .filter((each) => !SKIP.has(each.name) && !/^(_ng|kp[a-zA-Z]|kui)/.test(each.name))
      .filter((each) => each.name !== "inert")
      .map((each) => {
        let value = each.value
        if (generated && REFERENCES.has(each.name)) {
          value = value
            .split(/\s+/)
            .filter(Boolean)
            .map((token) => names.get(token) ?? "id-absent")
            .join(" ")
        }
        // An empty `class` or `style` is a framework's leftover, not a difference.
        if ((each.name === "class" || each.name === "style") && value.trim() === "") return ""
        // A class is a list of tokens: the space a server leaves around them is not a difference.
        if (each.name === "class") value = value.trim().replace(/\s+/g, " ")
        if (each.name === "style") {
          value = value
            .split(";")
            // One spelling of a declaration: a server writes `width:40%`, a browser `width: 40%`.
            .map((part) => {
              const colon = part.indexOf(":")
              return colon < 0
                ? part.trim()
                : `${part.slice(0, colon).trim()}: ${part.slice(colon + 1).trim()}`
            })
            .filter(Boolean)
            .sort()
            .join("; ")
        }
        return value === "" ? each.name : `${each.name}="${value}"`
      })
      .concat(inert && !within ? "inert" : "")
      .filter(Boolean)
      .sort()
    // A form control's live state is its properties: whether a framework also wrote the
    // attribute is its own business (Vue writes a text area's `value` as one too).
    if (node instanceof HTMLInputElement || node instanceof HTMLTextAreaElement) {
      for (const name of ["checked", "value"]) {
        const index = attributes.findIndex((each) => each === name || each.startsWith(`${name}=`))
        if (index >= 0) attributes.splice(index, 1)
      }
      if (node instanceof HTMLInputElement && node.checked) attributes.push("checked")
      if (node.value !== "" && node.value !== "on") attributes.push(`value="${node.value}"`)
      attributes.sort()
    }
    const testid = node.getAttribute("data-testid")
    lines.push(
      `${"  ".repeat(depth)}<${node.tagName.toLowerCase()}${testid ? `#${testid}` : ""}${attributes.map((each) => ` ${each}`).join("")}>`
    )
    // A text area's content is its default text, which React rewrites as its value changes and
    // the others leave: what it holds is its `value`, above.
    if (node instanceof HTMLTextAreaElement) return
    for (const child of node.childNodes) walk(child, depth + 1, inert)
  }
  walk(document.querySelector("main")!, 0)
  for (const portal of document.querySelectorAll("body > [data-kirana-portal]")) walk(portal, 0)
  const active = document.activeElement
  lines.push(
    `focus: ${active?.getAttribute("data-testid") ?? active?.getAttribute("id") ?? active?.tagName.toLowerCase()}`
  )
  lines.push(`page scroll: ${document.documentElement.style.overflow || "auto"}`)
  return lines.join("\n")
}

class Failure extends Error {}

function expect(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Failure(message)
}

interface Run {
  page: Page
  /** Waits for motion to end, then records the DOM under `name`. */
  snapshot(name: string): Promise<void>
  id(testid: string): ReturnType<Page["locator"]>
  /** Whether an element with this test id is in the page. */
  present(testid: string): Promise<boolean>
  attribute(testid: string, name: string): Promise<string | null>
  focused(): Promise<string | null>
}

async function settled(page: Page) {
  // A turn of the event loop first: a framework that renders in a task of its own (Angular
  // without zones) has not started yet when the click returns.
  await page.evaluate(() => new Promise((resolve) => setTimeout(resolve, 20)))
  await page.waitForFunction(
    () =>
      document.querySelector("[data-starting-style], [data-ending-style]") === null &&
      document.getAnimations().length === 0,
    undefined,
    { timeout: 5000 }
  )
}

/**
 * Holds the element `target` is before `act`, and asserts it is still in the page and has focus
 * after: a list that draws an entry again replaces its element, which a comparison of the DOM
 * state by state cannot see.
 */
async function keepsItself(target: Locator, act: () => Promise<unknown>) {
  const before = await target.elementHandle()
  await act()
  const [connected, active] = await before!.evaluate((node) => [
    node.isConnected,
    node === document.activeElement,
  ])
  expect(connected, "the element pressed is the same one after, not one drawn again")
  expect(active, "and focus is still on it")
}

// The toolbar section's sets that are one stop for Tab, and which of them is the stop at rest: the
// first that can take focus (a toggle group's toggles in a toolbar are the toolbar's).
const TAB_STOPS: readonly (readonly [ids: readonly string[], expected: string, said: string])[] = [
  [
    ["tg1-left", "tg1-centre", "tg1-justify", "tg1-right"],
    "0 -1 -1 -1",
    "a toggle group is one stop for Tab from the start",
  ],
  [["tg2-kept", "tg2-own"], "0 -1", "a toggle with no value is one of its group's stops"],
  [
    ["tb1-save", "tb1-gone", "tb1-link", "tb1-zoom", "tb1-bold", "tb1-italic", "tb1-pin"],
    "0 -1 -1 -1 -1 -1 -1",
    "a toolbar is one stop for Tab from the start, its toggle group's toggles with it",
  ],
  [
    ["tb2-first", "tb2-cut", "tb2-help", "tb2-mark", "tb2-last"],
    "0 -1 -1 -1 -1",
    "and so is one with a disabled group",
  ],
]

const scenarios: Record<string, (run: Run) => Promise<void>> = {
  async collapsible({ page, snapshot, id, present, attribute }) {
    await snapshot("at rest")
    expect(!(await present("c1-panel")), "a closed panel is not in the page")
    expect((await attribute("c1-trigger", "aria-expanded")) === "false", "closed: aria-expanded")
    expect((await attribute("c1-trigger", "type")) === "button", "a trigger is type=button")

    await id("c1-trigger").click()
    // The first frame of the entrance: in the page, at its starting style or already moving.
    expect(await present("c1-panel"), "an opened panel is in the page at once")
    expect(
      await page.evaluate(() =>
        document
          .getAnimations()
          .some((each) => each instanceof CSSTransition && each.transitionProperty === "height")
      ),
      "the entrance is a CSS transition from the starting style"
    )
    await snapshot("open")
    expect((await attribute("c1-trigger", "aria-expanded")) === "true", "open: aria-expanded")
    expect((await attribute("c1-trigger", "data-panel-open")) === "", "open: data-panel-open")
    expect(
      (await attribute("c1-trigger", "aria-controls")) === (await attribute("c1-panel", "id")),
      "the trigger names its panel"
    )
    const height = await id("c1-panel").evaluate((element) =>
      (element as HTMLElement).style.getPropertyValue("--collapsible-panel-height")
    )
    expect(height === "auto", `an open panel follows its content, got "${height}"`)

    await id("c2-trigger").click()
    await snapshot("nested open")
    expect((await attribute("c1-panel", "data-open")) === "", "the outer panel stays open")
    expect((await attribute("c2-panel", "data-open")) === "", "the nested panel opens on its own")

    await id("c1-trigger").click()
    expect(await present("c1-panel"), "a closing panel stays for its exit")
    await snapshot("closed again")
    expect(!(await present("c1-panel")), "a closed panel leaves the page after its exit")

    // Interrupted: opened and closed before the entrance ends.
    await id("c1-trigger").click()
    await id("c1-trigger").click()
    await snapshot("interrupted")
    expect(!(await present("c1-panel")), "an interrupted entrance still ends closed")
    await id("c1-trigger").click()
    await page.waitForTimeout(40)
    await id("c1-trigger").click()
    await page.waitForTimeout(40)
    await id("c1-trigger").click()
    await snapshot("interrupted twice, open")
    expect((await attribute("c1-panel", "data-open")) === "", "reopened mid-exit ends open")
    await id("c1-trigger").click()
    await settled(page)
  },

  async "collapsible-controlled"({ snapshot, id, present, attribute }) {
    expect(await present("c3-panel"), "a kept panel is in the page while closed")
    expect((await attribute("c3-panel", "hidden")) === "", "a kept, closed panel is hidden")
    expect(await present("c4-panel"), "a panel open from the start is in the page")

    await id("c3-outside").click()
    await snapshot("controlled open from outside")
    expect((await attribute("c3-panel", "hidden")) === null, "opened: not hidden")
    expect((await attribute("c3-panel", "data-open")) === "", "opened from outside")

    await id("c3-trigger").click()
    await snapshot("controlled closed by its trigger")
    expect(
      (await attribute("c3-panel", "hidden")) === "",
      "closed again: hidden, still in the page"
    )

    await id("c4-trigger").click({ force: true })
    await snapshot("disabled")
    expect(
      (await attribute("c4-panel", "data-open")) === "",
      "a disabled collapsible does not toggle"
    )
    expect((await attribute("c4-trigger", "disabled")) === "", "a disabled trigger is disabled")
  },

  // The form controls: a box with a hidden native input inside it, which a form and a label reach.
  async controls({ page, snapshot, id, attribute, focused }) {
    const form = (name: string) =>
      page.evaluate(
        (field) =>
          new FormData(document.querySelector<HTMLFormElement>('[data-testid="f1-form"]')!).getAll(
            field
          ),
        name
      )
    await snapshot("at rest")
    expect((await attribute("x1", "role")) === "checkbox", "role=checkbox")
    expect((await attribute("x1", "aria-checked")) === "false", "unchecked: aria-checked")
    expect((await attribute("x1", "data-unchecked")) === "", "unchecked: data-unchecked")
    expect((await attribute("x1", "tabindex")) === "0", "the box takes focus")
    expect((await id("x1").locator(".mark").count()) === 0, "no mark while unchecked")
    expect((await form("terms")).length === 0, "an unchecked box is not submitted")

    await id("x1").click()
    await snapshot("checkbox checked by a press")
    expect((await attribute("x1", "aria-checked")) === "true", "checked: aria-checked")
    expect((await attribute("x1", "data-checked")) === "", "checked: data-checked")
    expect((await id("x1").locator(".mark").count()) === 1, "the mark is in the page")
    expect((await form("terms")).join() === "on", "a checked box is submitted as `on`")

    await id("x1-label").click({ position: { x: 40, y: 8 } })
    await snapshot("checkbox unchecked through its label")
    expect((await attribute("x1", "aria-checked")) === "false", "a press on the label toggles once")

    await id("x1").focus()
    await page.keyboard.press("Space")
    expect((await attribute("x1", "aria-checked")) === "true", "Space checks")
    await page.keyboard.press("Enter")
    expect((await attribute("x1", "aria-checked")) === "true", "Enter does nothing")
    await page.keyboard.press("Space")
    await snapshot("checkbox toggled by Space")
    expect((await attribute("x1", "aria-checked")) === "false", "Space unchecks")

    expect((await attribute("x2", "aria-disabled")) === "true", "a disabled box says so")
    await id("x2").click({ force: true })
    expect((await attribute("x2", "aria-checked")) === "true", "a disabled box does not toggle")
    expect(
      (await attribute("x3", "aria-checked")) === "mixed",
      "indeterminate is aria-checked=mixed"
    )
    expect((await attribute("x3", "data-indeterminate")) === "", "and data-indeterminate")
    expect((await attribute("x3", "data-checked")) === null, "neither checked")
    expect((await attribute("x3", "data-unchecked")) === null, "nor unchecked")
    expect(
      await id("x3")
        .locator("input")
        .evaluate((input) => (input as HTMLInputElement).indeterminate),
      "the native input is indeterminate too"
    )

    expect((await attribute("w1", "role")) === "switch", "role=switch")
    await id("w1").click()
    await snapshot("switch on")
    expect((await id("w1-output").textContent()) === "on", "the caller hears the switch")
    expect((await attribute("w1", "aria-checked")) === "true", "on: aria-checked")
    expect((await form("alerts")).join() === "on", "an on switch is submitted")
    await id("w1-label").click()
    await snapshot("switch off through a label that names it")
    expect((await id("w1-output").textContent()) === "off", "`<label for>` reaches the switch")

    expect((await attribute("r1", "role")) === "radiogroup", "role=radiogroup")
    expect((await attribute("r1-pro", "aria-checked")) === "true", "the default value is chosen")
    expect((await attribute("r1-pro", "tabindex")) === "0", "the chosen item is the tab stop")
    expect((await attribute("r1-free", "tabindex")) === "-1", "the others are not")
    expect((await form("plan")).join() === "pro", "the chosen value is submitted")
    await id("r1-pro").focus()
    await page.keyboard.press("ArrowDown")
    expect((await focused()) === "r1-max", "ArrowDown skips a disabled item")
    expect((await attribute("r1-max", "aria-checked")) === "true", "and chooses as it moves")
    await page.keyboard.press("ArrowDown")
    expect((await focused()) === "r1-free", "and wraps to the first")
    await page.keyboard.press("ArrowLeft")
    expect((await focused()) === "r1-max", "ArrowLeft goes back")
    await snapshot("radio moved by arrows")
    expect((await form("plan")).join() === "max", "one value is submitted")
    expect((await id("r1").locator(".dot").count()) === 1, "one mark is in the page")
    await id("r1-team").click({ force: true })
    expect(
      (await attribute("r1-team", "aria-checked")) === "false",
      "a disabled item is not chosen"
    )
    await id("r1-pro").click()
    await snapshot("radio chosen by a press")
    expect((await form("plan")).join() === "pro", "a press chooses")
    await id("r1-label").click()
    await snapshot("radio chosen through a label that names its item")
    expect((await form("plan")).join() === "free", "`<label for>` reaches an item's radio")
    expect((await attribute("r1-free", "aria-checked")) === "true", "and the item is chosen")

    // A form's reset reaches each control as it reaches a native one: back to where it began,
    // whether the control holds its value (the box, the group) or its caller does (the switch).
    await id("x1").click()
    await id("w1").click()
    await id("r1-free").click()
    expect((await form("terms")).join() === "on", "before the reset: the box is checked")
    expect((await form("plan")).join() === "free", "before the reset: another plan")
    await id("f1-reset").click()
    await snapshot("after the form's reset")
    expect((await attribute("x1", "aria-checked")) === "false", "reset: the box is unchecked")
    expect((await form("terms")).length === 0, "reset: and not submitted")
    expect((await id("w1-output").textContent()) === "off", "reset: the switch's caller hears it")
    expect((await attribute("w1", "aria-checked")) === "false", "reset: the switch is off")
    expect((await form("alerts")).length === 0, "reset: and not submitted")
    expect((await attribute("r1-pro", "aria-checked")) === "true", "reset: the first plan again")
    expect((await attribute("r1-free", "aria-checked")) === "false", "reset: and only that one")
    expect((await form("plan")).join() === "pro", "reset: the form submits it")
    expect((await attribute("r1-pro", "tabindex")) === "0", "reset: it is the tab stop again")
    // The native inputs and the controls still agree: a press after a reset is heard.
    await id("x1").click()
    expect((await attribute("x1", "aria-checked")) === "true", "a press after a reset checks")
    expect((await form("terms")).join() === "on", "and is submitted")
    await id("w1").click()
    await id("r1-max").click()
    await snapshot("pressed after the reset")
    expect((await id("w1-output").textContent()) === "on", "the switch too")
    expect((await form("plan")).join() === "max", "and the group")
    await id("f1-reset").click()
    await snapshot("after a second reset")
    expect((await form("terms")).length === 0, "a second reset: the box")
    expect((await form("alerts")).length === 0, "a second reset: the switch")
    expect((await form("plan")).join() === "pro", "a second reset: the group")
  },

  async tabs({ page, snapshot, id, present, attribute, focused }) {
    await snapshot("at rest")
    expect((await attribute("t1-list", "role")) === "tablist", "role=tablist")
    expect((await attribute("t1-account", "role")) === "tab", "role=tab")
    expect((await attribute("t1-account", "aria-selected")) === "true", "the default tab is active")
    expect((await attribute("t1-account", "data-active")) === "", "active: data-active")
    expect((await attribute("t1-account", "tabindex")) === "0", "the active tab is the tab stop")
    expect((await attribute("t1-password", "tabindex")) === "-1", "the others are not")
    expect(
      (await attribute("t1-account", "aria-controls")) ===
        (await attribute("t1-panel-account", "id")),
      "the active tab names its panel"
    )
    expect(
      (await attribute("t1-panel-account", "aria-labelledby")) ===
        (await attribute("t1-account", "id")),
      "the panel is labelled by its tab"
    )
    expect(!(await present("t1-panel-password")), "an inactive panel is not in the page")
    const mark = () =>
      page.evaluate(() => {
        const element = document.querySelector<HTMLElement>('[data-testid="t1-mark"]')!
        const active = document.querySelector(
          '[data-testid="t1"] > [role="tablist"] > [data-active]'
        )!
        return {
          width: element.style.getPropertyValue("--active-tab-width"),
          tab: `${active.getBoundingClientRect().width}px`,
        }
      })
    expect((await mark()).width === (await mark()).tab, "the mark carries the active tab's width")

    await id("t1-password").click()
    await snapshot("another tab chosen by a press")
    expect((await attribute("t1-password", "aria-selected")) === "true", "a press activates")
    expect(await present("t1-panel-password"), "its panel is in the page")
    expect(!(await present("t1-panel-account")), "the other panel left it")
    expect(
      (await attribute("t1", "data-activation-direction")) === "right",
      "it came from the right"
    )
    expect((await mark()).width === (await mark()).tab, "the mark follows the active tab")

    await page.keyboard.press("ArrowRight")
    expect((await focused()) === "t1-team", "ArrowRight skips a disabled tab")
    expect(
      (await attribute("t1-password", "aria-selected")) === "true",
      "focus alone does not activate"
    )
    expect((await attribute("t1-team", "tabindex")) === "0", "the focused tab is the tab stop")
    await page.keyboard.press("ArrowRight")
    expect((await focused()) === "t1-account", "and wraps to the first")
    await page.keyboard.press("End")
    expect((await focused()) === "t1-team", "End goes to the last")
    await page.keyboard.press("Home")
    expect((await focused()) === "t1-account", "Home goes to the first")
    await page.keyboard.press("ArrowDown")
    expect((await focused()) === "t1-account", "a horizontal list ignores up and down")
    await page.keyboard.press("Enter")
    await snapshot("a tab chosen by the keyboard")
    expect((await attribute("t1-account", "aria-selected")) === "true", "Enter activates")
    expect((await attribute("t1", "data-activation-direction")) === "left", "it came from the left")

    // The same component inside itself: each list moves among its own tabs.
    await id("t2-two").click()
    await snapshot("a nested tab chosen")
    expect((await attribute("t2-two", "aria-selected")) === "true", "the inner tabs change")
    expect((await attribute("t1-account", "aria-selected")) === "true", "the outer tabs do not")
    await page.keyboard.press("ArrowRight")
    expect((await focused()) === "t2-one", "the arrows stay within the inner list")
  },

  async accordion({ page, snapshot, id, present, attribute, focused }) {
    await snapshot("at rest")
    expect(!(await present("a1-one-panel")), "a closed panel is not in the page")
    expect(
      (await attribute("a1-one-trigger", "aria-expanded")) === "false",
      "closed: aria-expanded"
    )
    expect(await present("a2-x-panel"), "a default value opens its item")

    await id("a1-one-trigger").click()
    await snapshot("one open")
    expect((await attribute("a1-one", "data-open")) === "", "the item is open")
    expect((await attribute("a1-one-panel", "role")) === "region", "the panel is a region")
    expect(
      (await attribute("a1-one-panel", "aria-labelledby")) ===
        (await attribute("a1-one-trigger", "id")),
      "labelled by its trigger"
    )
    expect(
      (await id("a1-one-panel").evaluate((element) =>
        (element as HTMLElement).style.getPropertyValue("--accordion-panel-height")
      )) === "auto",
      "an open panel follows its content"
    )

    await id("a1-two-trigger").click()
    await snapshot("another open, the first closed")
    expect(await present("a1-two-panel"), "the second opens")
    expect(!(await present("a1-one-panel")), "opening one closes the other")

    await page.keyboard.press("ArrowDown")
    expect((await focused()) === "a1-four-trigger", "ArrowDown skips a disabled item")
    await page.keyboard.press("ArrowDown")
    expect((await focused()) === "a1-one-trigger", "and wraps to the first")
    await page.keyboard.press("End")
    expect((await focused()) === "a1-four-trigger", "End goes to the last")
    await page.keyboard.press("ArrowUp")
    expect((await focused()) === "a1-two-trigger", "ArrowUp goes back")
    await page.keyboard.press("Enter")
    await snapshot("closed by the keyboard")
    expect(!(await present("a1-two-panel")), "an open item closes again")
    await id("a1-three-trigger").click({ force: true })
    expect(!(await present("a1-three-panel")), "a disabled item does not open")

    await id("a2-y-trigger").click()
    await snapshot("several open")
    expect(await present("a2-x-panel"), "with `multiple`, the first stays open")
    expect(await present("a2-y-panel"), "beside the second")
  },

  async "hover-handles"({ page, snapshot, id, present }) {
    const told = (testid: string, wanted: string) =>
      page.waitForFunction(
        ([from, text]) => document.querySelector(`[data-testid="${from}"]`)?.textContent === text,
        [testid, wanted] as const
      )
    await id("tt9-move").click()
    await told("tt9-state", "open")
    await snapshot("a tooltip opened by its handle")
    expect(
      (await id("tt9-trigger").getAttribute("aria-describedby")) !== null,
      "it describes its trigger"
    )
    // The pointer moving elsewhere is not leaving it; coming to it and leaving is.
    await page.mouse.move(5, 5)
    await page.mouse.move(40, 30)
    await snapshot("the pointer moved elsewhere")
    expect(await present("tt9-popup"), "the pointer moving elsewhere leaves it open")
    await id("tt9-trigger").hover()
    await page.mouse.move(5, 5)
    await told("tt9-state", "closed")
    await snapshot("closed by the pointer, which its handle follows")

    await id("hc9-move").click()
    await told("hc9-state", "open")
    await snapshot("a hover card opened by its handle")
    await page.keyboard.press("Escape")
    await told("hc9-state", "closed")
    await snapshot("closed by Escape")
  },

  async simple({ page, snapshot, id, present, attribute, focused }) {
    await snapshot("at rest")
    expect((await attribute("b1", "type")) === "button", "a button is never a submit by accident")
    await id("b1").click()
    // What the caller draws from its own state arrives in its framework's time.
    await settled(page)
    expect((await id("b1").textContent())?.trim() === "Count 1", "a press reaches the caller")

    expect((await attribute("b2", "disabled")) === null, "kept in the tab order: not `disabled`")
    expect((await attribute("b2", "aria-disabled")) === "true", "but said to be disabled")
    expect((await attribute("b2", "data-disabled")) === "", "and marked for a style")
    await id("b2").focus()
    expect((await focused()) === "b2", "it takes focus")

    expect((await attribute("b3", "role")) === "button", "another element is given the role")
    expect((await attribute("b3", "tabindex")) === "0", "and a place in the tab order")
    await id("b3").focus()
    await page.keyboard.press("Enter")
    await settled(page)
    expect((await id("b1").textContent())?.trim() === "Count 2", "Enter presses it")
    await page.keyboard.press("Space")
    await settled(page)
    expect((await id("b1").textContent())?.trim() === "Count 3", "Space presses it")

    // A button drawn as a link that navigates stays a link: no role, no tab stop of its own, no
    // keys of the part's. The server's page is compared with this one at rest, so it says so too.
    expect((await attribute("bl1", "role")) === null, "a link button is given no button role")
    expect((await attribute("bl1", "tabindex")) === null, "nor a tab stop: a link has its own")
    expect((await attribute("bl1", "href")) === "#bl1-docs", "and stays a link")
    await id("bl1").focus()
    await page.keyboard.press("Enter")
    await settled(page)
    expect((await id("b1").textContent())?.trim() === "Count 4", "Enter follows the link once")
    // Space is the page's on a link: it scrolls, and is put back for what follows.
    const scrolled = await page.evaluate(() => window.scrollY)
    await page.keyboard.press("Space")
    await settled(page)
    expect((await id("b1").textContent())?.trim() === "Count 4", "and Space does not press it")
    await page.evaluate((top) => window.scrollTo(0, top), scrolled)

    // The part's `type="button"` is a default: a caller's own type wins.
    expect((await attribute("b4", "type")) === "submit", "a caller's `type` wins over the part's")
    await id("b4").click()
    await settled(page)
    expect((await id("b4").textContent())?.trim() === "Sent 1", "a submit button submits its form")

    expect((await attribute("g1", "aria-pressed")) === "false", "a toggle starts off")
    await id("g1").click()
    await snapshot("buttons pressed")
    expect((await attribute("g1", "aria-pressed")) === "true", "a press turns it on")
    expect((await attribute("g1", "data-pressed")) === "", "pressed: data-pressed")

    expect((await attribute("sp1", "role")) === "separator", "role=separator")
    expect((await attribute("sp1", "aria-orientation")) === "horizontal", "horizontal by default")
    expect((await attribute("sp2", "data-orientation")) === "vertical", "or vertical")

    const width = (testid: string) =>
      id(testid).evaluate((element) => (element as HTMLElement).style.width)
    // A variable on the root, read where it is inherited.
    const variable = (testid: string, name: string) =>
      id(testid).evaluate((element, read) => getComputedStyle(element).getPropertyValue(read), name)
    expect((await attribute("pr1", "role")) === "progressbar", "role=progressbar")
    expect((await attribute("pr1", "aria-valuenow")) === "40", "the value")
    expect((await attribute("pr1", "aria-valuetext")) === "40%", "as it is written")
    expect((await attribute("pr1", "aria-labelledby")) === "pr1-label", "named by its label")
    expect((await attribute("pr1", "data-progressing")) === "", "under way")
    expect((await width("pr1-fill")) === "40%", "the filled part is the value's share")
    expect((await id("pr1-value").textContent()) === "40%", "the value is written")
    expect(
      (await variable("pr1-fill", "--progress-value")) === "0.4",
      "and its share is a variable every part inherits"
    )
    expect((await attribute("pr2", "aria-valuenow")) === null, "not known: no value")
    expect((await attribute("pr2", "data-indeterminate")) === "", "and said so")
    expect((await width("pr2-fill")) === "", "with no width of its own")
    expect((await variable("pr2", "--progress-value")) === "", "and no share")
    await id("pr1-more").click()
    await snapshot("progress complete")
    expect((await attribute("pr1", "data-complete")) === "", "at the end of the range: complete")
    expect((await width("pr1-fill")) === "100%", "the filled part follows")
    expect((await variable("pr1", "--progress-value")) === "1", "and so does its share")

    expect((await attribute("m1", "role")) === "meter", "role=meter")
    expect((await attribute("m1", "aria-valuenow")) === "30", "a meter's value")
    expect((await width("m1-fill")) === "50%", "its share of its own range")
    expect((await variable("m1-fill", "--meter-value")) === "0.5", "a variable on a meter too")
    expect((await id("m1-value").textContent()) === "50%", "written as a share")
    expect((await attribute("m1", "data-progressing")) === null, "a meter is not a task")

    expect(await present("av1-fallback"), "with no picture, the stand-in shows")
    expect(
      (await attribute("av1", "data-image-loading-status")) === "idle",
      "the root says there is no picture to load"
    )
    expect((await id("av1-status").textContent()) === "none", "and nothing is told of it yet")
    // A picture kept in the page is there, unheard, before it loads; a stand-in that waits
    // is not drawn at first, by a server either.
    expect(await present("av3-image"), "a kept picture is in the page from the start")
    expect((await attribute("av3-image", "aria-hidden")) === "true", "unheard until it loads")
    expect(!(await present("av3-fallback")), "a stand-in with a delay waits")
    await id("av-load").click()
    await id("av1-image").waitFor({ state: "attached", timeout: 3000 })
    // The kept picture, and the one drawn once it has loaded; never the one that cannot.
    await page.waitForFunction(
      () =>
        document.querySelectorAll('[data-testid^="av"] img:not([aria-hidden])').length === 2 &&
        document.querySelector('[data-testid="av2"]')?.getAttribute("data-image-loading-status") ===
          "error"
    )
    await snapshot("pictures loaded")
    expect(!(await present("av1-fallback")), "a loaded picture replaces its stand-in")
    expect(!(await present("av2-image")), "a picture that cannot load is never drawn")
    expect(await present("av2-fallback"), "its stand-in stays")
    expect(
      (await attribute("av1", "data-image-loading-status")) === "loaded" &&
        (await attribute("av2", "data-image-loading-status")) === "error",
      "each root says how its picture went"
    )
    expect(
      (await id("av1-status").textContent()) === "loaded",
      "the image's callback hears it, as Base UI's onLoadingStatusChange"
    )
    expect(
      (await attribute("av3", "data-image-loading-status")) === "loaded" &&
        (await attribute("av3-image", "src")) !== null,
      "a kept picture follows its own address"
    )
    expect(!(await present("av3-fallback")), "a picture that loads first never shows the stand-in")

    await id("ad1-trigger").click()
    await snapshot("alert dialog open")
    expect((await attribute("ad1-popup", "role")) === "alertdialog", "role=alertdialog")
    expect((await focused()) === "ad1-cancel", "focus moves in")
    await page.mouse.click(5, 5)
    await page.waitForTimeout(200)
    expect(await present("ad1-popup"), "a press outside does not dismiss an alert dialog")
    await id("ad1-cancel").click()
    await snapshot("alert dialog answered")
    expect(!(await present("ad1-popup")), "its own button closes it")
    expect((await focused()) === "ad1-trigger", "focus returns to the trigger")
  },

  async direction({ page, snapshot, id, present, attribute, focused }) {
    // How far the popup's edge is from its trigger's, on the side the text starts from.
    const edges = () =>
      page.evaluate(() => {
        const box = (testid: string) =>
          document.querySelector(`[data-testid="${testid}"]`)!.getBoundingClientRect()
        const trigger = box("dp1-trigger")
        const popup = box("dp1-positioner")
        return {
          left: Math.round(popup.left - trigger.left),
          right: Math.round(popup.right - trigger.right),
        }
      })
    const centred = () =>
      id("ds1-thumb").evaluate((element) =>
        (element as HTMLElement).style.getPropertyValue("translate")
      )
    await snapshot("right to left")
    expect((await attribute("dir-box", "dir")) === "rtl", "the page says right to left")
    expect((await centred()) === "50% -50%", "the thumb is centred the other way")
    await id("dt1-one").focus()
    await page.keyboard.press("ArrowLeft")
    expect((await focused()) === "dt1-two", "ArrowLeft: the next tab")
    await page.keyboard.press("ArrowRight")
    expect((await focused()) === "dt1-one", "ArrowRight: the tab before")
    await id("ds1-thumb").focus()
    await page.keyboard.press("ArrowLeft")
    expect((await attribute("ds1-thumb", "aria-valuenow")) === "41", "ArrowLeft: a step up")
    await page.keyboard.press("ArrowRight")
    expect((await attribute("ds1-thumb", "aria-valuenow")) === "40", "ArrowRight: a step down")

    await id("dp1-trigger").click()
    await page.waitForFunction(() =>
      document
        .querySelector<HTMLElement>('[data-testid="dp1-positioner"]')
        ?.style.transform.startsWith("translate")
    )
    await snapshot("a popup right to left")
    expect(
      (await attribute("dp1-positioner", "dir")) === "rtl",
      "a popup moved to the end of the page keeps its direction"
    )
    expect((await edges()).right === 0, "and starts at its trigger's right edge")
    await page.keyboard.press("Escape")
    await page.waitForFunction(() => !document.querySelector('[data-testid="dp1-popup"]'))
    expect(!(await present("dp1-popup")), "it closes")

    await id("dd1-open").click()
    await id("dd1-popup").waitFor({ state: "attached", timeout: 3000 })
    await snapshot("a dialog opened by its state, right to left")
    expect(
      (await attribute("dd1-popup", "dir")) === "rtl",
      "a dialog with no trigger takes its provider's direction into the portal"
    )
    await page.keyboard.press("Escape")
    await page.waitForFunction(() => !document.querySelector('[data-testid="dd1-popup"]'))

    await id("dir-turn").click()
    await snapshot("turned left to right")
    expect((await attribute("dir-box", "dir")) === "ltr", "the page turned")
    expect((await centred()) === "-50% -50%", "the thumb follows the provider")
    await id("dt1-one").focus()
    await page.keyboard.press("ArrowRight")
    expect((await focused()) === "dt1-two", "ArrowRight: the next tab")
    await id("ds1-thumb").focus()
    await page.keyboard.press("ArrowRight")
    expect((await attribute("ds1-thumb", "aria-valuenow")) === "41", "ArrowRight: a step up")
    await id("dp1-trigger").click()
    await page.waitForFunction(() =>
      document
        .querySelector<HTMLElement>('[data-testid="dp1-positioner"]')
        ?.style.transform.startsWith("translate")
    )
    expect(
      (await attribute("dp1-positioner", "dir")) === null,
      "nothing is written where the page's direction already reaches"
    )
    expect((await edges()).left === 0, "and it starts at its trigger's left edge")
    await page.keyboard.press("Escape")
    await page.waitForFunction(() => !document.querySelector('[data-testid="dp1-popup"]'))
    await id("dd1-open").click()
    await id("dd1-popup").waitFor({ state: "attached", timeout: 3000 })
    expect((await attribute("dd1-popup", "dir")) === null, "nor on a dialog where it agrees")
  },

  async slider({ page, snapshot, id, attribute, focused }) {
    const inline = (testid: string, name: string) =>
      id(testid).evaluate(
        (element, property) => (element as HTMLElement).style.getPropertyValue(property),
        name
      )
    const submitted = (testid: string) =>
      id(testid).evaluate((element) => element.querySelector("input")?.value)
    const at = async (testid: string, share: number) => {
      const box = (await id(testid).boundingBox())!
      return [box.x + box.width * share, box.y + box.height / 2] as const
    }
    await snapshot("at rest")
    expect((await attribute("sl1", "role")) === "group", "the root groups the parts")
    expect((await attribute("sl1-thumb", "role")) === "slider", "the thumb is the slider")
    expect((await attribute("sl1-thumb", "aria-valuenow")) === "40", "its value")
    expect((await attribute("sl1-thumb", "aria-valuemin")) === "0", "its range starts at 0")
    expect((await attribute("sl1-thumb", "aria-valuemax")) === "100", "and ends at 100")
    expect((await attribute("sl1-thumb", "aria-orientation")) === "horizontal", "horizontal")
    expect((await attribute("sl1-thumb", "tabindex")) === "0", "in the tab order")
    expect((await inline("sl1-thumb", "inset-inline-start")) === "40%", "placed by its value")
    expect((await inline("sl1-fill", "width")) === "40%", "the filled part reaches it")
    expect((await id("sl1-value").textContent())?.trim() === "40", "the value is written")
    expect((await submitted("sl1-thumb")) === "40", "a form reads it")

    await id("sl1-thumb").focus()
    await page.keyboard.press("ArrowRight")
    expect((await attribute("sl1-thumb", "aria-valuenow")) === "41", "ArrowRight: a step up")
    await page.keyboard.press("Shift+ArrowRight")
    expect((await attribute("sl1-thumb", "aria-valuenow")) === "51", "with Shift: a large step")
    await page.keyboard.press("PageDown")
    expect((await attribute("sl1-thumb", "aria-valuenow")) === "41", "Page Down: a large step down")
    await page.keyboard.press("ArrowDown")
    expect((await attribute("sl1-thumb", "aria-valuenow")) === "40", "ArrowDown: a step down")
    await page.keyboard.press("Home")
    expect((await attribute("sl1-thumb", "aria-valuenow")) === "0", "Home: the start")
    await page.keyboard.press("ArrowLeft")
    expect((await attribute("sl1-thumb", "aria-valuenow")) === "0", "and no further")
    await page.keyboard.press("End")
    await snapshot("moved by the keyboard")
    expect((await attribute("sl1-thumb", "aria-valuenow")) === "100", "End: the end")
    expect((await submitted("sl1-thumb")) === "100", "the form's value follows")

    await page.mouse.move(...(await at("sl1-control", 0.25)))
    await page.mouse.down()
    await snapshot("held by a pointer")
    expect(
      (await attribute("sl1-thumb", "aria-valuenow")) === "25",
      "a press on the track moves it"
    )
    expect((await attribute("sl1", "data-dragging")) === "", "held: data-dragging")
    expect((await focused()) === "sl1-thumb", "the thumb has focus")
    await page.mouse.move(...(await at("sl1-control", 0.6)))
    expect((await attribute("sl1-thumb", "aria-valuenow")) === "60", "and it follows the pointer")
    await page.mouse.up()
    await snapshot("let go")
    expect((await attribute("sl1", "data-dragging")) === null, "let go: no data-dragging")

    expect((await id("sl2-value").textContent())?.trim() === "20 – 80", "a range is written whole")
    expect((await inline("sl2-fill", "inset-inline-start")) === "20%", "filled from the first")
    expect((await inline("sl2-fill", "width")) === "60%", "to the last")
    expect((await attribute("sl2-to", "data-index")) === "1", "each thumb says which it is")
    await page.mouse.move(...(await at("sl2-control", 0.72)))
    await page.mouse.down()
    await page.mouse.up()
    await settled(page)
    expect((await id("sl2-output").textContent())?.trim() === "20,70", "the nearest thumb, by step")
    expect((await focused()) === "sl2-to", "and it has focus")
    await id("sl2-from").focus()
    await page.keyboard.press("End")
    await snapshot("a range moved")
    expect((await id("sl2-output").textContent())?.trim() === "70,70", "a thumb stops at the next")

    expect((await attribute("sl3-thumb", "aria-orientation")) === "vertical", "vertical")
    expect((await attribute("sl3-thumb", "aria-disabled")) === "true", "disabled is said")
    expect((await attribute("sl3-thumb", "tabindex")) === "-1", "and out of the tab order")
    expect((await inline("sl3-thumb", "bottom")) === "30%", "placed from the bottom")
    expect((await inline("sl3-fill", "height")) === "30%", "filled from the bottom")
    await id("sl3-control").click({ position: { x: 10, y: 10 }, force: true })
    expect((await attribute("sl3-thumb", "aria-valuenow")) === "30", "a disabled slider stays")

    // Thumbs that are given no index: each is the value at its place among them.
    const places = async () => {
      const said: string[] = []
      for (const name of ["low", "middle", "high"]) {
        if (!(await id(`sl5-${name}`).count())) continue
        said.push(
          `${name}:${await attribute(`sl5-${name}`, "data-index")}=${await attribute(`sl5-${name}`, "aria-valuenow")}`
        )
      }
      return said.join(" ")
    }
    expect(
      (await places()) === "low:0=20 middle:1=50 high:2=80",
      `thumbs with no index take their places in the order they are written (${await places()})`
    )
    expect((await inline("sl5-high", "inset-inline-start")) === "80%", "and lie at their values")
    await id("sl5-toggle").click()
    await id("sl5-low").waitFor({ state: "detached" })
    await settled(page)
    await snapshot("a thumb taken away")
    expect(
      (await places()) === "middle:0=20 high:1=50",
      `the thumbs after one that leaves move up a place (${await places()})`
    )
    await id("sl5-high").focus()
    await page.keyboard.press("ArrowRight")
    expect((await places()) === "middle:0=20 high:1=51", "and each moves the value it now is")
    await id("sl5-toggle").click()
    await id("sl5-low").waitFor()
    await settled(page)
    await snapshot("and put back")
    expect(
      (await places()) === "low:0=20 middle:1=51 high:2=80",
      `one that is added before them takes its place there (${await places()})`
    )
  },

  async field({ page, snapshot, id, present, attribute, focused }) {
    const text = async (testid: string) => (await id(testid).textContent())?.trim()
    await snapshot("at rest")
    expect((await attribute("fd1-label", "for")) === "fd1-control", "the label names the control")
    expect((await attribute("fd1-control", "id")) === "fd1-control", "by its id")
    expect((await attribute("fd1-control", "name")) === "email", "the field names it in the form")
    expect(
      (await attribute("fd1-control", "aria-describedby")) === "fd1-description",
      "the description is said with it"
    )
    expect((await attribute("fs1", "aria-labelledby")) === "fs1-legend", "a legend names its group")
    expect((await attribute("f1", "novalidate")) === "", "the browser's own bubbles are off")
    expect((await text("fd1-validity")) === "unchecked", "nothing is checked yet")

    await id("fd1-label").click()
    expect((await focused()) === "fd1-control", "a press on the label reaches the control")
    expect((await attribute("fd1", "data-focused")) === "", "focused: on every part")
    await page.keyboard.type("a")
    expect((await attribute("fd1", "data-dirty")) === "", "changed: dirty")
    expect((await attribute("fd1-label", "data-filled")) === "", "and filled")
    expect((await attribute("fd1", "data-invalid")) === null, "not checked as it is typed")
    await page.keyboard.press("Tab")
    await snapshot("touched")
    expect((await attribute("fd1", "data-touched")) === "", "left: touched")
    expect((await attribute("fd1", "data-focused")) === null, "and no longer focused")

    await id("f1-submit").click()
    await id("fd1-error").waitFor({ state: "attached", timeout: 3000 })
    await snapshot("invalid on submit")
    expect((await attribute("fd1", "data-invalid")) === "", "a submit checks the field")
    expect((await attribute("fd1-control", "aria-invalid")) === "true", "and says it is wrong")
    expect(((await text("fd1-error")) ?? "") !== "", "with the browser's message")
    expect(
      (await attribute("fd1-control", "aria-describedby")) === "fd1-description fd1-error",
      "which is said with the control"
    )
    expect((await text("fd1-validity")) === "invalid", "the validity is the caller's to draw")
    expect((await focused()) === "fd1-control", "focus goes to the first invalid control")
    expect((await text("f1-sent")) === "", "and nothing is sent")

    await page.keyboard.type("@b.co")
    await id("fd1-error").waitFor({ state: "detached", timeout: 3000 })
    await snapshot("put right")
    expect(
      (await attribute("fd1", "data-valid")) === "",
      "found wrong, it is checked as it changes"
    )
    expect(!(await present("fd1-error")), "and the message leaves")

    await id("fd2-control").focus()
    await page.keyboard.type("admin")
    expect(!(await present("fd2-error")), "checked on blur: not while typing")
    await page.keyboard.press("Tab")
    await id("fd2-error").waitFor({ state: "attached", timeout: 3000 })
    await snapshot("the field's own check")
    expect((await text("fd2-error")) === "Taken", "the field's own message")
    await id("fd2-control").fill("someone")
    await id("fd2-error").waitFor({ state: "detached", timeout: 3000 })

    await id("f1-submit").click()
    await settled(page)
    expect(
      (await text("f1-sent")) === '{"email":"a@b.co","user":"someone"}',
      "all valid: the values are the caller's"
    )

    await id("f1-reject").click()
    await id("fd2-error").waitFor({ state: "attached", timeout: 3000 })
    await snapshot("rejected from outside")
    expect((await text("fd2-error")) === "Reserved", "an error from outside shows on its field")
    expect((await attribute("fd2", "data-invalid")) === "", "which is invalid")
    await id("fd2-control").focus()
    await page.keyboard.type("1")
    await id("fd2-error").waitFor({ state: "detached", timeout: 3000 })
    expect((await attribute("fd2", "data-invalid")) === null, "until its value changes")

    expect((await attribute("fd3-control", "id")) === "fd3-own", "a control keeps its own id")
    expect((await attribute("fd3-label", "for")) === "fd3-own", "which its label is for")
    await id("fd3-label").click()
    expect((await focused()) === "fd3-control", "and a press on the label reaches it")
    await page.keyboard.press("Tab")
    await id("fd3-missing").waitFor({ state: "attached", timeout: 3000 })
    await snapshot("two messages")
    expect((await attribute("fd3-error", "id")) === "fd3-error", "each message has an id")
    expect(
      (await attribute("fd3-missing", "id")) === "fd3-error-valueMissing",
      "of its own, by what it shows"
    )
    expect(
      (await attribute("fd3-control", "aria-describedby")) === "fd3-error fd3-error-valueMissing",
      "and the control names both, in the page's order"
    )
  },

  // The controls that are not native ones, each inside a field of a form.
  async "field-handles"({ page, snapshot, id, focused }) {
    const told = (testid: string, wanted: string) =>
      page.waitForFunction(
        ([from, text]) => document.querySelector(`[data-testid="${from}"]`)?.textContent === text,
        [testid, wanted] as const
      )
    await id("fd9-move").click()
    await told("fd9-state", "false, 1, false")
    await snapshot("a field checked by its handle")
    await id("fm9-move").click()
    await told("fm9-state", "false, email city, false")
    await snapshot("a form checked by its handle")
    expect((await focused()) === "fm9-move", "focus stays where it was")
    await id("fd9-email-control").fill("a")
    await told("fd9-state", "true, 0, true")
    await told("fm9-state", "false, city, true")
    await id("fd9-city-control").fill("b")
    await told("fm9-state", "true, none, true")
    await snapshot("both put right by a person, which the handles follow")
  },

  async "field-controls"({ page, snapshot, id, present, attribute, focused }) {
    const text = async (testid: string) => (await id(testid).textContent())?.trim()
    const input = (testid: string, name: string) =>
      id(testid).evaluate(
        (element, wanted) => element.querySelector("input")?.getAttribute(wanted) ?? null,
        name
      )
    await snapshot("at rest")
    expect((await input("fc1-box", "name")) === "terms", "a box takes its field's name")
    expect((await input("fc1-box", "id")) === "fc1-control", "and the id its label is for")
    expect((await input("fc1-box", "required")) === null, "its hidden input is never required")
    expect((await attribute("fc1-box", "aria-labelledby")) === "fc1-label", "named by the label")
    expect((await attribute("fc2-group", "aria-labelledby")) === "fc2-label", "a group too")
    expect((await input("fc2-free", "name")) === "plan", "its radios take the field's name")
    expect(
      (await attribute("fc3-thumb", "aria-disabled")) === "true",
      "a field disables its control"
    )
    expect((await attribute("fc3-slider", "data-disabled")) === "", "and marks it")
    expect((await attribute("fc5-trigger", "aria-labelledby")) === "fc5-label", "a select too")
    // Every part of a control in a Field says the field's state: here, held to its own part's.
    for (const part of [
      "fc8-rating",
      "fc8-1",
      "fc9-list",
      "fc9-text",
      "fc10-trigger",
      "fc11-swatch",
    ])
      expect((await attribute(part, "data-invalid")) === "", `${part} says its field is invalid`)

    await id("f2-submit").click()
    await id("fc5-error").waitFor({ state: "attached", timeout: 3000 })
    await snapshot("invalid on submit")
    expect(
      ((await text("fc1-error")) ?? "") !== "",
      "a required box says so, in the browser's words"
    )
    expect((await attribute("fc1-box", "aria-invalid")) === "true", "and is marked invalid")
    expect((await attribute("fc1-box", "data-invalid")) === "", "for a style too")
    expect(
      (await attribute("fc1-box", "aria-describedby")) === "fc1-error",
      "the message is said with the box"
    )
    expect(((await text("fc2-error")) ?? "") !== "", "a required group too")
    expect(((await text("fc5-error")) ?? "") !== "", "and a required select")
    expect((await focused()) === "fc1-box", "focus goes to the first invalid control")
    expect((await text("f2-sent")) === "", "and nothing is sent")

    await id("fc1-label").click()
    await id("fc1-error").waitFor({ state: "detached", timeout: 3000 })
    expect((await attribute("fc1-box", "aria-checked")) === "true", "a press on the label ticks it")
    expect((await attribute("fc1", "data-valid")) === "", "which puts the field right")
    expect((await attribute("fc1", "data-dirty")) === "", "and dirty")

    await id("fc2-label").click()
    expect((await focused()) === "fc2-free", "a press on a group's label goes to the group")
    expect((await attribute("fc2", "data-focused")) === "", "which is then focused")
    await page.keyboard.press("ArrowDown")
    await id("fc2-error").waitFor({ state: "detached", timeout: 3000 })
    expect((await attribute("fc2-pro", "aria-checked")) === "true", "an arrow chooses")
    expect((await attribute("fc2", "data-focused")) === "", "focus is still in the group")

    await id("fc4-label").click()
    expect(
      (await attribute("fc4-switch", "aria-checked")) === "true",
      "a label turns its switch on"
    )
    expect((await attribute("fc4", "data-filled")) === "", "which then has a value")

    await id("fc5-label").click()
    expect((await focused()) === "fc5-trigger", "a press on a select's label goes to its trigger")
    expect((await attribute("fc2", "data-touched")) === "", "the group was left: touched")
    expect(!(await present("fc5-popup")), "and does not open it")
    await page.keyboard.press("ArrowDown")
    await id("fc5-Apple").click()
    await id("fc5-error").waitFor({ state: "detached", timeout: 3000 })
    await snapshot("put right")
    expect((await attribute("fc5", "data-valid")) === "", "a chosen value puts the select right")

    await id("f2-submit").click()
    await settled(page)
    expect(
      (await text("f2-sent")) === '{"terms":"on","plan":"pro","alerts":"on","fruit":"Apple"}',
      "all valid: every control's value is sent, a disabled one's left out"
    )

    // An editable text and a typed time, each its field's control.
    expect((await attribute("fc6-input", "id")) === "fc6-own", "an input keeps its own id")
    expect((await attribute("fc6-label", "for")) === "fc6-own", "which its label is for")
    expect((await attribute("fc6-input", "name")) === "title", "and takes the field's name")
    expect((await attribute("fc6-input", "aria-labelledby")) === "fc6-label", "named by it")
    expect((await attribute("fc7-time", "id")) === "fc7-control", "a time takes the field's id")
    expect((await attribute("fc7-time", "aria-labelledby")) === "fc7-label", "and its name")
    await id("fc6-label").click()
    expect((await focused()) === "fc6-input", "a press on the label starts an edit")
    expect((await attribute("fc6", "data-focused")) === "", "the field is focused")
    await id("f2-submit").focus()
    await id("fc6-error").waitFor({ state: "attached", timeout: 3000 })
    expect((await attribute("fc6", "data-touched")) === "", "the text left: touched")
    expect((await attribute("fc6-editable", "data-invalid")) === "", "and needed, so invalid")
    expect(
      (await attribute("fc6-input", "aria-describedby")) === "fc6-error",
      "its message is said with it"
    )
    await id("fc7-label").click()
    expect((await focused()) === "fc7-hour-0", "a press on a time's label goes to its first part")
    await id("f2-submit").focus()
    await id("fc7-error").waitFor({ state: "attached", timeout: 3000 })
    await snapshot("needed and left empty")
    expect((await attribute("fc7-time", "data-invalid")) === "", "a time left empty is invalid")
    expect((await attribute("fc7-time", "aria-describedby")) === "fc7-error", "and says why")
    await id("fc7-hour-0").focus()
    await page.keyboard.type("0930a")
    await id("fc7-error").waitFor({ state: "detached", timeout: 3000 })
    expect((await attribute("fc7", "data-valid")) === "", "a whole time puts it right")
    expect((await attribute("fc7", "data-dirty")) === "", "and it changed")
  },

  // Popups the pointer opens: a tooltip and a hover card.
  async hover({ page, snapshot, id, present, attribute, focused }) {
    const away = () => page.mouse.move(900, 700)
    const shown = (testid: string) => id(testid).waitFor({ state: "attached", timeout: 3000 })
    const gone = (testid: string) => id(testid).waitFor({ state: "detached", timeout: 3000 })
    await away()
    await snapshot("at rest")
    expect(!(await present("h1-popup")), "a closed tooltip is not in the page")
    expect((await attribute("h1-trigger", "aria-describedby")) === null, "and describes nothing")
    expect(
      (await attribute("h4-trigger", "type")) === null,
      "a trigger drawn as a link has no type"
    )
    expect((await attribute("h4-trigger", "href")) === "#guide", "and stays a link")

    await id("h1-trigger").hover()
    expect(!(await present("h1-popup")), "a tooltip waits before it opens")
    await shown("h1-popup")
    await snapshot("tooltip open")
    expect((await attribute("h1-popup", "role")) === "tooltip", "role=tooltip")
    expect(
      (await attribute("h1-trigger", "aria-describedby")) === (await attribute("h1-popup", "id")),
      "the tooltip describes its trigger while it shows"
    )
    expect((await attribute("h1-popup", "data-side")) === "top", "a tooltip sits above by default")
    expect((await attribute("h1-popup", "data-instant")) === null, "it waited: not instant")
    const arrow = await page.evaluate(() => {
      const trigger = document.querySelector('[data-testid="h1-trigger"]')!.getBoundingClientRect()
      const point = document.querySelector('[data-testid="h1-arrow"]')!.getBoundingClientRect()
      return Math.abs(point.left + point.width / 2 - (trigger.left + trigger.width / 2))
    })
    expect(arrow < 1, `the arrow points at the trigger's centre, off by ${arrow}`)

    // The next one opens at once: a person reading a row of them does not wait at each.
    await id("h2-trigger").hover()
    await shown("h2-popup")
    await gone("h1-popup")
    await snapshot("the next tooltip, opened at once")
    expect((await attribute("h2-popup", "data-instant")) === "delay", "it skipped its wait")

    // From the trigger up onto the popup: the strip between the two keeps it open.
    const box = (await id("h2-popup").boundingBox())!
    await page.mouse.move(box.x + box.width / 2, box.y + box.height + 4, { steps: 4 })
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 4 })
    expect(await present("h2-popup"), "the pointer can travel onto the popup")
    await away()
    await gone("h2-popup")
    await snapshot("tooltip closed by the pointer leaving")
    expect(
      (await attribute("h2-trigger", "aria-describedby")) === null,
      "it describes nothing again"
    )

    await page.waitForTimeout(450)
    await id("h0").focus()
    await page.keyboard.press("Tab")
    expect((await focused()) === "h1-trigger", "Tab reaches the trigger")
    await shown("h1-popup")
    await snapshot("tooltip opened by the keyboard")
    expect((await attribute("h1-popup", "data-instant")) === "focus", "focus opens at once")
    await page.keyboard.press("Escape")
    await gone("h1-popup")
    expect((await focused()) === "h1-trigger", "Escape closes it and focus stays")
    await page.keyboard.press("Tab")
    await page.waitForTimeout(450)

    await id("h2-trigger").hover()
    await shown("h2-popup")
    const scrolled = await page.evaluate(() => window.scrollY)
    await page.mouse.down()
    await gone("h2-popup")
    await page.mouse.up()
    expect(
      (await page.evaluate(() => window.scrollY)) === scrolled,
      "the page stays where it is when a press closes a tooltip"
    )
    await away()
    await snapshot("tooltip closed by a press")

    await page.waitForTimeout(450)
    // From a known scroll position: the popup's available height is measured from the viewport.
    await page.evaluate(() => window.scrollTo(0, 0))
    await id("v1-trigger").hover()
    await shown("v1-popup")
    await snapshot("hover card open")
    expect((await attribute("v1-popup", "role")) === null, "a hover card is not a tooltip")
    expect((await attribute("v1-trigger", "aria-describedby")) === null, "and describes nothing")
    expect((await attribute("v1-popup", "data-side")) === "bottom", "placed where it was asked")
    await id("v1-link").hover()
    await page.waitForTimeout(250)
    expect(await present("v1-popup"), "the pointer can use what the card holds")
    await away()
    await page.waitForTimeout(40)
    expect(await present("v1-popup"), "a hover card waits before it closes")
    await gone("v1-popup")
    await snapshot("hover card closed")

    // A tooltip taken out of the page while it is open (its page or section left) is nobody's
    // sibling: the next popup waits its own wait, and a press on its trigger lands first.
    await page.waitForTimeout(450)
    await id("h3-trigger").hover()
    await shown("h3-popup")
    // Its long close delay keeps it open while the pointer goes to the button that removes it.
    await id("h3-remove").click()
    await gone("h3-popup")
    await id("v1-trigger").hover()
    await shown("v1-popup")
    expect(
      (await attribute("v1-popup", "data-instant")) === null,
      "after a tooltip that left the page open, a hover card waits: not instant"
    )
    await away()
    await gone("v1-popup")
  },

  // A part drawn as the caller's own element: `render` on React, `child` on Svelte, the
  // directive on the caller's element on Angular.
  async composition({ page, snapshot, id, present, attribute }) {
    await snapshot("at rest")
    // Its `type="button"` is a default, not its identity: the caller's element says `submit`.
    expect(
      (await attribute("k1-trigger", "type")) === "submit",
      "the caller's `type` wins over the part's"
    )
    expect((await attribute("k1-trigger", "aria-expanded")) === "false", "the part's ARIA wins")
    expect(
      (await attribute("k1-trigger", "class"))?.trim() === "mine",
      "the caller's class is kept"
    )

    await id("k1-trigger").click()
    await snapshot("opened through the caller's element")
    expect(
      (await id("k1-trigger").textContent())?.trim() === "Composed 1",
      "the caller's handler ran"
    )
    expect((await attribute("k1-trigger", "aria-expanded")) === "true", "and the part's after it")
    const style = () =>
      id("k1-panel").evaluate((element) => ({
        color: (element as HTMLElement).style.color,
        height: (element as HTMLElement).style.getPropertyValue("--collapsible-panel-height"),
      }))
    expect((await style()).color === "red", "the caller's style is on the panel")
    expect((await style()).height === "auto", "beside the geometry the core wrote")

    await id("k1-lock").check()
    await id("k1-trigger").click()
    await snapshot("the caller prevented the part's handler")
    expect(
      (await id("k1-trigger").textContent())?.trim() === "Composed 2",
      "the caller's handler ran again"
    )
    expect(await present("k1-panel"), "preventKiranaHandler() kept the panel open")
    expect((await attribute("k1-trigger", "aria-expanded")) === "true", "the state did not change")
    expect((await style()).color === "blue", "the caller's style changed")
    expect(
      (await style()).height === "auto",
      "and the core's geometry survived the caller's new style"
    )

    await id("k1-lock").uncheck()
    await id("k1-trigger").click()
    await snapshot("closed through the caller's element")
    expect(!(await present("k1-panel")), "unlocked, the part's handler runs again")
    await settled(page)

    // Three layers, lowest first: what the part was handed, the element its caller asked
    // for, the part's own. Where the caller draws the element itself (Svelte, Solid, Angular)
    // the page says the same, written by hand.
    const text = async (testid: string) => (await id(testid).textContent())?.trim()
    const classes = async (testid: string) =>
      (await attribute(testid, "class"))?.trim().replace(/\s+/g, " ")
    expect(
      (await attribute("k2-trigger", "title")) === "asked",
      "the element's own attribute wins over the one handed to the part"
    )
    expect((await attribute("k2-trigger", "lang")) === "en", "what only the part was handed stays")
    expect((await classes("k2-trigger")) === "handed asked", "the classes of both are joined")
    expect((await attribute("k2-trigger", "type")) === "button", "the part's own is over both")
    expect((await text("k2-state")) === "Closed", "the caller reads the part's state")

    await id("k2-trigger").click()
    await snapshot("opened through three layers")
    expect((await text("k2-trigger")) === "Layered 1/1", "both callers' handlers ran")
    expect(await present("k2-panel"), "and the part's after them")
    expect((await text("k2-state")) === "Open", "the state the caller reads follows the part")

    await id("k1-lock").check()
    await id("k2-trigger").click()
    await snapshot("the element's handler prevented the part's")
    expect((await text("k2-trigger")) === "Layered 2/2", "both callers' handlers ran again")
    expect(await present("k2-panel"), "preventKiranaHandler() in the element's kept the panel open")

    await id("k1-lock").uncheck()
    await id("k2-state").click()
    await snapshot("closed through the element that reads the state")
    expect(!(await present("k2-panel")), "a part drawn by a function closes it")
    expect((await text("k2-state")) === "Closed", "and reads that it closed")
    await settled(page)

    // A plain element of the page's own, composed as a part is.
    const tag = (testid: string) => id(testid).evaluate((element) => element.tagName.toLowerCase())
    expect((await tag("k3-tag")) === "a", "a plain element is drawn as the element asked for")
    expect((await classes("k3-tag")) === "tag asked", "with the classes of both")
    expect((await attribute("k3-tag", "title")) === "handed", "and what it was handed")
    expect((await tag("k3-plain")) === "span", "or as its own element")

    // One with a state and a handler of its own (React's `useRender`, Vue's `Primitive`,
    // Svelte's and Solid's `Primitive`, an Angular directive's host bindings): its class
    // beside the caller's, its state written as `data-*` and handed to the caller's element.
    expect(
      (await classes("k4-mark")) === "mark mine",
      "a plain element joins its class with its caller's"
    )
    expect((await attribute("k4-mark", "type")) === "button", "and keeps its own attribute")
    expect(
      (await attribute("k4-mark", "data-active")) === null,
      "a state that does not hold is absent"
    )
    expect((await text("k4-mark")) === "Off 0", "the caller reads the state")
    await id("k4-mark").click()
    await snapshot("a plain element of one's own pressed")
    expect(
      (await text("k4-mark")) === "On 1",
      "both handlers ran (Svelte's counting only once it reached both elements), and the caller reads the new state"
    )
    expect(
      (await attribute("k4-mark", "data-active")) === "",
      "the state is written on the element"
    )
  },

  // The element a part is drawn as writes attributes of its own (a component's root, an
  // element written before the props it spreads, an Angular template's, the page's own): those
  // the part has a value for are the part's, and the others stay the element's, coming back
  // when the part has nothing more to say.
  async "own-attributes"({ snapshot, id, present, attribute }) {
    await snapshot("at rest")
    expect(
      (await attribute("k5-trigger", "aria-controls")) === "k5-note",
      "an attribute the part has nothing to say about is the element's own"
    )
    expect(
      (await attribute("k5-trigger", "aria-expanded")) === "false",
      "the part's state wins over the element's"
    )

    await id("k5-trigger").click()
    await id("k5-panel").waitFor({ state: "attached", timeout: 3000 })
    await snapshot("opened")
    const panel = await attribute("k5-panel", "id")
    expect(
      !!panel && (await attribute("k5-trigger", "aria-controls")) === panel,
      "the part's reference wins while it has one"
    )
    expect((await attribute("k5-trigger", "aria-expanded")) === "true", "and its state follows")

    await id("k5-trigger").click()
    await id("k5-panel").waitFor({ state: "detached", timeout: 3000 })
    await snapshot("closed again")
    expect(!(await present("k5-panel")), "the panel is gone")
    expect(
      (await attribute("k5-trigger", "aria-controls")) === "k5-note",
      "the element's own is back once the part has nothing to say"
    )

    // A part that writes its own text says what its element holds instead, when it holds
    // something: a calendar's caption formatted by the page, still the live region.
    const caption = async () => (await id("k6-heading").textContent())?.trim()
    expect((await caption()) === "A caption of its own", "the element's content replaces the name")
    expect((await attribute("k6-heading", "aria-live")) === "polite", "and is read out")
    await id("k6-next").click()
    await snapshot("the month turned under a caption of its own")
    expect((await caption()) === "A caption of its own", "the month's name is not written over it")
  },

  // A part's element reached by the page's own handle, in each framework's idiom (React's `ref`,
  // Vue's template ref, Svelte's attachment, Solid's `ref`, Angular's template variable): the
  // page writes which element each handle holds, and lets go of it when the part leaves.
  async handles({ page, snapshot, id }) {
    const holding = async (expected: string, message: string) => {
      const reached = page.getByTestId("rh1-reached")
      try {
        await page.waitForFunction(
          ([element, text]) => element?.textContent?.trim() === text,
          [await reached.elementHandle(), expected] as const,
          { timeout: 3000 }
        )
      } catch {
        expect(false, `${message}: holds "${(await reached.textContent())?.trim()}"`)
      }
    }
    await snapshot("at rest")
    await id("rh1-show").click()
    await holding(
      "again=rh1-root root=rh1-root trigger=rh1-trigger wrapped=rh2-trigger",
      "every part drawn holds its handles, the element drawn through `child` and the wrapped trigger's too"
    )
    await snapshot("handles shown")

    await id("rh1-trigger").click()
    await holding(
      "again=rh1-root panel=rh1-panel root=rh1-root trigger=rh1-trigger wrapped=rh2-trigger",
      "a panel drawn once open is reached as it comes"
    )
    await snapshot("the panel reached")
    await id("rh1-trigger").click()
    await id("rh1-panel").waitFor({ state: "detached", timeout: 3000 })
    await holding(
      "again=rh1-root root=rh1-root trigger=rh1-trigger wrapped=rh2-trigger",
      "and let go of when it leaves"
    )

    await id("rh2-trigger").click()
    await holding(
      "again=rh1-root popup=rh2-popup root=rh1-root trigger=rh1-trigger wrapped=rh2-trigger",
      "a popup in a portal is reached once open"
    )
    await snapshot("the popup reached")
    await id("rh2-close").click()
    await id("rh2-popup").waitFor({ state: "detached", timeout: 3000 })
    await holding(
      "again=rh1-root root=rh1-root trigger=rh1-trigger wrapped=rh2-trigger",
      "and let go of when it closes"
    )
    await snapshot("let go")
  },

  // A design system built on the parts: on Angular its own directives host the primitives
  // (`hostDirectives`) and give them its defaults (`hostInputs`); elsewhere it passes props.
  async design({ page, snapshot, id, present, attribute }) {
    const away = () => page.mouse.move(900, 700)
    const shown = (testid: string) => id(testid).waitFor({ state: "attached", timeout: 3000 })
    const gone = (testid: string) => id(testid).waitFor({ state: "detached", timeout: 3000 })
    await snapshot("at rest")
    expect(
      (await attribute("ds3a-input", "inputmode")) === "text",
      "a code input takes the mode its design system gives"
    )
    expect(
      (await attribute("ds3b-input", "inputmode")) === "numeric",
      "and the one bound on its element over that"
    )
    // A host inside a host (Angular): the outermost's input wins, its `undefined` leaves it to
    // the one inside, and a model given `undefined` is the primitive's to hold.
    expect(
      (await attribute("ds3c-input", "inputmode")) === "numeric",
      "a code input takes the mode its outer design system gives over the inner's"
    )
    expect((await id("ds3c-input").inputValue()) === "42", "and the code it gives")
    expect(
      (await attribute("ds3d-input", "inputmode")) === "text",
      "given nothing by the outer, it takes the inner's"
    )
    await id("ds3d-input").click()
    await page.keyboard.type("ab")
    await settled(page)
    expect((await id("ds3d-input").inputValue()) === "ab", "and holds the code typed in it")
    await snapshot("a code typed in a design system's own")

    await id("ds1-trigger").click()
    await shown("ds1-popup")
    await snapshot("a wrapped dialog open")
    const title = await attribute("ds1-title", "id")
    expect(
      !!title && (await attribute("ds1-popup", "aria-labelledby")) === title,
      "a title handed to the design system's content labels the popup"
    )
    await id("ds1-close").click()
    await gone("ds1-popup")
    await settled(page)

    await away()
    await id("ds2-off").check()
    await id("ds2-trigger").hover()
    await page.waitForTimeout(700)
    expect(!(await present("ds2-popup")), "turned off by its design system's input, it stays shut")
    await away()
    await id("ds2-off").uncheck()
    await id("ds2-trigger").hover()
    await page.waitForTimeout(250)
    expect(await present("ds2-popup"), "on again, it opens without the 600 ms a tooltip waits")
    await snapshot("a design system's tooltip, opened at once")
    await away()
    await gone("ds2-popup")
  },

  async dialog({ page, snapshot, id, present, attribute, focused }) {
    expect(!(await present("d1-popup")), "a closed dialog is not in the page")
    await id("d1-trigger").click()
    expect(
      await page.evaluate(() =>
        document
          .getAnimations()
          .some((each) => each instanceof CSSTransition && each.transitionProperty === "opacity")
      ),
      "the dialog's entrance is a CSS transition from the starting style"
    )
    await snapshot("open")
    expect((await attribute("d1-popup", "role")) === "dialog", "role=dialog")
    expect(
      (await focused()) === "d1-input",
      `focus goes to the first tabbable, got ${await focused()}`
    )
    const labelled = await attribute("d1-popup", "aria-labelledby")
    expect(labelled !== null, "the popup is labelled by its title")
    expect(
      (await page.evaluate((title) => document.getElementById(title!)?.textContent, labelled)) ===
        "Edit profile",
      "aria-labelledby names the title"
    )
    expect(
      (await page.evaluate(() => document.documentElement.style.overflow)) === "hidden",
      "the page does not scroll under a modal dialog"
    )
    expect(
      (await page.evaluate(() => getComputedStyle(document.body).pointerEvents)) !== "none",
      "modality never sets pointer-events on the page"
    )

    await page.keyboard.press("Shift+Tab")
    expect((await focused()) === "d1-close", "Shift+Tab from the first wraps to the last")
    await page.keyboard.press("Tab")
    expect((await focused()) === "d1-input", "Tab from the last wraps to the first")

    await id("d2-trigger").click()
    await snapshot("nested open")
    expect((await attribute("d1-popup", "data-nested-dialog-open")) === "", "the parent knows")
    expect(
      (await id("d1-popup").evaluate((element) =>
        (element as HTMLElement).style.getPropertyValue("--nested-dialogs")
      )) === "1",
      "--nested-dialogs counts the dialogs above"
    )
    expect((await focused()) === "d2-close", "focus moves into the nested dialog")

    await page.keyboard.press("Escape")
    await snapshot("nested closed by Escape")
    expect(await present("d1-popup"), "Escape closes only the top dialog")
    expect(!(await present("d2-popup")), "the nested dialog left the page")
    expect((await focused()) === "d2-trigger", "focus returns to the nested dialog's trigger")

    await page.keyboard.press("Escape")
    await snapshot("closed by Escape")
    expect(!(await present("d1-popup")), "Escape closes the dialog")
    expect((await focused()) === "d1-trigger", "focus returns to the trigger")
    expect(
      // But for what is inert of its own: a conversation's button while its newest is in view.
      await page.evaluate(() => document.querySelector("[inert]:not([data-at-bottom])") === null),
      "nothing is left inert"
    )
    expect(
      (await page.evaluate(() => document.documentElement.style.overflow)) === "",
      "the page scrolls again"
    )

    await id("d1-trigger").click()
    await settled(page)
    await page.mouse.click(5, 5)
    await snapshot("closed by a press outside")
    expect(!(await present("d1-popup")), "a press on the backdrop closes the dialog")

    await id("d1-trigger").click()
    await settled(page)
    await id("d1-close").click()
    await snapshot("closed by its close button")
    expect(!(await present("d1-popup")), "the close button closes the dialog")

    // A long dialog scrolls in a viewport, which lies over the page around the popup.
    await id("d3-trigger").click()
    await settled(page)
    await snapshot("a long dialog open in its viewport")
    expect((await attribute("d3-viewport", "role")) === "presentation", "a viewport names nothing")
    expect((await attribute("d3-viewport", "data-open")) === "", "and says the dialog is open")
    const viewport = await id("d3-viewport").evaluate((element) => ({
      holds: element.firstElementChild?.getAttribute("role") === "dialog",
      scrolls: element.scrollHeight > element.clientHeight,
      bar: (element as HTMLElement).offsetWidth - element.clientWidth,
      right: element.getBoundingClientRect().right,
    }))
    expect(viewport.holds, "the popup is in its viewport")
    expect(viewport.scrolls, "which scrolls a dialog longer than the page")
    expect((await focused()) === "d3-close", "focus goes into the popup through the viewport")
    // Where the browser lays a scrollbar out, a press on it scrolls; one drawn over the page
    // takes no room, and no press is known to be on it.
    if (viewport.bar > 0) {
      await page.mouse.click(viewport.right - viewport.bar / 2, 200)
      await settled(page)
      expect(await present("d3-popup"), "a press on the viewport's scrollbar closes nothing")
    }
    await page.mouse.click(5, 5)
    await snapshot("closed by a press on its viewport")
    expect(!(await present("d3-popup")), "a press on the viewport beside the popup closes it")
    expect(!(await present("d3-viewport")), "and the viewport leaves with it")
  },

  async popover({ page, snapshot, id, present, attribute, focused }) {
    await id("p1-trigger").click()
    await snapshot("open")
    expect((await attribute("p1-popup", "data-side")) === "bottom", "placed below its trigger")
    expect((await attribute("p1-popup", "data-align")) === "start", "aligned to the start")
    const geometry = await page.evaluate(() => {
      const trigger = document.querySelector('[data-testid="p1-trigger"]')!.getBoundingClientRect()
      const positioner = document.querySelector<HTMLElement>('[data-testid="p1-positioner"]')!
      const box = positioner.getBoundingClientRect()
      return {
        gap: Math.round(box.top - trigger.bottom),
        left: Math.round(box.left - trigger.left),
        anchor: positioner.style.getPropertyValue("--anchor-width"),
        width: `${trigger.width}px`,
        origin: positioner.style.getPropertyValue("--transform-origin"),
        available: positioner.style.getPropertyValue("--available-height"),
      }
    })
    expect(geometry.gap === 8, `the gap is the side offset, got ${geometry.gap}`)
    expect(geometry.left === 0, `start-aligned with the trigger, got ${geometry.left}`)
    expect(geometry.anchor === geometry.width, "--anchor-width is the trigger's width")
    expect(geometry.origin !== "" && geometry.available !== "", "the geometry variables are set")
    expect((await focused()) === "p1-close", "focus moves into the popover")

    await page.keyboard.press("Escape")
    await snapshot("closed by Escape")
    expect(!(await present("p1-popup")), "Escape closes the popover")
    expect((await focused()) === "p1-trigger", "focus returns to the trigger")

    await id("p1-trigger").click()
    await settled(page)
    await page.mouse.click(700, 20)
    await snapshot("closed by a press outside")
    expect(!(await present("p1-popup")), "a press outside closes the popover")

    await id("p1-trigger").click()
    await settled(page)
    await id("p1-trigger").click()
    await snapshot("closed by its trigger")
    expect(
      !(await present("p1-popup")),
      "the trigger toggles: one press closes, not close-and-reopen"
    )
  },

  async "popover-handle"({ page, snapshot, id, focused }) {
    const told = (wanted: string) =>
      page.waitForFunction(
        (text) => document.querySelector('[data-testid="p9-state"]')?.textContent === text,
        wanted
      )
    await id("p9-move").click()
    await told("open")
    await snapshot("a popover opened by its handle")
    expect((await focused()) === "p9-close", "focus goes into it, as from its trigger")
    await id("p9-close").click()
    await told("closed")
    await snapshot("closed by a person, which its handle follows")
    expect((await focused()) === "p9-trigger", "focus goes to its trigger")
  },

  async control({ page, snapshot, id, focused }) {
    /** Waits for what a framework draws in its own time: nothing is drawn when the press returns. */
    const until = async (testid: string, wanted: string, message: string) => {
      const from = Date.now()
      let got = await id(testid).textContent()
      while (got !== wanted && Date.now() - from < 3000) {
        await page.waitForTimeout(25)
        got = await id(testid).textContent()
      }
      expect(got === wanted, `${message} (it says "${got}")`)
      await settled(page)
    }
    await id("hc-follow").scrollIntoViewIfNeeded()
    await id("hc-follow").click()
    await until("hd5-state", "closed", "a dialog's handle says it is closed")
    await until("hs5-state", "closed, Apple", "a select's handle says what it holds")
    await id("hd5-open").click()
    await until("hd5-state", "open", "the dialog's handle opens it, and is told so")
    await snapshot("a dialog opened by its handle")
    expect((await focused()) === "hd5-close", "focus goes into it, as from its trigger")
    await page.keyboard.press("Escape")
    await until("hd5-state", "closed", "and a person's Escape is followed too")
    await snapshot("the dialog closed by a person")
    await id("hs5-open").click()
    await until("hs5-state", "open, Apple", "the select's handle opens its list")
    await snapshot("a select opened by its handle")
    await id("hs5-Pear").click()
    await until(
      "hs5-state",
      "closed, Pear",
      "a person's choice is followed: the value, the list closed"
    )
    await snapshot("a value chosen, followed by the handle")
  },
  async select({ page, snapshot, id, present, attribute, focused }) {
    const output = () => id("s1-output").textContent()
    const submitted = () =>
      page.evaluate(() =>
        new FormData(document.querySelector<HTMLFormElement>('[data-testid="s1-form"]')!).get(
          "fruit"
        )
      )
    expect((await id("s1-value").textContent()) === "Banana", "the trigger shows the value's label")
    expect((await submitted()) === "Banana", "the value is submitted with the form")
    expect((await attribute("s1-trigger", "role")) === "combobox", "the trigger is a combobox")

    // The press itself may bring the trigger into view: that is not the list's doing.
    await id("s1-trigger").scrollIntoViewIfNeeded()
    const scrolled = await page.evaluate(() => window.scrollY)
    await id("s1-trigger").click()
    await snapshot("open")
    expect(
      (await page.evaluate(() => window.scrollY)) === scrolled,
      "opening the list does not scroll the page"
    )
    expect((await attribute("s1-popup", "role")) === "listbox", "the popup is a listbox")
    expect((await attribute("s1-Banana", "aria-selected")) === "true", "the value is selected")
    expect(
      (await attribute("s1-Banana", "data-highlighted")) === "",
      "opening highlights the value"
    )
    expect((await focused()) === "s1-Banana", "and focuses it")
    const width = await page.evaluate(() => {
      const trigger = document.querySelector('[data-testid="s1-trigger"]')!.getBoundingClientRect()
      const popup = document.querySelector('[data-testid="s1-popup"]')!.getBoundingClientRect()
      return popup.width >= trigger.width
    })
    expect(width, "the popup is at least as wide as its trigger (--anchor-width)")

    await page.keyboard.press("ArrowDown")
    expect((await focused()) === "s1-Cherry", "ArrowDown skips a disabled item")
    await page.keyboard.press("ArrowDown")
    await page.keyboard.press("ArrowDown")
    expect((await focused()) === "s1-Grape", "ArrowDown stops at the last item")
    await page.keyboard.press("Home")
    expect((await focused()) === "s1-Apple", "Home goes to the first item")
    await page.keyboard.press("End")
    expect((await focused()) === "s1-Grape", "End goes to the last item")
    await page.keyboard.type("ch")
    expect((await focused()) === "s1-Cherry", "typing finds an item by its label")
    await page.waitForTimeout(600)
    await page.keyboard.press("a")
    expect((await focused()) === "s1-Apple", "a letter finds the next item that starts with it")
    await page.keyboard.press("a")
    expect((await focused()) === "s1-Apricot", "the same letter again walks on")
    await snapshot("highlight moved")
    expect((await attribute("s1-Banana", "data-highlighted")) === null, "one item is highlighted")

    await page.keyboard.press("Enter")
    await snapshot("chosen by Enter")
    expect(!(await present("s1-popup")), "choosing closes the list")
    expect((await output()) === "Apricot", "the caller hears the new value")
    expect((await id("s1-value").textContent()) === "Apricot", "the trigger shows it")
    expect((await submitted()) === "Apricot", "the form submits it")
    expect((await focused()) === "s1-trigger", "focus returns to the trigger")

    await page.keyboard.press("ArrowDown")
    await settled(page)
    expect(await present("s1-popup"), "ArrowDown on the trigger opens the list")
    await id("s1-Cherry").hover()
    expect((await attribute("s1-Cherry", "data-highlighted")) === "", "the pointer highlights")
    await id("s1-Blueberry").click({ force: true })
    expect(await present("s1-popup"), "a disabled item is not chosen")
    await id("s1-Cherry").click()
    await snapshot("chosen by a press")
    expect((await output()) === "Cherry", "a press chooses")

    await id("s1-trigger").click()
    await settled(page)
    await page.keyboard.press("Escape")
    await snapshot("closed by Escape")
    expect((await output()) === "Cherry", "Escape keeps the value")
    expect((await focused()) === "s1-trigger", "focus returns to the trigger")

    // Asked to open as a sheet: from the bottom edge, not placed, modal over its backdrop.
    const sheetUntil = async (wanted: boolean, message: string) => {
      const from = Date.now()
      while ((await present("ss1-popup")) !== wanted && Date.now() - from < 3000) {
        await page.waitForTimeout(25)
      }
      expect((await present("ss1-popup")) === wanted, message)
      await settled(page)
    }
    await id("ss1-trigger").scrollIntoViewIfNeeded()
    await id("ss1-trigger").click()
    await settled(page)
    for (const part of ["ss1-positioner", "ss1-popup", "ss1-backdrop"]) {
      expect((await attribute(part, "data-presentation")) === "sheet", `${part} says it is a sheet`)
    }
    expect((await attribute("ss1-positioner", "style")) === null, "the positioner is not placed")
    expect((await attribute("ss1-positioner", "data-side")) === null, "and is on no side")
    expect((await focused()) === "ss1-Banana", "focus goes to the value, as in a popup")
    expect(
      (await id("s1-trigger").evaluate((element) => Boolean(element.closest("[inert]")))) === true,
      "the page behind it is inert"
    )
    await snapshot("a sheet open")
    // From the sheet's top edge, so the whole drag stays in the window: an engine tells
    // nothing of a pointer that has left it.
    const box = (await id("ss1-popup").boundingBox())!
    await page.mouse.move(box.x + 10, box.y + 5)
    await page.mouse.down()
    await page.mouse.move(box.x + 10, box.y + 60, { steps: 3 })
    await page.mouse.move(box.x + 10, box.y + 120, { steps: 3 })
    expect((await attribute("ss1-popup", "data-swiping")) === "", "a drag is said while it lasts")
    // Held a moment: let go at once, a drag this quick is a flick, which closes anyway.
    await page.waitForTimeout(150)
    await page.mouse.up()
    await sheetUntil(false, "dragged down far enough, it closes")
    expect(
      (await id("ss1-trigger").textContent())?.trim() === "Banana",
      "and the row let go on is not chosen"
    )
    expect((await focused()) === "ss1-trigger", "focus returns to the trigger")
    await id("ss1-trigger").click()
    await settled(page)
    await page.mouse.click(20, 20)
    await sheetUntil(false, "a press on its backdrop closes it")
  },

  async "select-multiple"({ page, snapshot, id, present, attribute, focused }) {
    const key = async (name: string) => {
      await page.keyboard.press(name)
      await settled(page)
    }
    const press = async (testid: string) => {
      await id(testid).click()
      await settled(page)
    }
    const text = (testid: string) => id(testid).textContent()
    const sent = () =>
      page.evaluate(() =>
        new FormData(document.querySelector<HTMLFormElement>('[data-testid="sm1-form"]')!)
          .getAll("basket")
          .join()
      )
    expect((await text("sm1-value")) === "Banana", "the trigger shows what is chosen")
    expect((await sent()) === "Banana", "and it is sent with the form")
    expect(
      (await text("sm2-value"))?.trim() === "Medium (m)",
      `a value is drawn as its caller makes it, named from a record of items (${await text("sm2-value")})`
    )
    expect(
      (await id("sm3-value").locator("b").allTextContents()).join() === "Small,Large",
      "several values are drawn as their caller makes them, in the items' order"
    )

    await id("sm1-trigger").scrollIntoViewIfNeeded()
    await press("sm1-trigger")
    await snapshot("open")
    expect(
      (await attribute("sm1-popup", "aria-multiselectable")) === "true",
      "the list says several can be chosen"
    )
    expect((await attribute("sm1-Banana", "aria-selected")) === "true", "the value is selected")
    expect((await focused()) === "sm1-Banana", "opening goes to the first chosen item")

    await press("sm1-Cherry")
    await snapshot("a second chosen")
    expect(await present("sm1-popup"), "a press adds an item and the list stays open")
    expect((await text("sm1-output")) === "Banana,Cherry", "the caller hears both")
    expect((await attribute("sm1-Cherry", "data-selected")) === "", "each chosen item says so")
    expect((await attribute("sm1-Banana", "data-selected")) === "", "the first still does")
    expect((await text("sm1-value")) === "Banana, Cherry", "the trigger names both")
    expect((await sent()) === "Banana,Cherry", "and both are sent")

    await key("Home")
    expect((await focused()) === "sm1-Apple", "Home goes to the first item")
    await key("Enter")
    await snapshot("a third chosen by Enter")
    expect(await present("sm1-popup"), "Enter adds the highlighted item and the list stays open")
    expect((await text("sm1-output")) === "Banana,Cherry,Apple", "in the order they were chosen")
    expect(
      (await text("sm1-value")) === "Apple, Banana, Cherry",
      "and the trigger names them in the items' order"
    )
    expect((await focused()) === "sm1-Apple", "focus stays on the item")
    await key("Space")
    expect((await text("sm1-output")) === "Banana,Cherry", "Space takes it away again")
    await id("sm1-Blueberry").click({ force: true })
    await settled(page)
    expect((await text("sm1-output")) === "Banana,Cherry", "a disabled item is not chosen")

    await press("sm1-Banana")
    await press("sm1-Cherry")
    await snapshot("none chosen")
    expect((await text("sm1-output")) === "none", "pressed again, an item is taken away")
    expect((await text("sm1-value")) === "Pick fruits", "with none, the placeholder shows")
    expect((await attribute("sm1-trigger", "data-placeholder")) === "", "and the trigger says so")
    expect((await sent()) === "", "and nothing is sent")
    await key("Escape")
    await snapshot("closed by Escape")
    expect(!(await present("sm1-popup")), "Escape closes the list")
    expect((await focused()) === "sm1-trigger", "focus returns to the trigger")

    await key("ArrowDown")
    expect(await present("sm1-popup"), "ArrowDown on the trigger opens the list")
    await page.keyboard.type("gr")
    await settled(page)
    expect((await focused()) === "sm1-Grape", "typing finds an item by its label")
    await key("Enter")
    expect((await text("sm1-output")) === "Grape", "and Enter chooses it")
    await key("Tab")
    expect(!(await present("sm1-popup")), "Tab closes the list")
    await press("sm1-reset")
    await snapshot("reset")
    expect((await text("sm1-output")) === "Banana", "a form's reset puts back what it began with")
    expect((await text("sm1-value")) === "Banana", "and the trigger shows it")
    expect((await sent()) === "Banana", "and it is sent again")

    await press("sm2-trigger")
    expect((await focused()) === "sm2-m", "a select named from a record opens on its value")
    await press("sm2-l")
    await snapshot("one value drawn by its caller")
    expect(!(await present("sm2-popup")), "with one value, choosing closes the list")
    expect((await text("sm2-value"))?.trim() === "Large (l)", "and what its caller draws follows")

    await press("sm3-trigger")
    expect((await focused()) === "sm3-s", "several values open on the first in the items' order")
    await press("sm3-m")
    await snapshot("several values drawn by their caller")
    expect(
      (await id("sm3-value").locator("b").allTextContents()).join() === "Small,Medium,Large",
      "what its caller draws follows, in the items' order"
    )
    await key("Escape")
    expect(!(await present("sm3-popup")), "Escape closes it")

    const city = () =>
      page.evaluate(() =>
        new FormData(document.querySelector<HTMLFormElement>('[data-testid="sm4-form"]')!).get(
          "city"
        )
      )
    expect(
      (await text("sm4-value"))?.trim() === "Paris",
      "a value that is an object is named by itemToStringLabel"
    )
    expect((await city()) === "par", "and sent by itemToStringValue")
    await press("sm4-trigger")
    expect((await focused()) === "sm4-par", "it opens on its value")
    await key("Home")
    await key("Enter")
    await snapshot("a value that is an object, chosen")
    expect((await text("sm4-value"))?.trim() === "Oslo", "the one chosen is named so")
    expect((await city()) === "osl", "and sent so")
  },

  async menu({ page, snapshot, id, present, attribute, focused }) {
    const output = async () => ((await id("mn1-output").textContent()) ?? "").trim()
    const key = async (name: string) => {
      await page.keyboard.press(name)
      await settled(page)
    }
    // With room under it: where its popups go is then the same whatever the page's scroll.
    await id("mn1-trigger").evaluate((element) => element.scrollIntoView({ block: "start" }))
    expect((await attribute("mn1-trigger", "aria-haspopup")) === "menu", "the trigger has a menu")
    expect((await attribute("mn1-trigger", "aria-expanded")) === "false", "which is closed")

    const scroll = () => page.evaluate(() => window.scrollY)
    const before = await scroll()
    await id("mn1-trigger").focus()
    await key("Enter")
    await snapshot("open from the keyboard")
    expect((await scroll()) === before, "opening the menu does not scroll the page")
    expect((await attribute("mn1-popup", "role")) === "menu", "the popup is a menu")
    expect(
      (await attribute("mn1-popup", "aria-labelledby")) === "mn1-trigger",
      "named by its trigger"
    )
    expect((await focused()) === "mn1-new", "from the keyboard, the first item has focus")
    expect((await attribute("mn1-new", "data-highlighted")) === "", "and the highlight")
    expect(
      (await attribute("mn1-lone", "role")) === "presentation",
      "a label in no group is plain text"
    )
    expect(
      (await attribute("mn1-group", "aria-labelledby")) === "mn1-g-label",
      "a group is named by its label"
    )

    await key("ArrowDown")
    expect((await focused()) === "mn1-print", "ArrowDown passes a disabled item")
    await key("ArrowDown")
    expect((await focused()) === "mn1-wrap", "a separator is not a stop")
    expect((await attribute("mn1-wrap", "role")) === "menuitemcheckbox", "a checkbox item")
    expect((await attribute("mn1-wrap", "aria-checked")) === "true", "checked by its default")
    await key("Enter")
    await snapshot("a checkbox item unchecked")
    expect((await attribute("mn1-wrap", "aria-checked")) === "false", "Enter toggles it")
    expect(await present("mn1-popup"), "and the menu stays open")
    await key(" ")
    expect((await attribute("mn1-wrap", "aria-checked")) === "true", "Space toggles it back")

    await key("ArrowDown")
    expect((await focused()) === "mn1-list", "into the radio group")
    expect((await attribute("mn1-list", "aria-checked")) === "true", "the value is checked")
    await key("ArrowDown")
    await key("Enter")
    await snapshot("a radio item chosen")
    expect((await attribute("mn1-grid", "aria-checked")) === "true", "Enter chooses a radio item")
    expect((await attribute("mn1-list", "aria-checked")) === "false", "one at a time")
    expect((await output()) === "none grid", "the caller hears the value")
    expect(await present("mn1-popup"), "and the menu stays open")

    await key("ArrowDown")
    expect((await focused()) === "mn1-share", "a submenu's trigger is an item")
    expect((await attribute("mn1-share", "aria-haspopup")) === "menu", "that has a menu")
    await key("ArrowDown")
    expect((await focused()) === "mn1-new", "past the last item, the first")
    await key("ArrowUp")
    expect((await focused()) === "mn1-share", "and back")
    await key("ArrowLeft")
    expect(!(await present("mn1s-popup")), "the arrow against the text opens nothing")

    await key("ArrowRight")
    await snapshot("a submenu open")
    expect((await scroll()) === before, "nor does moving through it or opening a submenu")
    expect((await focused()) === "mn1s-mail", "ArrowRight opens the submenu on its first item")
    expect((await attribute("mn1-share", "aria-expanded")) === "true", "its trigger says so")
    expect((await attribute("mn1-share", "data-highlighted")) === "", "and keeps the highlight")
    const beside = await page.evaluate(() => {
      const trigger = document.querySelector('[data-testid="mn1-share"]')!.getBoundingClientRect()
      const popup = document.querySelector('[data-testid="mn1s-popup"]')!.getBoundingClientRect()
      return popup.left >= trigger.right - 1
    })
    expect(beside, "the submenu is beside its trigger")
    await page.keyboard.type("p")
    expect((await focused()) === "mn1s-mail", "a letter typed in a submenu is not its menu's")
    await key("ArrowLeft")
    expect((await focused()) === "mn1-share", "ArrowLeft goes back to the trigger")
    expect(!(await present("mn1s-popup")), "and closes the submenu")
    expect(await present("mn1-popup"), "not the menu")

    await key("Enter")
    expect((await focused()) === "mn1s-mail", "Enter opens it too")
    await key("Escape")
    expect((await focused()) === "mn1-share", "Escape closes one menu")
    expect(await present("mn1-popup"), "at a time")
    await key("ArrowRight")
    await key("ArrowDown")
    await key("Enter")
    await snapshot("chosen in a submenu")
    expect(!(await present("mn1s-popup")), "an item chosen in a submenu closes it")
    expect(!(await present("mn1-popup")), "and every menu it was opened from")
    expect((await output()) === "link grid", "the item's own press is heard")
    expect((await focused()) === "mn1-trigger", "focus returns to the trigger")

    await id("mn1-trigger").click()
    await snapshot("open from a pointer")
    expect((await focused()) === "mn1-popup", "from a pointer, the menu itself has focus")
    await id("mn1-print").hover()
    expect((await focused()) === "mn1-print", "the pointer moves the highlight and focus")
    await id("mn1-open").hover()
    await settled(page)
    expect((await attribute("mn1-print", "data-highlighted")) === null, "and takes it away")
    expect((await attribute("mn1-open", "data-highlighted")) === null, "a disabled item has none")
    await id("mn1-share").hover()
    await page.waitForTimeout(250)
    await settled(page)
    expect(await present("mn1s-popup"), "a pointer resting on a submenu's trigger opens it")
    expect((await focused()) === "mn1-share", "focus stays on the trigger")
    await id("mn1s-mail").hover()
    await snapshot("a submenu open from a pointer")
    expect((await focused()) === "mn1s-mail", "until the pointer goes in")
    expect((await attribute("mn1-share", "data-popup-open")) === "", "the trigger shows it is open")
    await id("mn1-print").hover()
    await settled(page)
    expect(!(await present("mn1s-popup")), "the pointer on another item closes the submenu")
    await id("mn1-new").click()
    await settled(page)
    expect(!(await present("mn1-popup")), "a pressed item closes the menu")
    expect((await output()) === "new grid", "and is heard")

    await id("mn1-trigger").click()
    await settled(page)
    await page.keyboard.type("p")
    expect((await focused()) === "mn1-print", "typing finds an item by its name")
    await page.waitForTimeout(600)
    await page.keyboard.type("n")
    // "⌘N" beside New is not part of its name; "N" finds it by "New".
    expect((await focused()) === "mn1-new", "not by the shortcut drawn beside it")
    await key("Tab")
    expect(!(await present("mn1-popup")), "Tab closes the menu")
    expect((await focused()) === "mn1-trigger", "and its trigger has focus")

    await id("mn1-trigger").click()
    await settled(page)
    await id("mn1-output").click()
    await snapshot("closed by a press outside")
    expect(!(await present("mn1-popup")), "a press outside closes the menu")
  },

  async "context-menu"({ page, snapshot, id, present, attribute, focused }) {
    const key = async (name: string) => {
      await page.keyboard.press(name)
      await settled(page)
    }
    /** Where the popup is, from the area's corner. */
    const at = () =>
      page.evaluate(() => {
        const area = document.querySelector<HTMLElement>('[data-testid="cm1-area"]')!
        const box = area.getBoundingClientRect()
        const popup = document.querySelector('[data-testid="cm1-popup"]')!.getBoundingClientRect()
        // From inside the area's border, where a press is counted from.
        return [popup.left - box.left - area.clientLeft, popup.top - box.top - area.clientTop]
      })
    // Within a pixel: the popup is put on whole pixels, the area may not be on one.
    const near = async (x: number, y: number) => {
      const [left, top] = await at()
      return Math.abs(left! - x) <= 1 && Math.abs(top! - y) <= 1
    }
    await id("cm1-area").evaluate((element) => element.scrollIntoView({ block: "center" }))
    const scrolled = await page.evaluate(() => window.scrollY)
    expect((await attribute("cm1-area", "aria-haspopup")) === null, "the area is not a button")

    await id("cm1-area").click({ button: "right", position: { x: 40, y: 30 } })
    await snapshot("open at the pointer")
    expect(await present("cm1-popup"), "a secondary press opens the menu")
    // The positioner asks for 4 px along its side, as shadcn/ui's does, and for no side: 5 px up
    // from the pointer, as Base UI's.
    expect(await near(44, 25), "where the pointer is, moved along by its offset, and up by its own")
    expect((await attribute("cm1-popup", "role")) === "menu", "it is a menu")
    expect((await attribute("cm1-popup", "aria-labelledby")) === null, "named by no trigger")
    expect((await attribute("cm1-area", "data-popup-open")) === "", "the area shows it is open")
    expect((await focused()) === "cm1-popup", "the menu has focus")
    expect((await page.evaluate(() => window.scrollY)) === scrolled, "and the page has not moved")
    await key("ArrowDown")
    expect((await focused()) === "cm1-copy", "the arrows move through it")

    await id("cm1-area").click({ button: "right", position: { x: 150, y: 60 } })
    await snapshot("moved to a second press")
    expect(await present("cm1-popup"), "a second press leaves it open")
    expect(await near(154, 55), "and moves it there")

    await key("End")
    await key("Enter")
    await snapshot("chosen")
    expect(!(await present("cm1-popup")), "a chosen item closes it")
    expect((await id("mb1-output").textContent()) === "cm1-paste", "and is heard")

    await id("cm1-area").click({ button: "right", position: { x: 20, y: 20 } })
    await settled(page)
    await id("cm1-area").click({ position: { x: 250, y: 100 } })
    await snapshot("closed by a press in the area")
    expect(!(await present("cm1-popup")), "a plain press in the area closes it")
  },

  async listbox({ page, snapshot, id, attribute, focused }) {
    const key = async (name: string) => {
      await page.keyboard.press(name)
      await settled(page)
    }
    const output = () => id("lb1-output").textContent()
    expect((await attribute("lb1", "role")) === "listbox", "the list is a listbox")
    expect((await attribute("lb1", "tabindex")) === "0", "and one stop for Tab")
    expect((await attribute("lb1-Banana", "aria-selected")) === "true", "its value is chosen")

    await id("lb1").focus()
    await settled(page)
    await snapshot("focus in the list")
    expect((await focused()) === "lb1-Banana", "focus goes to the chosen item")
    expect((await attribute("lb1", "tabindex")) === "-1", "the list is then no stop of its own")
    await key("ArrowDown")
    expect((await focused()) === "lb1-Cherry", "ArrowDown passes a disabled item")
    await key(" ")
    await snapshot("another chosen")
    expect((await output()) === "Cherry", "Space chooses, one at a time")
    expect((await attribute("lb1-Banana", "aria-selected")) === "false", "the other is let go")
    await page.keyboard.type("ap")
    expect((await focused()) === "lb1-Apple", "typing finds an item")
    await key("Enter")
    expect((await output()) === "Apple", "Enter chooses too")
    await id("lb1-Grape").click()
    await settled(page)
    expect((await output()) === "Grape", "and a press")
    expect((await focused()) === "lb1-Grape", "which takes focus there")
    await id("lb1-Blueberry").click({ force: true })
    await settled(page)
    expect((await output()) === "Grape", "a disabled item is not chosen")

    expect((await attribute("lb2", "aria-multiselectable")) === "true", "a list of several")
    expect((await attribute("lb2-group", "aria-labelledby")) === "lb2-g-label", "a named group")
    await id("lb2-free").click()
    await id("lb2-team").click()
    await id("lb2-free").click()
    await snapshot("several, one taken away")
    expect((await attribute("lb2-team", "aria-selected")) === "true", "a press adds")
    expect((await attribute("lb2-free", "aria-selected")) === "false", "and takes away")
  },

  async combobox({ page, snapshot, id, present, attribute, focused }) {
    const key = async (name: string) => {
      await page.keyboard.press(name)
      await settled(page)
    }
    const output = () => id("cb1-output").textContent()
    // The highlighted item, as the caller hears it: what a page previews.
    const lit = () => id("cb1-lit").textContent()
    const submitted = () =>
      page.evaluate(() =>
        new FormData(document.querySelector<HTMLFormElement>('[data-testid="cb1-form"]')!).get(
          "pick"
        )
      )
    const shown = () =>
      page.evaluate(() =>
        [...document.querySelectorAll<HTMLElement>('[data-testid="cb1-popup"] [role="option"]')]
          .filter((each) => each.getClientRects().length > 0)
          .map((each) => each.id.replace("cb1-", ""))
          .join()
      )
    const text = () => id("cb1-input").inputValue()
    await id("cb1-input").scrollIntoViewIfNeeded()
    const scrolled = await page.evaluate(() => window.scrollY)
    expect((await attribute("cb1-input", "role")) === "combobox", "the input is a combobox")
    expect((await attribute("cb1-input", "aria-expanded")) === "false", "which is closed")

    await id("cb1-input").focus()
    await page.keyboard.type("ap")
    await settled(page)
    await snapshot("filtered by what is typed")
    // "Grape" holds it too.
    expect(
      (await shown()) === "Apple,Apricot,Grape",
      "typing opens the list on what holds the text"
    )
    expect((await focused()) === "cb1-input", "focus stays in the input")
    expect(
      (await attribute("cb1-input", "aria-activedescendant")) === "cb1-Apple",
      "which names the first shown item"
    )
    expect((await attribute("cb1-Apple", "data-highlighted")) === "", "the highlighted one")
    expect((await lit()) === "Apple", "the caller hears the highlight")
    expect((await page.evaluate(() => window.scrollY)) === scrolled, "the page has not moved")
    await key("ArrowDown")
    expect(
      (await attribute("cb1-input", "aria-activedescendant")) === "cb1-Apricot",
      "ArrowDown moves the highlight"
    )
    expect((await lit()) === "Apricot", "and the caller hears it move")
    await page.keyboard.type("x")
    await settled(page)
    await snapshot("nothing shown")
    expect((await shown()) === "", "nothing holds the text")
    expect((await lit()) === "none", "with nothing shown, none is highlighted")
    expect(await present("cb1-empty"), "and the list says so")
    await key("Backspace")
    expect(!(await present("cb1-empty")), "until something does again")

    await key("Enter")
    await snapshot("chosen by Enter")
    expect(!(await present("cb1-popup")), "Enter chooses the highlighted item and closes")
    expect((await output()) === "Apple", "the caller hears the value")
    expect((await lit()) === "none", "closed, none is highlighted")
    expect((await text()) === "Apple", "the input says it")
    expect((await submitted()) === "Apple", "the form submits it")
    expect((await focused()) === "cb1-input", "focus is still in the input")

    await key("ArrowDown")
    await snapshot("open on every item")
    expect(
      (await shown()) === "Apple,Apricot,Banana,Blueberry,Cherry,Grape",
      "opened, all are shown"
    )
    expect(
      (await attribute("cb1-input", "aria-activedescendant")) === "cb1-Apple",
      "on the chosen one"
    )
    expect((await attribute("cb1-Apple", "aria-selected")) === "true", "which is selected")
    expect((await lit()) === "Apple", "which the caller hears is highlighted")
    await page.keyboard.type("z")
    await settled(page)
    await key("Escape")
    expect(!(await present("cb1-popup")), "Escape closes")
    expect((await text()) === "Apple", "and the input says what is chosen again")

    await id("cb1-trigger").click()
    await settled(page)
    expect(await present("cb1-popup"), "the button opens the list")
    expect((await focused()) === "cb1-input", "with focus in the input")
    await id("cb1-Blueberry").click({ force: true })
    await settled(page)
    expect(await present("cb1-popup"), "a disabled item is not chosen")
    await id("cb1-Cherry").hover()
    expect((await attribute("cb1-Cherry", "data-highlighted")) === "", "the pointer highlights")
    expect((await lit()) === "Cherry", "which the caller hears")
    await id("cb1-Cherry").click()
    await snapshot("chosen by a press")
    expect((await output()) === "Cherry", "a press chooses")
    expect((await focused()) === "cb1-input", "and focus never left the input")

    await id("cb1-input").fill("")
    await settled(page)
    expect((await output()) === "none", "emptied, nothing is chosen")
    // At the page's corner: under the input, the open list may cover what is there.
    await page.mouse.click(2, 2)
    await snapshot("closed by a press outside")
    expect(!(await present("cb1-popup")), "a press outside closes the list")
  },

  async "combobox-handle"({ page, snapshot, id, focused }) {
    const told = (testid: string, wanted: string) =>
      page.waitForFunction(
        ([from, text]) => document.querySelector(`[data-testid="${from}"]`)?.textContent === text,
        [testid, wanted] as const
      )
    await id("cb9-move").click()
    await told("cb9-state", "open, none, empty")
    await snapshot("a combobox opened by its handle")
    expect((await focused()) === "cb9-input", "focus is in its input")
    await page.keyboard.type("pe")
    await told("cb9-state", "open, none, pe")
    await id("cb9-Pear").click()
    await told("cb9-state", "closed, Pear, Pear")
    await snapshot("an item chosen, which its handle follows")

    await id("ac9-move").click()
    await told("ac9-state", "open, empty")
    await snapshot("an autocomplete opened by its handle")
    expect((await focused()) === "ac9-input", "focus is in its input")
    await page.keyboard.type("App")
    await page.keyboard.press("Escape")
    await told("ac9-state", "closed, App")
    await snapshot("closed with the text as typed")
  },

  async "menu-more"({ page, snapshot, id, present, attribute, focused }) {
    const key = async (name: string) => {
      await page.keyboard.press(name)
      await settled(page)
    }
    const centre = (testid: string) =>
      id(testid).evaluate((element) => {
        const box = element.getBoundingClientRect()
        return { x: box.left + box.width / 2, y: box.top + box.height / 2 }
      })
    await id("mm1-trigger").evaluate((element) => element.scrollIntoView({ block: "center" }))

    // One press: down on the trigger, across to an item, and let go there.
    const from = await centre("mm1-trigger")
    await page.mouse.move(from.x, from.y)
    await page.mouse.down()
    await settled(page)
    expect(await present("mm1-popup"), "the menu opens as the button goes down")
    expect((await focused()) === "mm1-popup", "and has focus, not the pressed button")
    await page.waitForTimeout(250)
    const to = await centre("mm1-plain")
    await page.mouse.move(to.x, to.y, { steps: 4 })
    expect(
      (await attribute("mm1-plain", "data-highlighted")) === "",
      "the press travels to an item"
    )
    await page.mouse.up()
    await settled(page)
    expect(!(await present("mm1-popup")), "letting go there chooses it")

    await id("mm1-trigger").click()
    await snapshot("a modal menu open")
    expect(await present("mm1-popup"), "a plain press opens it, and its click does not close it")
    expect(
      (await page.evaluate(() => getComputedStyle(document.documentElement).overflow)) === "hidden",
      "a modal menu holds the page's scroll"
    )
    expect((await attribute("mm1-link", "role")) === "menuitem", "a link is an item")
    await id("mm1-outside").click()
    await snapshot("closed by a press that reached nothing")
    expect(!(await present("mm1-popup")), "a press outside closes it")
    expect((await id("mm1-output").textContent()) === "0", "and reaches nothing")
    await id("mm1-outside").click()
    await settled(page)
    expect((await id("mm1-output").textContent()) === "1", "the next press is the page's")

    await id("mm1-trigger").focus()
    await key("Enter")
    await key("End")
    expect((await focused()) === "mm1-link", "the arrows reach a link item")
    await key("Enter")
    expect(page.url().endsWith("#mm1-linked"), "Enter follows the link")
    expect(!(await present("mm1-popup")), "and closes the menu")

    expect((await attribute("vb1", "aria-orientation")) === "vertical", "a bar that is a column")
    await id("vb1-one").focus()
    await key("ArrowDown")
    expect((await focused()) === "vb1-two", "ArrowDown goes down its triggers")
    await key("ArrowRight")
    await snapshot("a column's menu open")
    expect((await focused()) === "vb1b-x", "ArrowRight opens the menu")
    expect(
      (await attribute("vb1b-positioner", "data-side")) === "inline-end",
      "beside its trigger, on the side the text runs to"
    )
    await key("ArrowLeft")
    expect((await focused()) === "vb1-two", "ArrowLeft closes it")
  },

  async placing({ page, snapshot, id, present, attribute, focused }) {
    const key = async (name: string) => {
      await page.keyboard.press(name)
      await settled(page)
    }
    const box = (testid: string) =>
      id(testid).evaluate((element) => {
        const { left, right, top, bottom, width } = element.getBoundingClientRect()
        return { left, right, top, bottom, width }
      })
    const variable = (testid: string, name: string) =>
      id(testid).evaluate(
        (element, wanted) => (element as HTMLElement).style.getPropertyValue(wanted),
        name
      )
    const placed = (testid: string) =>
      page.waitForFunction(
        (wanted) =>
          document
            .querySelector<HTMLElement>(`[data-testid="${wanted}"]`)
            ?.style.transform.startsWith("translate"),
        testid
      )
    // The trigger a little under the top of the view, wholly in it: a page scrolls by whole
    // pixels in WebKit while its boxes lie on parts of one, so a trigger brought to the very top
    // is a quarter of a pixel out, and the press that follows scrolls it in, one pixel.
    await id("pl1-trigger").evaluate((element) => {
      element.scrollIntoView({ block: "start" })
      window.scrollBy(0, -8)
    })
    // Nothing that opens here may move the page. A browser holds a page still by what is at the
    // top of the view (scroll anchoring), and moves the page when that has moved: the sections
    // above must be at rest.
    const scroll = () => page.evaluate(() => window.scrollY)
    const scrolled = await scroll()

    // A logical side, where the page reads right to left.
    await id("pl1-trigger").click()
    await placed("pl1-positioner")
    await snapshot("a logical side, right to left")
    expect(
      (await scroll()) === scrolled,
      `the page does not move as a popup opens at its end, got ${(await scroll()) - scrolled}`
    )
    expect(
      (await attribute("pl1-positioner", "data-side")) === "inline-end",
      "asked for by a logical side, it says a logical side"
    )
    expect((await attribute("pl1-popup", "data-side")) === "inline-end", "on its popup too")
    const beside = await box("pl1-trigger")
    const logical = await box("pl1-positioner")
    expect(
      Math.round(beside.left - logical.right) === 8,
      `the end of a line is its left there, got ${beside.left - logical.right}`
    )
    await key("Escape")
    expect(!(await present("pl1-popup")), "it closes")

    // Against another element than its trigger, and another one while it is open.
    await id("pl2-trigger").click()
    await placed("pl2-positioner")
    await snapshot("placed against another element")
    expect((await scroll()) === scrolled, "nor as the next one opens")
    const first = await box("pl2-first")
    const against = await box("pl2-positioner")
    expect(
      Math.round(against.left - first.left) === 0 && Math.round(against.top - first.bottom) === 4,
      `the popup is under the element its positioner names, got ${against.left - first.left} across and ${against.top - first.bottom} down`
    )
    expect(
      (await variable("pl2-positioner", "--anchor-width")) === `${first.width}px`,
      "and the geometry is that element's"
    )
    await id("pl2-move").click()
    await page.waitForFunction(() => {
      const left = (testid: string) =>
        document.querySelector(`[data-testid="${testid}"]`)!.getBoundingClientRect().left
      return Math.round(left("pl2-positioner") - left("pl2-second")) === 0
    })
    await snapshot("following another anchor")
    expect(await present("pl2-popup"), "open still, it went to the other element")
    const second = await box("pl2-second")
    expect(
      (await variable("pl2-positioner", "--anchor-width")) === `${second.width}px`,
      "whose geometry it has now"
    )
    await key("Escape")
    expect((await focused()) === "pl2-trigger", "focus goes back to its trigger all the same")

    // A combobox whose input is inside its popup: the button is the combobox.
    expect((await attribute("pl3-trigger", "role")) === "combobox", "the button is the combobox")
    expect((await attribute("pl3-trigger", "tabindex")) === null, "and a stop for Tab")
    expect((await attribute("pl3-trigger", "aria-haspopup")) === "dialog", "that opens a dialog")
    expect((await attribute("pl3-trigger", "aria-expanded")) === "false", "which is closed")
    await id("pl3-trigger").click()
    await placed("pl3-positioner")
    await snapshot("a combobox open on its input")
    expect((await focused()) === "pl3-input", "opened, its input has focus")
    const button = await box("pl3-trigger")
    const list = await box("pl3-positioner")
    expect(
      Math.round(list.left - button.left) === 0 && Math.round(list.top - button.bottom) === 4,
      "the popup is placed against the button, not against the input it holds"
    )
    expect(
      (await variable("pl3-positioner", "--anchor-width")) === `${button.width}px`,
      "--anchor-width is the button's"
    )
    expect((await box("pl3-popup")).width < 400, "and the popup is no wider than what it holds")
    expect((await attribute("pl3-popup", "role")) === "dialog", "the popup is a dialog")
    expect((await attribute("pl3-list", "role")) === "listbox", "around the list")
    expect(
      (await attribute("pl3-input", "aria-controls")) === (await attribute("pl3-list", "id")),
      "which the input names"
    )
    expect(
      (await attribute("pl3-trigger", "aria-controls")) === (await attribute("pl3-popup", "id")),
      "as the button names the popup"
    )
    expect((await attribute("pl3-trigger", "aria-expanded")) === "true", "which is open")
    await page.keyboard.type("ch")
    await settled(page)
    await snapshot("typed at, nothing highlighted")
    expect((await attribute("pl3-Apple", "hidden")) !== null, "typing filters the list")
    expect(
      (await attribute("pl3-input", "aria-activedescendant")) === null,
      "and highlights nothing, unless asked to"
    )
    await key("ArrowDown")
    expect(
      (await attribute("pl3-input", "aria-activedescendant")) === "pl3-Cherry",
      "an arrow goes to the first shown"
    )
    await key("Enter")
    await snapshot("chosen from inside its popup")
    expect(!(await present("pl3-popup")), "Enter chooses it and closes")
    expect((await id("pl3-output").textContent()) === "Cherry", "the caller hears the value")
    expect((await focused()) === "pl3-trigger", "and focus goes back to the button")
    await key("ArrowDown")
    expect(await present("pl3-popup"), "an arrow on the button opens it")
    expect((await focused()) === "pl3-input", "with focus in the input")
    expect((await id("pl3-input").inputValue()) === "", "which is empty: it is only what is sought")
    await key("Escape")
    expect(!(await present("pl3-popup")), "Escape closes")
    expect((await focused()) === "pl3-trigger", "and gives focus back to the button")
    await id("pl3-trigger").click()
    await settled(page)
    await page.mouse.click(2, 2)
    await snapshot("closed by a press outside")
    expect(!(await present("pl3-popup")), "a press outside closes it")
    await id("pl3-trigger").click()
    await settled(page)
    await key("Tab")
    expect(!(await present("pl3-popup")), "Tab from its input closes it")
    expect(
      (await focused()) === "pm1-trigger",
      "and goes on from the button, not from the popup at the page's end"
    )
  },

  // A popover's backdrop and arrow, what it holds of the page, the pointer opening it, and
  // what a positioner is asked beside a side and a gap.
  async "popover-more"({ page, snapshot, id, present, attribute, focused }) {
    const away = () => page.mouse.move(900, 700)
    const shown = (testid: string) => id(testid).waitFor({ state: "attached", timeout: 3000 })
    const gone = (testid: string) => id(testid).waitFor({ state: "detached", timeout: 3000 })
    const key = async (name: string) => {
      await page.keyboard.press(name)
      await settled(page)
    }
    const box = (testid: string) =>
      id(testid).evaluate((element) => {
        const { left, right, top, bottom, width, height } = element.getBoundingClientRect()
        return { left, right, top, bottom, width, height }
      })
    const placed = (testid: string) =>
      page.waitForFunction(
        (wanted) =>
          document
            .querySelector<HTMLElement>(`[data-testid="${wanted}"]`)
            ?.style.transform.startsWith("translate"),
        testid
      )
    const holding = () =>
      page.evaluate(() => ({
        locked: getComputedStyle(document.documentElement).overflow === "hidden",
        inert: document.querySelector('[data-testid="pm3-trigger"]')!.closest("[inert]") !== null,
      }))
    await id("pm1-trigger").evaluate((element) => element.scrollIntoView({ block: "center" }))
    await away()

    // Modal: a backdrop, an arrow, the page held.
    await id("pm1-trigger").click()
    await placed("pm1-positioner")
    await snapshot("a modal popover")
    expect((await attribute("pm1-backdrop", "data-open")) === "", "its backdrop says it is open")
    expect((await attribute("pm1-backdrop", "role")) === "presentation", "and is presentation")
    expect((await attribute("pm1-arrow", "data-side")) === "bottom", "its arrow says the side")
    expect((await attribute("pm1-arrow", "data-align")) === "center", "and the alignment")
    expect((await attribute("pm1-arrow", "aria-hidden")) === "true", "and is hidden from readers")
    const trigger = await box("pm1-trigger")
    const arrow = await box("pm1-arrow")
    const off = Math.abs(arrow.left + arrow.width / 2 - (trigger.left + trigger.width / 2))
    expect(off < 1, `the arrow points at the trigger's centre, off by ${off}`)
    expect((await focused()) === "pm1-first", `focus moves in, got ${await focused()}`)
    const modal = await holding()
    expect(modal.locked, "the page does not scroll under a modal popover")
    expect(modal.inert, "and the page behind it is inert")
    expect(
      (await page.evaluate(() => getComputedStyle(document.body).pointerEvents)) !== "none",
      "modality never sets pointer-events on the page"
    )
    await key("Shift+Tab")
    expect((await focused()) === "pm1-close", "Shift+Tab from the first wraps to the last")
    await key("Tab")
    expect((await focused()) === "pm1-first", "Tab from the last wraps to the first")
    await id("pm1-backdrop").click({ position: { x: 5, y: 5 } })
    await gone("pm1-popup")
    await snapshot("closed by a press on its backdrop")
    expect(!(await present("pm1-backdrop")), "the backdrop leaves with it")
    const free = await holding()
    expect(!free.locked && !free.inert, "the page is let go")

    // The pointer opens one whose trigger asks: nothing is held, focus stays.
    await id("pm1-trigger").focus()
    await id("pm2-trigger").hover()
    await shown("pm2-popup")
    await placed("pm2-positioner")
    await snapshot("a popover the pointer opened")
    expect((await focused()) === "pm1-trigger", "focus stays where it was")
    expect(
      (await attribute("pm2-trigger", "aria-expanded")) === "true",
      "the trigger says it is open"
    )
    await away()
    await gone("pm2-popup")
    // Long after the pointer opened it, a press closes it like any other.
    await id("pm2-trigger").hover()
    await shown("pm2-popup")
    await page.waitForTimeout(650)
    await id("pm2-trigger").click()
    await gone("pm2-popup")
    // A press still opens it, and then it is not the pointer's to close.
    await id("pm2-trigger").click()
    await shown("pm2-popup")
    await placed("pm2-positioner")
    await away()
    await page.waitForTimeout(300)
    await snapshot("the same popover, pressed")
    expect(await present("pm2-popup"), "the pointer leaving does not close one that was pressed")
    expect((await focused()) === "pm2-first", `focus moves in, got ${await focused()}`)
    await key("Shift+Tab")
    expect((await focused()) === "pm2-close", "it traps focus: Shift+Tab wraps to the last")
    await key("Tab")
    expect((await focused()) === "pm2-first", "and Tab to the first")
    const trapped = await holding()
    expect(!trapped.locked && !trapped.inert, "trapping focus holds nothing of the page")
    await key("Escape")
    await gone("pm2-popup")
    expect((await focused()) === "pm2-trigger", "focus goes back to its trigger")

    // What a positioner is asked: fixed, a gap from a function, a side it must keep.
    await id("pm3-trigger").click()
    await placed("pm3-positioner")
    await snapshot("placed as its positioner asks")
    expect(
      (await id("pm3-positioner").evaluate((element) => getComputedStyle(element).position)) ===
        "fixed",
      "the positioner is fixed"
    )
    expect((await attribute("pm3-positioner", "data-side")) === "top", "on the side asked for")
    const anchor = await box("pm3-trigger")
    const above = await box("pm3-positioner")
    expect(
      Math.abs(anchor.top - above.bottom - anchor.height) < 1,
      `the gap is what the function gave, the anchor's height: ${anchor.top - above.bottom} for ${anchor.height}`
    )
    expect(Math.abs(above.left - anchor.left) < 1, "aligned to the anchor's start")
    await key("Escape")
    await gone("pm3-popup")
  },

  async "navigation-handle"({ page, snapshot, id, focused }) {
    const told = (wanted: string) =>
      page.waitForFunction(
        (text) => document.querySelector('[data-testid="nm9-state"]')?.textContent === text,
        wanted
      )
    await id("nm9-move").click()
    await told("open, docs")
    await snapshot("an item's content shown by the menu's handle")
    expect((await focused()) === "nm9-move", "focus stays where it was")
    await page.keyboard.press("Escape")
    await told("closed, none")
    await snapshot("closed by Escape, which its handle follows")
  },

  async toolbar({ page, snapshot, id, attribute, focused }) {
    const key = async (name: string) => {
      await page.keyboard.press(name)
      await settled(page)
    }
    const output = () => id("tg1-output").textContent()
    const stops = async (ids: readonly string[]) =>
      (await Promise.all(ids.map((each) => attribute(each, "tabindex")))).join(" ")
    // One stop for Tab from the start, as Base UI's: the first that can take focus.
    for (const [ids, expected, said] of TAB_STOPS) {
      expect((await stops(ids)) === expected, said)
    }
    expect((await attribute("tg1", "role")) === "group", "a toggle group is a group")
    expect((await attribute("tg1-left", "aria-pressed")) === "true", "its value is pressed")

    await id("tg1-left").focus()
    await key("ArrowRight")
    expect((await focused()) === "tg1-centre", "ArrowRight goes to the next toggle")
    await key("ArrowRight")
    expect((await focused()) === "tg1-right", "past a disabled one")
    await key("ArrowRight")
    expect((await focused()) === "tg1-left", "and round")
    await snapshot("focus in the group")
    expect((await attribute("tg1-left", "tabindex")) === "0", "the group is one stop")
    expect((await attribute("tg1-right", "tabindex")) === "-1", "at the toggle focus is on")
    await key("ArrowRight")
    await key(" ")
    await snapshot("another pressed")
    expect((await output()) === "centre", "a press takes the place of the other")
    expect((await attribute("tg1-left", "aria-pressed")) === "false", "one at a time")
    await key(" ")
    await settled(page)
    expect((await output()) === "", "pressed again, none is")

    // A toggle's own refusal keeps the group as it was; one with no value is its own.
    expect((await attribute("tg2-own", "aria-pressed")) === "true", "a toggle with no value")
    await id("tg2-kept").click()
    await settled(page)
    expect((await attribute("tg2-kept", "aria-pressed")) === "false", "is kept by its refusal")
    await id("tg2-own").click()
    await settled(page)
    await snapshot("a refused toggle and one of its own")
    expect((await attribute("tg2-own", "aria-pressed")) === "false", "keeps its own pressed")
    expect((await attribute("tg2-kept", "aria-pressed")) === "false", "apart from the group's")

    expect((await attribute("tb1", "role")) === "toolbar", "a toolbar")
    expect((await attribute("tb1-line", "aria-orientation")) === "vertical", "its line stands")
    await id("tb1-save").focus()
    await key("ArrowRight")
    expect((await focused()) === "tb1-link", "the arrows pass a disabled button")
    await key("ArrowRight")
    expect((await focused()) === "tb1-zoom", "and reach an input")
    await key("Home")
    await key("ArrowRight")
    expect((await focused()) === "tb1-zoom", "whose arrows are its own inside its text")
    await key("End")
    await key("ArrowRight")
    expect((await focused()) === "tb1-bold", "until the caret is at the end")
    await key(" ")
    await key("ArrowRight")
    await key(" ")
    await snapshot("toggles in a toolbar")
    expect((await attribute("tb1-bold", "aria-pressed")) === "true", "a group in it holds several")
    expect((await attribute("tb1-italic", "aria-pressed")) === "true", "each pressed")
    await key("ArrowRight")
    expect((await focused()) === "tb1-pin", "out of the group, on along the toolbar")
    await key("Enter")
    expect((await attribute("tb1-pin", "aria-pressed")) === "true", "a toggle of its own")
    await key("ArrowRight")
    expect((await focused()) === "tb1-save", "and round")
    expect((await attribute("tb1-pin", "tabindex")) === "-1", "one stop for the whole toolbar")

    // A disabled group disables what is inside it, as a disabled toolbar does.
    expect((await attribute("tb2-set", "data-disabled")) === "", "a disabled group says it")
    expect((await attribute("tb2-cut", "aria-disabled")) === "true", "and so does a button in it")
    expect((await attribute("tb2-help", "aria-disabled")) === "true", "and a link in it")
    expect((await attribute("tb2-mark", "disabled")) === "", "and a toggle in it is disabled")
    expect((await attribute("tb2-first", "aria-disabled")) === null, "what is outside is not")
    await id("tb2-first").focus()
    await key("ArrowRight")
    expect((await focused()) === "tb2-cut", "the arrows reach a button that keeps focus")
    await key("Enter")
    await key("ArrowRight")
    expect((await focused()) === "tb2-help", "and a link")
    await key("Enter")
    await snapshot("a disabled group in a toolbar")
    expect(!page.url().endsWith("#tb2-help"), "which a press does not follow")
    await key("ArrowRight")
    expect((await focused()) === "tb2-last", "and pass a disabled toggle")
  },

  async "scroll-area"({ page, snapshot, id, present, attribute }) {
    const box = (testid: string) =>
      id(testid).evaluate((element) => {
        const { top, left, width, height } = element.getBoundingClientRect()
        return { top, left, width, height }
      })
    await id("sa1").scrollIntoViewIfNeeded()
    await snapshot("nothing to scroll")
    expect(!(await present("sa1-y")), "with nothing to scroll there is no scrollbar")
    expect((await attribute("sa1-view", "tabindex")) === null, "and the viewport is no stop")

    await id("sa1-grow").click()
    await page.waitForSelector('[data-testid="sa1-y-thumb"]')
    await settled(page)
    await snapshot("content that grew")
    expect(await present("sa1-x"), "content that grows late brings its scrollbars")
    expect(await present("sa1-corner"), "and the corner where they meet")
    // Where they lie is the library's: the page's stylesheet says how thick and what colour.
    const whole = await box("sa1")
    const side = await box("sa1-y")
    const foot = await box("sa1-x")
    const meet = await box("sa1-corner")
    const near = (a: number, b: number) => Math.abs(a - b) < 0.5
    // The area has a border of one pixel.
    const inner = {
      top: whole.top + 1,
      left: whole.left + 1,
      right: whole.left + whole.width - 1,
      bottom: whole.top + whole.height - 1,
    }
    expect(
      near(side.top, inner.top) && near(side.left + side.width, inner.right),
      "a scrollbar is placed along the area's far edge"
    )
    expect(
      near(foot.left, inner.left) && near(foot.top + foot.height, inner.bottom),
      "the other along its bottom"
    )
    expect(
      near(meet.left + meet.width, inner.right) &&
        near(meet.top + meet.height, inner.bottom) &&
        meet.width === 10 &&
        meet.height === 10,
      `the corner where they meet, as big as they are thick (${meet.width}x${meet.height})`
    )
    expect(
      near(side.top + side.height, meet.top) && near(foot.left + foot.width, meet.left),
      "and each stops short of it"
    )
    const thumb = await box("sa1-y-thumb")
    // 120 of 480 pixels are seen: a quarter of a track of 108 (the corner taken off).
    expect(
      Math.abs(thumb.height - 27) <= 1.5,
      `the thumb is the share that is seen (${thumb.height})`
    )

    await id("sa1-view").evaluate((element) => void (element.scrollTop = 360))
    await page.waitForFunction(
      () => document.querySelector('[data-testid="sa1"]')?.hasAttribute("data-scrolling") === true
    )
    const moved = await box("sa1-y-thumb")
    expect(Math.abs(moved.top - thumb.top - 81) <= 1.5, "and moves with the scroll, to its end")
    await page.waitForFunction(
      () => document.querySelector('[data-testid="sa1"]')?.hasAttribute("data-scrolling") === false
    )
    await snapshot("scrolled")

    // A drag of the horizontal thumb, by a real pointer.
    const across = await box("sa1-x-thumb")
    await page.mouse.move(across.left + across.width / 2, across.top + 4)
    await page.mouse.down()
    await page.mouse.move(across.left + across.width / 2 + 40, across.top + 4, { steps: 4 })
    await page.mouse.up()
    const left = await id("sa1-view").evaluate((element) => element.scrollLeft)
    expect(left > 100, `dragging a thumb scrolls the viewport (${left})`)
    await page.waitForFunction(
      () => document.querySelector('[data-testid="sa1"]')?.hasAttribute("data-scrolling") === false
    )

    await id("sa1-grow").click()
    await page.waitForSelector('[data-testid="sa1-y"]', { state: "detached" })
    await snapshot("nothing to scroll again")
    expect(!(await present("sa1-corner")), "content that shrinks takes them away")

    // A row of pictures that load late, as shadcn/ui's horizontal example draws it: no content
    // part, the horizontal scrollbar inside the viewport, padding on the area. The viewport and
    // the row keep their size as the pictures arrive, and only what overflows the row grows;
    // the thumb must follow it all the same.
    const thumbAgainstArithmetic = () =>
      page.evaluate(() => {
        const view = document.querySelector<HTMLElement>('[data-testid="sa2-view"]')!
        const track = document.querySelector<HTMLElement>('[data-testid="sa2-x"]')
        const handle = document.querySelector<HTMLElement>('[data-testid="sa2-x-thumb"]')
        if (!track || !handle) return { drawn: false, width: 0, share: 0, whole: view.scrollWidth }
        // The seen share of what the viewport shows, no longer than the track (no padding on
        // the scrollbar, no margin on the thumb in this page).
        const seen = view.clientWidth
        const share = Math.min(track.offsetWidth, seen) * (seen / view.scrollWidth)
        return {
          drawn: true,
          width: handle.getBoundingClientRect().width,
          share,
          whole: view.scrollWidth,
        }
      })
    const before = await thumbAgainstArithmetic()
    expect(!before.drawn, "a row that fits its area has no scrollbar before its pictures load")
    await id("sa2-load").click()
    await page.waitForFunction(() =>
      [1, 2, 3].every((each) => {
        const picture = document.querySelector<HTMLImageElement>(
          `[data-testid="sa2-picture-${each}"]`
        )
        return picture?.complete && picture.naturalWidth > 0
      })
    )
    await settled(page)
    let after = await thumbAgainstArithmetic()
    for (
      let tries = 0;
      tries < 20 && !(after.drawn && Math.abs(after.width - after.share) <= 1);
      tries++
    ) {
      await page.waitForTimeout(50)
      after = await thumbAgainstArithmetic()
    }
    // The first area's shrinking moved its scroll back, and it says so for a moment: how long the
    // pictures took decides whether that moment is over, so it is waited out before the page is
    // compared (one subject was still in it on a shared runner, and the others were not).
    await page.waitForFunction(
      () => document.querySelector('[data-fixture="scroll-area"] [data-scrolling]') === null
    )
    await snapshot("pictures loaded late")
    expect(after.whole === 496, `the row is three pictures and two gaps wide (${after.whole})`)
    expect(
      after.drawn && Math.abs(after.width - after.share) <= 1,
      `and the thumb follows the pictures that loaded (${after.width} against ${after.share})`
    )
  },

  async "navigation-menu"({ page, snapshot, id, present, attribute, focused }) {
    const key = async (name: string) => {
      await page.keyboard.press(name)
      await settled(page)
    }
    const popupWidth = () =>
      id("nm1-popup").evaluate((element) => element.style.getPropertyValue("--popup-width"))
    await id("nm1").evaluate((element) => element.scrollIntoView({ block: "start" }))
    expect(
      (await attribute("nm1-products", "aria-expanded")) === "false",
      "a trigger says it is closed"
    )
    expect(
      (await attribute("nm1-pricing", "aria-current")) === "page",
      "the reader's page is marked"
    )

    await id("nm1-products").focus()
    await key("Enter")
    await snapshot("an item open")
    expect(await present("nm1-products-content"), "Enter shows the item's content")
    expect((await attribute("nm1-products", "aria-expanded")) === "true", "its trigger says so")
    expect((await focused()) === "nm1-products", "and keeps focus")
    expect((await popupWidth()) === "200px", "the popup is given the content's size")
    const inside = await id("nm1-products-content").evaluate(
      (element) => element.parentElement?.getAttribute("data-testid") === "nm1-viewport"
    )
    expect(inside, "the content is drawn in the shared viewport, with nothing around it")

    await key("Tab")
    expect((await focused()) === "nm1-apps", "Tab goes into the content")
    await key("Tab")
    expect((await focused()) === "nm1-tools", "through it")
    await key("Tab")
    expect((await focused()) === "nm1-docs", "and on to what follows the trigger")
    expect(!(await present("nm1-popup")), "the content has gone")

    const scrolled = await page.evaluate(() => window.scrollY)
    await key("ArrowDown")
    await snapshot("another item, from the keyboard")
    expect((await focused()) === "nm1-guide", "the arrow into a content opens it and goes in")
    expect(
      (await page.evaluate(() => window.scrollY)) === scrolled,
      "and the page stays where it is: focus does not go looking for a content not yet placed"
    )
    expect((await popupWidth()) === "120px", "the popup takes this content's size")
    await key("Escape")
    expect((await focused()) === "nm1-docs", "Escape closes it and gives focus to its trigger")
    await key("ArrowRight")
    expect((await focused()) === "nm1-pricing", "the arrows go along the list, links too")
    await key("ArrowLeft")
    await key("ArrowLeft")
    expect((await focused()) === "nm1-products", "and back")

    await id("nm1-products").click()
    await settled(page)
    expect(await present("nm1-products-content"), "a press shows an item")
    await id("nm1-docs").click()
    await page.waitForSelector('[data-testid="nm1-products-content"]', { state: "detached" })
    await snapshot("moved to the next item")
    expect(await present("nm1-docs-content"), "a press on another trigger shows that one")
    expect(
      (await attribute("nm1-docs-content", "data-activation-direction")) === "right",
      "which says where it came from"
    )
    expect((await popupWidth()) === "120px", "in the same popup, resized")
    await id("nm1-guide").click()
    await settled(page)
    expect(!(await present("nm1-popup")), "a followed link closes the menu")
    expect(page.url().endsWith("#guide"), "and is followed")

    await id("nm1-products").hover()
    await page.waitForSelector('[data-testid="nm1-products-content"]')
    await snapshot("opened by the pointer")
    // Into the content, which React draws from its item through a portal: the popup around it
    // still hears the pointer arrive, and the close the trigger scheduled is called off.
    await id("nm1-apps").hover()
    await page.waitForTimeout(300)
    expect(await present("nm1-products-content"), "the pointer on the content keeps it open")
    await page.mouse.move(2, 2)
    await page.waitForSelector('[data-testid="nm1-popup"]', { state: "detached" })
    expect(!(await present("nm1-products-content")), "the pointer leaving closes it")
  },

  async virtual({ page, snapshot, id, present, attribute, focused }) {
    const key = async (name: string) => {
      await page.keyboard.press(name)
      await settled(page)
    }
    const drawn = () =>
      page.evaluate(() => document.querySelectorAll('[data-testid="vl1"] [role="option"]').length)
    // Focus is on a row the moment it is in the page; what a framework draws for it (that it
    // is highlighted) comes with its next render. Under load that is not at once.
    const until = async (testid: string) => {
      await page.waitForFunction(
        (wanted) => document.activeElement?.getAttribute("data-testid") === wanted,
        testid
      )
      await settled(page)
    }
    await id("vl1").scrollIntoViewIfNeeded()
    const scrolled = await page.evaluate(() => window.scrollY)
    expect((await drawn()) <= 13, "a window of the ten thousand rows is in the page")
    expect(
      (await attribute("vl1-3", "aria-setsize")) === "10000",
      "each row says how many there are"
    )
    expect((await attribute("vl1-3", "aria-posinset")) === "4", "and its place among them")

    await id("vl1").focus()
    await settled(page)
    expect((await focused()) === "vl1-0", "focus goes to the first row")
    await key("End")
    await until("vl1-9999")
    await snapshot("the last of ten thousand rows")
    expect((await drawn()) <= 13, "End brings the last row in, and still only a window is drawn")
    expect(!(await present("vl1-0")), "the first rows have gone")
    await key("ArrowUp")
    expect((await focused()) === "vl1-9998", "the arrows go on from there")
    // Pressed as a person types, one key on the heels of the other, not each once the page has
    // drawn the last: with ten thousand rows a slow machine takes longer than the pause between
    // two words to draw a letter, and the letters are still one word by when they were pressed.
    await Promise.all("row 4321".split("").map((letter) => page.keyboard.press(letter)))
    await until("vl1-4321")
    expect(
      (await attribute("vl1-4321", "data-highlighted")) === "",
      "typing a name finds a row far away"
    )
    await page.waitForTimeout(600)
    await key(" ")
    await snapshot("a row far away chosen")
    expect((await attribute("vl1-4321", "aria-selected")) === "true", "Space chooses it")
    expect((await page.evaluate(() => window.scrollY)) === scrolled, "the page has not moved")

    await id("cp1-input").focus()
    expect(
      (await attribute("cp1-input", "aria-expanded")) === "true",
      "a palette's list is always there"
    )
    await page.keyboard.type("p")
    await settled(page)
    const shown = () =>
      page.evaluate(() =>
        [...document.querySelectorAll<HTMLElement>('[data-testid="cp1-list"] [role="option"]')]
          .filter((each) => each.getClientRects().length > 0)
          .map((each) => each.id.replace("cp1-", ""))
          .join()
      )
    expect((await shown()) === "Open,Print", "typing filters it")
    expect(
      (await attribute("cp1-input", "aria-activedescendant")) === "cp1-Open",
      "the first shown is highlighted"
    )
    await key("ArrowDown")
    await key("Enter")
    await snapshot("a command chosen")
    expect(
      (await id("cp1-output").textContent()) === "Print",
      "Enter tells the caller what was chosen"
    )
    expect((await id("cp1-input").inputValue()) === "p", "and the input keeps what was typed")
    await page.keyboard.type("zz")
    await settled(page)
    expect(await present("cp1-empty"), "nothing found is said")

    expect(
      (await attribute("fcb-label", "for")) === (await attribute("fcb-input", "id")),
      "a field's label is for its combobox's input"
    )
    expect((await attribute("fcb-input", "aria-required")) === "true", "which says it is required")
    expect(!(await present("fcb-clear")), "with nothing to clear there is no clear button")
    await id("fcb-label").click()
    expect((await focused()) === "fcb-input", "a press on the label goes to the input")
    await page.keyboard.type("os")
    await settled(page)
    await key("Enter")
    await snapshot("a combobox in a field, chosen")
    expect((await id("fcb-input").inputValue()) === "Oslo", "an item chosen is the input's text")
    expect(await present("fcb-clear"), "and can be cleared")
    await id("fcb-clear").click()
    await settled(page)
    expect((await id("fcb-input").inputValue()) === "", "the clear button empties it")
    expect((await focused()) === "fcb-input", "and leaves focus in the input")
    expect(!(await present("fcb-clear")), "then goes")

    const sent = () =>
      page.evaluate(() =>
        new FormData(document.querySelector<HTMLFormElement>('[data-testid="cbm-form"]')!)
          .getAll("tags")
          .join()
      )
    expect(await present("cbm-chip-New"), "several values are chips beside the input")
    expect((await sent()) === "New", "each is sent with the form")
    await id("cbm-input").focus()
    await page.keyboard.type("pr")
    await settled(page)
    await key("Enter")
    await snapshot("a second value chosen")
    expect(await present("cbm-chip-Print"), "an item chosen is added")
    expect(await present("cbm-popup"), "and the list stays open")
    expect((await id("cbm-input").inputValue()) === "", "what was typed has been used")
    expect((await attribute("cbm-Print", "aria-selected")) === "true", "the item says it is chosen")
    expect((await sent()) === "New,Print", "both are sent")
    await key("Backspace")
    expect(
      (await focused()) === "cbm-chip-Print",
      "Backspace in the empty input goes onto the last chip"
    )
    expect(await present("cbm-chip-Print"), "and takes nothing away unseen")
    expect(!(await present("cbm-popup")), "the list closes as focus leaves the input")
    await key("ArrowLeft")
    expect((await focused()) === "cbm-chip-New", "the arrows go between the chips")
    await key("ArrowRight")
    await key("ArrowRight")
    expect((await focused()) === "cbm-input", "and forward from the last back to the input")
    await key("ArrowLeft")
    expect((await focused()) === "cbm-chip-Print", "as the arrow back goes from its start")
    await snapshot("a chip with focus")
    await key("Backspace")
    expect(!(await present("cbm-chip-Print")), "Backspace on a chip takes it away")
    expect((await focused()) === "cbm-chip-New", "and focus goes to the one before")
    await key("ArrowRight")
    expect((await focused()) === "cbm-input", "which is the last now")
    await id("cbm-remove-New").click()
    await settled(page)
    await snapshot("no value left")
    expect(!(await present("cbm-chip-New")), "a chip's button takes its value away")
    expect((await focused()) === "cbm-input", "and leaves focus in the input")
    expect((await sent()) === "", "with none chosen, nothing is sent")
  },

  // A command list over ten thousand rows, of which the caller draws a window.
  async "command-virtual"({ page, snapshot, id, present, attribute, focused }) {
    const key = async (name: string) => {
      await page.keyboard.press(name)
      await settled(page)
    }
    const drawn = () =>
      page.evaluate(
        () => document.querySelectorAll('[data-testid="vc1-list"] [role="option"]').length
      )
    const active = () => attribute("vc1-input", "aria-activedescendant")
    // A row the keys asked for takes the highlight as it is drawn; what a framework draws for
    // it comes with its next render, which under load is not at once.
    const until = async (testid: string) => {
      await page.waitForFunction(
        (wanted) =>
          document.querySelector(`[data-testid="${wanted}"]`)?.hasAttribute("data-highlighted"),
        testid
      )
      await settled(page)
    }
    await id("vc1").scrollIntoViewIfNeeded()
    const scrolled = await page.evaluate(() => window.scrollY)
    expect((await drawn()) <= 13, "a window of the ten thousand rows is in the page")
    expect(
      (await attribute("vc1-3", "aria-setsize")) === "10000",
      "each row says how many there are"
    )
    expect((await attribute("vc1-3", "aria-posinset")) === "4", "and its place among them")
    expect(
      (await attribute("vc1-0", "data-highlighted")) === "",
      "the first place is highlighted from the start"
    )

    await id("vc1-input").focus()
    await settled(page)
    expect((await active()) === "vc1-0", "the input names it once it has focus")
    await key("ArrowUp")
    await until("vc1-9999")
    await snapshot("the last of ten thousand commands")
    expect((await active()) === "vc1-9999", "a step back from the first goes round to the last")
    expect((await drawn()) <= 13, "which is brought in, and still only a window is drawn")
    expect(!(await present("vc1-0")), "the first rows have gone")
    expect((await focused()) === "vc1-input", "focus stays in the input")
    expect(
      (await attribute("vc1-9999", "aria-posinset")) === "10000",
      "the row says its place among them all"
    )
    await key("ArrowUp")
    expect((await active()) === "vc1-9998", "the arrows go on from there")
    await key("Enter")
    expect((await id("vc1-output").textContent()) === "Row 9998", "Enter runs it")

    await page.keyboard.type("zz")
    await until("vc1-0")
    await snapshot("typed at, over ten thousand")
    expect(
      (await page.evaluate(
        () => document.querySelectorAll('[data-testid="vc1-list"] [hidden]').length
      )) === 0,
      "the caller filters: every row drawn is shown"
    )
    expect((await active()) === "vc1-0", "what is typed puts the highlight on the first place")
    await key("ArrowDown")
    expect((await active()) === "vc1-1", "and the arrows go on from it")
    expect((await page.evaluate(() => window.scrollY)) === scrolled, "the page has not moved")
  },

  async widgets({ page, snapshot, id, attribute, focused }) {
    const key = async (name: string) => {
      await page.keyboard.press(name)
      await settled(page)
    }
    const cell = (index: number) =>
      id(`otp1-${index}`).evaluate((element) => ({
        // Its own text, whatever a framework keeps around it.
        text: [...element.childNodes]
          .filter((each) => each.nodeType === 3)
          .map((each) => each.nodeValue)
          .join("")
          .trim(),
        caret: element.querySelector(".otp-caret") !== null,
      }))
    const sent = () =>
      page.evaluate(() =>
        new FormData(document.querySelector<HTMLFormElement>('[data-testid="otp1-form"]')!).get(
          "code"
        )
      )
    await id("otp1").scrollIntoViewIfNeeded()
    expect(
      (await attribute("otp1-input", "autocomplete")) === "one-time-code",
      "the code is one input a phone can fill"
    )
    expect((await attribute("otp1-input", "id")) === "otp1-entry", "its input keeps the page's id")
    await id("otp1-input").focus()
    await settled(page)
    expect((await attribute("otp1-0", "data-active")) === "", "focused, the first cell is active")
    expect((await cell(0)).caret, "and shows a caret while it is empty")
    await page.keyboard.type("12")
    await settled(page)
    await snapshot("two characters in")
    expect((await cell(0)).text === "1", "a cell shows its character")
    expect(!(await cell(0)).caret, "and no caret once it has one")
    expect((await attribute("otp1-1", "data-filled")) === "", "a filled cell says so")
    expect((await attribute("otp1-2", "data-active")) === "", "the next cell is the active one")
    expect((await cell(2)).caret, "with the caret")
    await page.keyboard.type("x")
    await settled(page)
    expect((await sent()) === "12", "what a code cannot hold never goes in")
    await page.keyboard.type("34")
    await settled(page)
    await snapshot("every character in")
    expect((await id("otp1-output").textContent()) === "1234", "the caller hears the finished code")
    expect((await attribute("otp1", "data-complete")) === "", "the code says it is complete")
    expect((await sent()) === "1234", "and it is sent with the form")
    await key("Backspace")
    expect((await cell(3)).text === "", "Backspace takes the last character")
    expect((await attribute("otp1", "data-complete")) === null, "and it is complete no more")

    // What each code takes, given by its mode or by a pattern: the adapters pass both through.
    const typed = (testid: string) =>
      id(`${testid}-input`).evaluate((element) => (element as HTMLInputElement).value)
    const shown = (testid: string, index: number) =>
      id(`${testid}-${index}`).evaluate((element) => element.textContent!.trim())
    await id("otp2-input").focus()
    await settled(page)
    await page.keyboard.type("1")
    await settled(page)
    expect((await typed("otp2")) === "", "a code of letters refuses a digit")
    await page.keyboard.type("k")
    await settled(page)
    expect((await typed("otp2")) === "k", "and takes a letter")
    expect((await shown("otp2", 0)) === "k", "which its first cell shows")
    await id("otp3-input").focus()
    await settled(page)
    await page.keyboard.type("G")
    await settled(page)
    expect((await typed("otp3")) === "", "a pattern refuses what it does not match")
    await page.keyboard.type("A7")
    await settled(page)
    await snapshot("codes by mode and pattern")
    expect((await typed("otp3")) === "A7", "and takes what it does")
    expect((await shown("otp3", 0)) === "A" && (await shown("otp3", 1)) === "7", "each in its cell")

    const share = () => attribute("rs1-bar", "aria-valuenow")
    const width = (testid: string) =>
      id(testid).evaluate((element) => Math.round(element.getBoundingClientRect().width))
    expect(
      (await attribute("rs1-bar", "role")) === "separator",
      "a bar between panels is a separator"
    )
    expect((await attribute("rs1-bar", "aria-orientation")) === "vertical", "which stands")
    expect((await share()) === "25", "and says the share of the panel before it")
    expect((await width("rs1-a")) === 100, "the panels share what the bar leaves")
    await id("rs1-bar").focus()
    await key("ArrowRight")
    await snapshot("moved by an arrow")
    expect((await share()) === "35", "an arrow moves the bar")
    expect(
      (await id("rs1-output").textContent()) === "35,65",
      "the caller hears each panel's share"
    )
    expect((await width("rs1-a")) === 140, "and the panels follow")
    const bar = await id("rs1-bar").evaluate((element) => {
      const box = element.getBoundingClientRect()
      return { x: box.left + box.width / 2, y: box.top + box.height / 2 }
    })
    await page.mouse.move(bar.x, bar.y)
    await page.mouse.down()
    await page.mouse.move(bar.x + 40, bar.y, { steps: 4 })
    await page.mouse.up()
    await settled(page)
    await snapshot("dragged")
    expect((await share()) === "45", "a drag moves it as far as the pointer goes")
    expect((await focused()) === "rs1-bar", "and leaves focus on the bar")
    await key("Home")
    expect((await share()) === "10", "Home takes the panel to its least")

    // Panels known by their id, a size in pixels, and a panel that folds.
    const main = () => attribute("rs2-bar", "aria-valuenow")
    const laidOut = () => id("rs2-output").textContent()
    const folded = async () => (await attribute("rs2-side", "data-collapsed")) === ""
    expect((await attribute("rs2-main", "id")) === "rs2-main", "a panel's id is its element's")
    expect((await main()) === "75", "a layout by id gives each panel its share")
    expect((await width("rs2-side")) === 100, "and the panels are drawn at it")
    await id("rs2-bar").focus()
    await key("ArrowRight")
    expect((await width("rs2-side")) === 60, "a panel stops at its least, given in pixels")
    expect((await laidOut()) === "rs2-main:85,rs2-side:15", "the caller hears the layout by id")
    expect((await id("rs2-side-size").textContent()) === "15", "and the panel its own share")
    await key("ArrowRight")
    await snapshot("folded by an arrow")
    expect(await folded(), "an arrow past its least folds a collapsible panel")
    expect((await width("rs2-side")) === 20, "to its folded size, in pixels")
    expect((await main()) === "95", "and the bar says so")
    await key("Enter")
    expect(!(await folded()), "Enter opens it again")
    expect((await width("rs2-side")) === 60, "to what it had")
    await key("Enter")
    expect(await folded(), "and folds it")
    await key("Enter")
    const splitBar = await id("rs2-bar").evaluate((element) => {
      const box = element.getBoundingClientRect()
      return { x: box.left + box.width / 2, y: box.top + box.height / 2 }
    })
    await page.mouse.move(splitBar.x, splitBar.y)
    await page.mouse.down()
    await page.mouse.move(splitBar.x + 30, splitBar.y, { steps: 6 })
    await settled(page)
    expect(await folded(), "dragged halfway past its least, it folds")
    await page.mouse.move(splitBar.x, splitBar.y, { steps: 6 })
    await page.mouse.up()
    await settled(page)
    expect(!(await folded()), "and dragged halfway back, it opens")
    expect((await width("rs2-side")) >= 60, "at its least or more")
    await id("rs2-collapse").click()
    await settled(page)
    expect(await folded(), "the caller folds it from outside")
    await id("rs2-resize").click()
    await settled(page)
    await snapshot("resized from outside")
    expect(!(await folded()), "and gives it a size")
    expect((await width("rs2-side")) === 120, "in pixels")
  },

  async pieces({ page, snapshot, id, attribute }) {
    const key = async (name: string) => {
      await page.keyboard.press(name)
      await settled(page)
    }
    /** Waits for what a scroll or a timer brings: neither is done when the press returns. */
    const until = async (read: () => Promise<unknown>, wanted: unknown, message: string) => {
      const from = Date.now()
      let got = await read()
      while (got !== wanted && Date.now() - from < 3000) {
        await page.waitForTimeout(25)
        got = await read()
      }
      expect(got === wanted, `${message} (it is ${String(got)})`)
      await settled(page)
    }
    await id("qr1").scrollIntoViewIfNeeded()
    expect((await attribute("qr1-frame", "role")) === "img", "a code is an image")
    expect(
      (await attribute("qr1-frame", "viewBox")) === "0 0 25 25",
      "a module to the unit, in the smallest version that holds the text"
    )
    expect(
      ((await attribute("qr1-pattern", "d")) ?? "").startsWith("M0 0h7v1h-7z"),
      "its dark modules are one path, from the finder in the corner"
    )
    const drawn = await id("qr1-frame").evaluate((element) => element.getBoundingClientRect().width)
    expect(drawn === 96, `the drawing fills what the design gives it (${drawn})`)

    const tall = () => id("au1").evaluate((element) => element.getBoundingClientRect().height)
    expect((await tall()) === 30, `a text area begins a line tall (${await tall()})`)
    await id("au1").focus()
    await page.keyboard.type("one")
    await key("Enter")
    await page.keyboard.type("two")
    await until(tall, 50, "it grows with its text")
    await snapshot("a text area two lines tall")
    for (let line = 0; line < 6; line++) await page.keyboard.press("Enter")
    await until(tall, 120, "and stops at what the design allows")
    await key("ControlOrMeta+a")
    await key("Backspace")
    await until(tall, 30, "and shrinks again when the text goes")

    const slide = () => id("cr1-output").textContent()
    expect((await attribute("cr1", "role")) === "region", "a carousel is a region")
    expect((await attribute("cr1", "aria-roledescription")) === "carrousel", "called so")
    expect((await attribute("cr1-0", "aria-roledescription")) === "diapositive", "of slides")
    expect(
      (await attribute("cr2-0", "aria-roledescription")) === "slide",
      "in English where the page gives no word"
    )
    // What the page writes on a part itself wins over the part's word.
    expect((await attribute("cr2", "aria-roledescription")) === "gallery", "the page's own kept")
    expect((await attribute("cr2-1", "aria-roledescription")) === "photo", "on a slide too")
    expect((await attribute("cr1-0", "data-current")) === "", "the first is where it begins")
    expect((await attribute("cr1-previous", "disabled")) === "", "with nothing before it")
    expect((await attribute("cr1-next", "disabled")) === null, "and more after")
    await id("cr1-next").click()
    await until(slide, "1", "Next goes on a slide")
    await until(() => attribute("cr1-1", "data-current"), "", "which is the current one")
    await until(() => attribute("cr1-previous", "disabled"), null, "and Previous can be pressed")
    expect((await attribute("cr1-dot-1", "aria-current")) === "true", "its button says so")
    const scrolled = await id("cr1-view").evaluate((element) => element.scrollLeft)
    expect(scrolled === 300, `the view has scrolled to it (${scrolled})`)
    await snapshot("the second slide")
    await id("cr1-dot-2").click()
    await until(slide, "2", "a slide's button goes to it")
    await until(() => attribute("cr1-next", "disabled"), "", "the last has nothing after it")
    await id("cr1-view").focus()
    await key("ArrowLeft")
    await until(slide, "1", "the arrows move it when the view has focus")
    await key("Home")
    await until(slide, "0", "and Home goes to the first")
    await id("cr1-view").evaluate((element) => element.scrollTo({ left: 600 }))
    await until(slide, "2", "scrolled by hand, it says where it came to rest")
    await id("cr1-view").evaluate((element) => element.scrollTo({ left: 0 }))
    await until(slide, "0", "and back")
  },
  async carousel({ page, snapshot, id, attribute }) {
    /** Waits for what a scroll, a drag or a timer brings: none is done when the press returns. */
    const until = async (read: () => Promise<unknown>, wanted: unknown, message: string) => {
      const from = Date.now()
      let got = await read()
      while (got !== wanted && Date.now() - from < 3000) {
        await page.waitForTimeout(25)
        got = await read()
      }
      expect(got === wanted, `${message} (it is ${String(got)})`)
      await settled(page)
    }
    const scrolled = () => id("cr1-view").evaluate((element) => Math.round(element.scrollLeft))
    const snapping = () =>
      id("cr1-view").evaluate((element) => element.style.getPropertyValue("scroll-snap-type"))

    // A mouse drags the slides, and lets them come to rest on the one nearest.
    await id("cr1").scrollIntoViewIfNeeded()
    const view = (await id("cr1-view").boundingBox())!
    await page.mouse.move(view.x + 250, view.y + 30)
    await page.mouse.down()
    for (const x of [240, 200, 120, 60]) await page.mouse.move(view.x + x, view.y + 30)
    expect((await attribute("cr1-view", "data-dragging")) === "", "a mouse drags the slides")
    const followed = await scrolled()
    expect(followed > 150 && followed < 300, `the view follows the pointer (${followed})`)
    expect((await snapping()) === "none", "unsnapped while it does")
    await snapshot("slides dragged by a mouse")
    // Still a moment before it is let go: where it lies decides, not how fast it went.
    await page.waitForTimeout(150)
    await page.mouse.up()
    await until(() => attribute("cr1-view", "data-dragging"), null, "let go, it is not dragged")
    await until(() => id("cr1-output").textContent(), "1", "it rests on the slide nearest")
    await until(scrolled, 300, "which is where the view is")
    await until(snapping, "", "and snapped again by the design")
    const selected = await page.evaluate(() => getSelection()?.toString() ?? "")
    expect(selected === "", `a drag selects no text ("${selected}")`)
    await snapshot("slides let go")

    // A carousel that plays by itself, played and paused by a button outside it.
    const said = () => id("cr2-state").textContent()
    await id("cr2").scrollIntoViewIfNeeded()
    // Given its count, it reads it as a server drew it, before anything has moved it.
    expect((await said()) === "1 of 3", `its caller reads its place and count (${await said()})`)
    const ways = () => id("cr2-ways").textContent()
    expect((await ways()) === "on", `and that it can go on, not back (${await ways()})`)
    expect((await attribute("cr2", "data-playing")) === null, "not playing, it does not say so")
    expect(
      (await attribute("cr2-view", "aria-live")) === "polite",
      "and what moves is read out as it moves"
    )
    await id("cr2-play").click()
    await until(() => attribute("cr2", "data-playing"), "", "played, it says so")
    expect(
      (await attribute("cr2-view", "aria-live")) === "off",
      "and what turns by itself is not read out"
    )
    expect((await said()) === "1 of 3, playing", "its caller reads its place and count")
    await until(said, "2 of 3, playing", "it goes on by itself")
    expect((await ways()) === "back and on", "and can go either way from there")
    await id("cr2-view").hover()
    await page.waitForTimeout(900)
    expect((await said()) === "2 of 3, playing", "it waits while the pointer is over it")
    await id("cr2-play").hover()
    await id("cr2-view").focus()
    await page.waitForTimeout(900)
    expect((await said()) === "2 of 3, playing", "and while focus is inside it")
    await id("cr2-play").focus()
    await until(said, "3 of 3, the last", "then goes on, and stops at the last slide")
    expect((await ways()) === "back", "where it can go back, and not on")
    expect((await attribute("cr2", "data-playing")) === null, "where it says it no longer plays")
    expect((await id("cr2-play").textContent())?.trim() === "Play", "its caller hears it stop")
    await snapshot("a carousel that played to its end")
    // Its handle, held by its caller, says where it is now and follows it from outside.
    const following = () => id("cr2-followed").textContent()
    await id("cr2-follow").click()
    await until(following, "3", "its handle says the slide it is at")
    // Its actions, held by its caller, move it from a button outside it.
    await id("cr2-first").click()
    await until(said, "1 of 3", "its caller's own button takes it to the first slide")
    expect((await ways()) === "on", "from where it can go on again")
    await until(following, "1", "which its handle follows")
    expect((await attribute("cr2-0", "data-current")) === "", "which is the current one")
  },
  async toast({ page, snapshot, id, present, attribute, focused }) {
    const key = async (name: string) => {
      await page.keyboard.press(name)
      await settled(page)
    }
    /** Waits for what a scroll or a timer brings: neither is done when the press returns. */
    const until = async (read: () => Promise<unknown>, wanted: unknown, message: string) => {
      const from = Date.now()
      let got = await read()
      while (got !== wanted && Date.now() - from < 3000) {
        await page.waitForTimeout(25)
        got = await read()
      }
      expect(got === wanted, `${message} (it is ${String(got)})`)
      await settled(page)
    }
    await id("ts1").scrollIntoViewIfNeeded()
    expect((await attribute("ts1", "role")) === "region", "the toasts are a region")
    expect((await attribute("ts1", "aria-live")) === "polite", "that is read when it changes")
    expect(!(await present("ts1-toast-1")), "with nothing in it to begin with")
    await id("ts1-add").click()
    await settled(page)
    expect(await present("ts1-toast-1"), "a toast is drawn when it is added")
    expect(
      (await attribute("ts1-toast-1", "data-type")) === "success",
      "of the kind it was added as"
    )
    expect(
      (await attribute("ts1-toast-1", "aria-labelledby")) === "ts1-toast-1-title",
      "named by its title"
    )
    expect(
      (await attribute("ts1-toast-1", "aria-describedby")) === "ts1-toast-1-description",
      "and described by what it says"
    )
    const moved = await id("ts1-toast-1").evaluate((each) =>
      ["x", "y"]
        .map((axis) =>
          (each as HTMLElement).style.getPropertyValue(`--toast-swipe-movement-${axis}`)
        )
        .join(" ")
    )
    expect(moved === "0px 0px", `at rest it says it has not been dragged, as Base UI (${moved})`)
    await snapshot("a toast")
    await id("ts1-add").click()
    await settled(page)
    const order = await page.evaluate(() =>
      [...document.querySelectorAll('[data-testid="ts1"] > [role="dialog"]')]
        .map(
          (each) =>
            `${each.getAttribute("data-testid")}:${(each as HTMLElement).style.getPropertyValue("--toast-index")}`
        )
        .join(" ")
    )
    expect(order === "ts1-toast-2:0 ts1-toast-1:1", `the newest is first (${order})`)
    expect(
      (await attribute("ts1-toast-1-content", "data-behind")) === "",
      "what an older toast holds says it is behind"
    )
    expect(
      (await attribute("ts1-toast-2-content", "data-behind")) === null,
      "and the newest's does not"
    )
    const frontmost = await id("ts1").evaluate((each) =>
      each.style.getPropertyValue("--toast-frontmost-height")
    )
    const newest = await id("ts1-toast-2").evaluate(
      (each) => `${(each as HTMLElement).offsetHeight}px`
    )
    expect(frontmost === newest, `the region says how tall the newest is (${frontmost})`)
    await snapshot("two toasts")
    await id("ts1-toast-2-close").click()
    await until(() => present("ts1-toast-2"), false, "its button closes it, once its motion ends")
    await until(
      () => id("ts1-toast-1").evaluate((each) => each.style.getPropertyValue("--toast-index")),
      "0",
      "and the one behind comes forward"
    )
    await id("ts1-brief").click()
    await settled(page)
    expect(await present("ts1-toast-3"), "a brief toast is drawn")
    await until(() => present("ts1-toast-3"), false, "and leaves when its time is up")
    await key("F6")
    expect((await focused()) === "ts1", "F6 goes to the toasts")
    await key("Tab")
    expect((await focused()) === "ts1-toast-1", "where each is a stop")
    await key("Escape")
    await until(() => present("ts1-toast-1"), false, "and Escape closes the one focus is on")
    expect((await focused()) === "ts1", "focus stays with the toasts")
    await snapshot("no toast left")
    await id("ts1-undo").click()
    await settled(page)
    expect(await present("ts1-toast-4"), "a toast with an action is drawn")
    expect(
      (await id("ts1-toast-4-action").textContent())?.trim() === "Undo",
      "its button says what the action is called"
    )
    expect((await attribute("ts1-toast-4-action", "type")) === "button", "and is a button")
    expect(
      (await attribute("ts1-toast-4", "aria-describedby")) === null,
      "a toast that says nothing more has no description"
    )
    expect(!(await present("ts1-toast-1-action")), "and no toast without an action drew a button")
    await snapshot("a toast with an action")
    await id("ts1-toast-4-action").click()
    await until(() => id("ts1-output").textContent(), "undone", "a press tells the action")
    await until(() => present("ts1-toast-4"), false, "and closes the toast")
    await id("ts1-alert").click()
    await settled(page)
    expect(
      (await attribute("ts1-toast-5", "role")) === "alertdialog",
      "an urgent toast is an alert"
    )
    expect(
      (await attribute("ts1-toast-5", "aria-live")) === "assertive",
      "that interrupts what is being read"
    )
    expect((await attribute("ts1-toast-5", "aria-atomic")) === "true", "and is read whole")
    expect((await attribute("ts1", "aria-live")) === "polite", "in a region that stays polite")
    expect(!(await present("ts1-toast-5-action")), "with no button for an action it has not")
    await snapshot("an urgent toast")
    await id("ts1-toast-5-close").click()
    await until(() => present("ts1-toast-5"), false, "and it closes like any other")
    await snapshot("no toast left again")
    // A second viewport of the same toaster draws the toasts of its placement, and only those.
    await id("ts2-add").click()
    await settled(page)
    expect(await present("ts2-toast-6"), "a toast with a placement is drawn where it says")
    expect(!(await present("ts1-toast-6")), "and not by the viewport with no placement")
    expect(
      (await id("ts2-toast-6").evaluate((each) => each.style.getPropertyValue("--toast-index"))) ===
        "0",
      "first in its own stack"
    )
    await snapshot("a toast at the top")
    // Dragged up, one of its two ways: the axis it first moves along decides.
    await until(
      () => id("ts2-toast-6").evaluate((each) => getComputedStyle(each).opacity),
      "1",
      "it has come in"
    )
    await id("ts2-toast-6").evaluate((each) => {
      const watched = { way: "" }
      ;(window as unknown as { swiped: typeof watched }).swiped = watched
      new MutationObserver(() => {
        watched.way ||= each.getAttribute("data-swipe-direction") ?? ""
      }).observe(each, { attributes: true })
    })
    const box = (await id("ts2-toast-6-close").boundingBox())!
    // On the toast beside its button: a press on the button is the button's.
    const x = box.x - 30
    const y = box.y + box.height / 2
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x + 2, y - 60, { steps: 6 })
    expect((await attribute("ts2-toast-6", "data-swiping")) === "", "it is dragged")
    const movement = await id("ts2-toast-6").evaluate(
      (each) =>
        `${each.style.getPropertyValue("--toast-swipe-movement-x")} ${each.style.getPropertyValue("--toast-swipe-movement-y")}`
    )
    expect(movement === "0px -60px", `up, and not across (${movement})`)
    await page.mouse.up()
    await until(() => present("ts2-toast-6"), false, "let go past the distance, it leaves")
    const way = await page.evaluate(
      () => (window as unknown as { swiped: { way: string } }).swiped.way
    )
    expect(way === "up", `the way it was dragged out (${way})`)
    // A flick: well short of the distance, let go while it moves.
    await id("ts2-add").click()
    await settled(page)
    await until(
      () => id("ts2-toast-7").evaluate((each) => getComputedStyle(each).opacity),
      "1",
      "another has come in"
    )
    await id("ts2-toast-7").evaluate((each) => {
      const at = (type: string, dx: number) =>
        each.dispatchEvent(
          new PointerEvent(type, {
            clientX: 100 + dx,
            clientY: 10,
            button: 0,
            pointerId: 7,
            bubbles: true,
          })
        )
      at("pointerdown", 0)
      at("pointermove", 15)
      at("pointerup", 15)
    })
    await until(() => present("ts2-toast-7"), false, "a short flick closes it")
    await snapshot("no toast at the top")
  },
  async sheets({ page, snapshot, id, present, attribute, focused }) {
    const key = async (name: string) => {
      await page.keyboard.press(name)
      await settled(page)
    }
    const until = async (read: () => Promise<unknown>, wanted: unknown, message: string) => {
      const from = Date.now()
      let got = await read()
      while (got !== wanted && Date.now() - from < 3000) {
        await page.waitForTimeout(25)
        got = await read()
      }
      expect(got === wanted, `${message} (it is ${String(got)})`)
      await settled(page)
    }
    const output = () => id("dw1-output").textContent()
    const moved = () =>
      id("dw1-popup").evaluate((element) =>
        element.style.getPropertyValue("--drawer-swipe-movement-y")
      )
    /** Presses on the drawer's own edge, away from what is in it, and drags down. */
    const drag = async (by: number, then: () => Promise<void>) => {
      const box = (await id("dw1-popup").boundingBox())!
      const x = box.x + box.width - 6
      const y = box.y + 6
      await page.mouse.move(x, y)
      await page.mouse.down()
      await page.mouse.move(x, y + by / 2, { steps: 3 })
      await page.mouse.move(x, y + by, { steps: 3 })
      await then()
      // Held a moment: let go at once, a drag this quick is a flick, which closes.
      await page.waitForTimeout(150)
      await page.mouse.up()
      await settled(page)
    }
    await id("dw1-trigger").scrollIntoViewIfNeeded()
    expect((await attribute("dw1-trigger", "aria-haspopup")) === "dialog", "a drawer is a dialog")
    await id("dw1-trigger").click()
    await settled(page)
    expect((await attribute("dw1-popup", "role")) === "dialog", "with a dialog's role")
    expect((await attribute("dw1-popup", "aria-modal")) === "true", "modal as one is")
    expect(
      (await attribute("dw1-popup", "data-swipe-direction")) === "down",
      "dragged down to close"
    )
    expect((await focused()) === "dw1-apply", "focus goes to its first control, as a dialog's does")
    expect((await moved()) === "0px", "at rest it says it has not been dragged, as Base UI")
    const progress = await id("dw1-backdrop").evaluate((element) =>
      element.style.getPropertyValue("--drawer-swipe-progress")
    )
    expect(progress === "0", `and its backdrop says nothing of it has been (${progress})`)
    await snapshot("a drawer open")
    await drag(30, async () => {
      expect((await attribute("dw1-popup", "data-swiping")) === "", "a drag is said while it lasts")
      expect((await moved()) === "30px", `and how far it has gone (${await moved()})`)
    })
    expect(await present("dw1-popup"), "let go early, it stays")
    expect((await moved()) === "0px", "back where it was")
    expect((await output()) === "open", "and nothing was said to have closed")
    await drag(90, async () => {})
    await until(() => present("dw1-popup"), false, "dragged far enough, it closes")
    expect((await output()) === "swipe", "for the reason that it was dragged")
    expect((await focused()) === "dw1-trigger", "and focus goes back to what opened it")
    await id("dw1-trigger").click()
    await settled(page)
    expect((await moved()) === "0px", "opened again, it begins where it lies")
    await page.mouse.click(20, 20)
    await until(() => present("dw1-popup"), false, "a press on what is behind closes it")
    expect((await output()) === "outside-press", "as a press outside")
    await id("dw1-trigger").click()
    await settled(page)
    await key("Escape")
    await until(() => present("dw1-popup"), false, "and so does Escape")

    // A drawer with places to rest: half shown, then whole.
    const rests = () =>
      id("dw2-popup").evaluate((element) =>
        element.style.getPropertyValue("--drawer-snap-point-offset")
      )
    const lies = () =>
      id("dw2-popup").evaluate((element) => Math.round(element.getBoundingClientRect().top))
    const pull = async (by: number) => {
      const box = (await id("dw2-popup").boundingBox())!
      const x = box.x + box.width - 6
      const y = box.y + 6
      await page.mouse.move(x, y)
      await page.mouse.down()
      await page.mouse.move(x, y + by / 2, { steps: 3 })
      await page.mouse.move(x, y + by, { steps: 3 })
      await page.waitForTimeout(150)
      await page.mouse.up()
      await settled(page)
    }
    await id("dw2-trigger").click()
    await settled(page)
    expect((await rests()) === "116px", `it opens at its smallest place (${await rests()})`)
    expect((await lies()) === 684, `half of it showing (${await lies()})`)
    await snapshot("a drawer at its first place")
    await pull(-70)
    await until(rests, "0px", "dragged up, it rests whole")
    expect((await id("dw2-output").textContent()) === "1", "and says which place it is at")
    await until(lies, 568, "all of it showing")
    await pull(60)
    await until(rests, "116px", "dragged down a little, it rests at the place before")
    expect(await present("dw2-popup"), "still open")
    await pull(40)
    await until(() => present("dw2-popup"), false, "and past its smallest, it closes")

    const top = () => id("ms1-view").evaluate((element) => Math.round(element.scrollTop))
    await id("ms1").scrollIntoViewIfNeeded()
    const log = id("ms1-view").locator(':scope > [role="log"][aria-relevant="additions"]')
    expect((await log.count()) === 1, "a conversation is a log")
    expect((await attribute("ms1-view", "role")) === "region", "in a region")
    expect(
      (await attribute("ms1-view", "aria-label")) === "Discussion",
      "named in the page's words"
    )
    expect((await attribute("ms1-view", "tabindex")) === "0", "and the keyboard reaches")
    expect((await top()) === 60, `it begins at its newest message (${await top()})`)
    expect((await attribute("ms1", "data-at-bottom")) === "", "and says it is there")
    expect((await attribute("ms1-button", "inert")) === "", "with nothing to press")
    await snapshot("a conversation at its newest")
    await id("ms1-add").click()
    await until(top, 80, "a message that comes is followed")
    await id("ms1-view").evaluate((element) => element.scrollTo({ top: 0 }))
    await until(() => attribute("ms1", "data-at-bottom"), null, "scrolled up, it is not at the end")
    expect((await attribute("ms1-button", "inert")) === null, "and its button can be pressed")
    await id("ms1-add").click()
    await settled(page)
    expect((await top()) === 0, "a reader who went up is left where they are")
    await snapshot("a conversation read from the top")
    await id("ms1-button").click()
    await until(top, 100, "the button goes to the newest")
    await until(() => attribute("ms1", "data-at-bottom"), "", "which is the end again")
    await id("ms1-add").click()
    await until(top, 120, "and what comes after is followed again")

    // Turns, a place kept, and a conversation moved from outside it.
    const where = () => id("ms1-where").textContent()
    const at = (name: string) =>
      page.evaluate((testid) => {
        const view = document.querySelector('[data-testid="ms1-view"]')!
        const row = document.querySelector(`[data-testid="${testid}"]`)!
        return Math.round(row.getBoundingClientRect().top - view.getBoundingClientRect().top)
      }, name)
    const inTurn = () => id("ms1-current").textContent()
    expect((await where()) === "bottom", `a control beside it reads where it is (${await where()})`)
    expect((await inTurn()) === "none", `with no turn yet (${await inTurn()})`)
    expect((await attribute("ms1-m11", "data-in-view")) === "", "the newest message is in view")
    expect((await attribute("ms1-m6", "data-in-view")) === null, "one above the view is not")
    expect((await attribute("ms1-first", "data-direction")) === "top", "a button goes to the first")
    expect((await attribute("ms1-first", "data-active")) === "", "and has somewhere to go")
    expect((await attribute("ms1-first", "inert")) === null, "so it can be pressed")
    expect(
      (await attribute("ms1-button", "data-direction")) === "bottom",
      "the other to the newest"
    )
    expect((await attribute("ms1-button", "data-active")) === null, "with nowhere to go")
    await id("ms1-ask").click()
    await until(top, 200, "a question asked is brought to the top")
    expect(
      (await at("ms1-q1")) === 20,
      `with the end of the message before it (${await at("ms1-q1")})`
    )
    expect((await where()) === "bottom", "and its answer under it is the newest")
    await until(inTurn, "q1", "the turn brought up is the one the reader is in")
    expect((await attribute("ms1-q1", "data-current")) === "", "and says so")
    expect((await attribute("ms1-q1", "data-in-view")) === "", "in view")
    expect(
      (await attribute("ms1-m11", "data-in-view")) === null,
      "the message peeking above the turn is not counted in view"
    )
    await snapshot("a turn at the top")
    await id("ms1-goto").click()
    await until(top, 40, "a message is gone to by its id")
    await until(where, "middle", "between the ends")
    await until(inTurn, "none", "above the turn, the reader is in none")
    expect((await attribute("ms1-q1", "data-current")) === null, "and the turn says so")
    await id("ms1-older").click()
    await until(top, 100, "what is loaded above leaves the reader where they were")
    expect(
      (await at("ms1-m3")) === 0,
      `the message read stays where it was (${await at("ms1-m3")})`
    )
    await snapshot("history loaded above")
    await id("ms1-first").click()
    await until(top, 0, "the first message is gone to by its button")
    await until(where, "top", "which is the top")
    expect((await attribute("ms1-first", "inert")) === "", "and that button has nothing to do")
    expect((await attribute("ms1-button", "data-active")) === "", "while the other has")
    await id("ms1-button").click()
    await until(top, 220, "and the newest by the other")
    await until(where, "bottom", "which is the end")
    // A button its page switches goes the other way from then on.
    await id("ms1-turn").click()
    await until(() => attribute("ms1-first", "data-direction"), "bottom", "a button switched")
    expect((await attribute("ms1-first", "inert")) === "", "goes to the end it is at, so rests")
    await id("ms1-turn").click()
    await until(() => attribute("ms1-first", "data-direction"), "top", "and switched back")
    expect((await attribute("ms1-first", "inert")) === null, "goes to the first again")
    // A jump the caller shapes: a message put at the bottom of the view, at once.
    await id("ms1-show").click()
    await until(top, 60, "a message is put at the end of the view")
    expect((await at("ms1-m5")) === 80, `its bottom at the bottom (${await at("ms1-m5")})`)

    // A saved conversation opens at its last turn, with what came before it peeking above.
    const opened = () => id("ms2-view").evaluate((element) => Math.round(element.scrollTop))
    await id("ms2").scrollIntoViewIfNeeded()
    expect(
      (await opened()) === 60,
      `a saved conversation opens at its last turn (${await opened()})`
    )
    expect((await attribute("ms2", "data-at-bottom")) === null, "which is not the end")
    expect((await attribute("ms2", "data-at-top")) === null, "nor the start")
    // What its page says of the two boxes wins over the parts' defaults.
    expect((await attribute("ms2-view", "role")) === "group", "the page's own role is kept")
    expect((await attribute("ms2-view", "aria-label")) === "Saved", "and its name")
    expect((await attribute("ms2-content", "role")) === "list", "on the content too")
    expect((await attribute("ms2-content", "aria-relevant")) === "all", "and what of it is read")
  },
  async calendar({ page, snapshot, id, attribute, focused }) {
    const key = async (name: string) => {
      await page.keyboard.press(name)
      await settled(page)
    }
    const heading = () => id("cal1-heading").textContent()
    const output = () => id("cal1-output").textContent()
    await id("cal1").scrollIntoViewIfNeeded()
    expect(
      (await heading())?.trim() === "March 2026",
      `it names the month shown (${await heading()})`
    )
    expect((await attribute("cal1-grid", "role")) === "grid", "its days are a grid")
    expect(
      (await attribute("cal1-grid", "aria-labelledby")) === "cal1-heading",
      "named by the month"
    )
    const columns = await id("cal1-grid").locator("th").allTextContents()
    expect(
      columns.map((each) => each.trim()).join(" ") === "Sun Mon Tue Wed Thu Fri Sat",
      `a column for each day of the week, in the locale's order (${columns.join(" ")})`
    )
    expect((await id("cal1-grid").locator("tbody tr").count()) === 5, "a row for each week")
    expect((await attribute("cal1-2026-03-15", "tabindex")) === "0", "one day is the stop for Tab")
    expect((await attribute("cal1-2026-03-14", "tabindex")) === "-1", "and only one")
    expect(
      (await attribute("cal1-2026-03-15", "aria-label")) === "Sunday, March 15, 2026",
      "a day says its whole date"
    )
    expect(
      (await attribute("cal1-2026-04-01", "data-outside-month")) === "",
      "the days that fill the last week are of another month"
    )
    await snapshot("a calendar at rest")

    // The value is its caller's, given back: the day pressed is the same element after it, and
    // keeps focus, where a list drawn again from new entries would drop it to the page.
    await keepsItself(id("cal1-2026-03-10"), () => id("cal1-2026-03-10").click())
    await settled(page)
    expect((await output()) === "2026-03-10", "a press chooses a day")
    expect((await attribute("cal1-2026-03-10", "data-selected")) === "", "which says so")
    expect((await focused()) === "cal1-2026-03-10", "and has focus")
    await key("ArrowRight")
    expect((await focused()) === "cal1-2026-03-11", "the arrows go by a day")
    await key("ArrowDown")
    expect((await focused()) === "cal1-2026-03-18", "and by a week")
    await key("End")
    expect((await focused()) === "cal1-2026-03-21", "End goes to the week's last day")
    await snapshot("a day chosen, focus moved")
    await key("PageDown")
    expect((await heading())?.trim() === "April 2026", "Page Down turns the month")
    expect((await focused()) === "cal1-2026-04-21", "and focus goes with it")
    await key("Enter")
    expect((await output()) === "2026-04-21", "Enter chooses the day focus is on")
    await id("cal1-next").click()
    await settled(page)
    expect((await heading())?.trim() === "May 2026", "its buttons turn the month too")
    await id("cal1-previous").click()
    await id("cal1-previous").click()
    await settled(page)
    expect((await heading())?.trim() === "March 2026", "and back")
    expect(
      (await attribute("cal1-2026-03-10", "data-selected")) === null,
      "the day chosen before is chosen no more"
    )
    await snapshot("a calendar back at its month")
  },
  async calendars({ page, snapshot, id, attribute, focused }) {
    const key = async (name: string) => {
      await page.keyboard.press(name)
      await settled(page)
    }
    const press = async (testid: string) => {
      await id(testid).click()
      await settled(page)
    }
    const text = async (testid: string) => (await id(testid).textContent())?.trim()
    const stops = (testid: string) =>
      page.locator(`[data-testid="${testid}"] td button[tabindex="0"]`).count()
    await id("cal2").evaluate((element) => element.scrollIntoView({ block: "center" }))
    // Two months side by side, one selection and one grid for the keys.
    expect((await text("cal2-heading-0")) === "March 2026", "the first month is named")
    expect((await text("cal2-heading-1")) === "April 2026", "and the second beside it")
    expect(
      (await attribute("cal2-grid-1", "aria-labelledby")) === "cal2-heading-1",
      "each grid is named by its month"
    )
    const columns = await id("cal2-grid-0").locator("th").allTextContents()
    expect(
      columns.map((each) => each.trim()).join(" ") === "Su Mo Tu We Th Fr Sa",
      `its columns are headed in two letters (${columns.join(" ")})`
    )
    expect((await stops("cal2")) === 1, "one stop for Tab across both")
    expect(
      (await attribute("cal2-0-2026-04-01", "data-outside-month")) === "" &&
        (await attribute("cal2-0-2026-04-01", "tabindex")) === "-1",
      "a day of the second month filling the first's last week is a copy there"
    )
    await snapshot("two months at rest")

    await press("cal2-0-2026-03-28")
    // The range is its caller's, given back: the month's days are kept, and focus with them.
    await keepsItself(id("cal2-1-2026-04-03"), () => press("cal2-1-2026-04-03"))
    expect(
      (await text("cal2-output")) === '{"start":"2026-03-28","end":"2026-04-03"}',
      `a range is chosen across the months (${await text("cal2-output")})`
    )
    expect((await attribute("cal2-1-2026-04-01", "data-selected")) === "", "the days between")
    expect(
      (await attribute("cal2-0-2026-04-01", "data-selected")) === "" &&
        (await attribute("cal2-0-2026-04-03", "data-range-end")) === "" &&
        (await id("cal2-0-2026-04-03").evaluate((day) => day.parentElement!.dataset.rangeEnd)) ===
          "",
      "their copies are drawn as they are"
    )
    expect(
      (await id("cal2-0-2026-04-01").evaluate((day) =>
        day.parentElement!.hasAttribute("aria-selected")
      )) === false &&
        (await attribute("cal2-0-2026-04-03", "tabindex")) === "-1" &&
        (await attribute("cal2-1-2026-03-31", "data-selected")) === "",
      "but never said to be chosen, nor the stop for Tab"
    )
    expect((await focused()) === "cal2-1-2026-04-03", "focus is on the last day pressed")
    await key("ArrowLeft")
    await key("ArrowLeft")
    await key("ArrowLeft")
    expect((await focused()) === "cal2-0-2026-03-31", "the arrows go back into the first month")
    await key("ArrowRight")
    expect((await focused()) === "cal2-1-2026-04-01", "and on into the second")
    await snapshot("a range across two months, focus moved")
    for (let week = 0; week < 5; week++) await key("ArrowDown")
    expect(
      (await text("cal2-heading-0")) === "April 2026",
      "past the second month, they turn by one"
    )
    expect((await text("cal2-heading-1")) === "May 2026", "so the day is shown")
    expect((await focused()) === "cal2-1-2026-05-06", "and focus goes with it")
    await press("cal2-previous")
    expect((await text("cal2-heading-0")) === "March 2026", "Previous turns one month back")
    await snapshot("two months back where they were")

    // Several days, submitted as a list, and a form's reset.
    await id("cal3").evaluate((element) => element.scrollIntoView({ block: "center" }))
    const sent = () =>
      page.evaluate(() =>
        new FormData(document.querySelector<HTMLFormElement>('[data-testid="cal3-form"]')!).getAll(
          "days"
        )
      )
    expect((await sent()).join(",") === "2026-03-02", "it starts with the day it is given")
    await press("cal3-2026-03-05")
    await press("cal3-2026-03-09")
    expect(
      (await text("cal3-output")) === "2026-03-02,2026-03-05,2026-03-09",
      `a day pressed is added (${await text("cal3-output")})`
    )
    expect(
      (await attribute("cal3-2026-03-10", "data-disabled")) === "",
      "the most it takes is reached: the other days cannot be chosen"
    )
    await press("cal3-2026-03-02")
    expect(
      (await text("cal3-output")) === "2026-03-05,2026-03-09",
      "and pressed again it is taken away"
    )
    await key("ArrowRight")
    await key("Enter")
    expect(
      (await text("cal3-output")) === "2026-03-05,2026-03-09,2026-03-03",
      "Enter adds the day focus is on"
    )
    expect((await sent()).join(",") === "2026-03-05,2026-03-09,2026-03-03", "each day is sent")
    await snapshot("several days chosen")
    await press("cal3-reset")
    expect((await text("cal3-output")) === "2026-03-02", "a form's reset puts the first days back")
    expect((await sent()).join(",") === "2026-03-02", "and only they are sent")
    await press("cal3-2026-03-02")
    expect(
      (await attribute("cal3-2026-03-02", "data-selected")) === "" &&
        (await sent()).join(",") === "2026-03-02",
      "required, its last day cannot be taken away"
    )

    // The month its caller holds.
    await id("cal4").evaluate((element) => element.scrollIntoView({ block: "center" }))
    expect((await text("cal4-heading")) === "March 2026", "it shows the month it is given")
    await press("cal4-next")
    expect((await text("cal4-output")) === "2026-04-01", "it asks for the next month")
    expect((await text("cal4-heading")) === "April 2026", "which its caller gives")
    await press("cal4-2026-04-10")
    expect((await attribute("cal4-2026-04-10", "data-selected")) === "", "a press chooses a day")
    await press("cal4-2026-04-10")
    expect(
      (await attribute("cal4-2026-04-10", "data-selected")) === null,
      "and a second press takes it away"
    )
    await press("cal4-jump")
    expect((await text("cal4-heading")) === "December 2030", "the caller's own button sets it")
    expect((await stops("cal4")) === 1, "Tab still has one day to reach")
    await id("cal4-2030-12-01").focus()
    await key("PageDown")
    expect((await text("cal4-heading")) === "January 2031", "the keys ask for the month too")
    expect((await focused()) === "cal4-2031-01-01", "and focus follows into it")
    await snapshot("a month its caller holds")
  },
  async "date-field"({ page, snapshot, id, attribute, focused }) {
    const key = async (name: string) => {
      await page.keyboard.press(name)
      await settled(page)
    }
    const shown = async () => ((await id("df1").textContent()) ?? "").replace(/\s+/g, "")
    const output = () => id("df1-output").textContent()
    const sent = () =>
      page.evaluate(() =>
        String(
          new FormData(document.querySelector<HTMLFormElement>('[data-testid="df1-form"]')!).get(
            "born"
          )
        )
      )
    await id("df1").scrollIntoViewIfNeeded()
    expect((await attribute("df1", "role")) === "group", "a typed date is a group of its parts")
    expect(
      (await shown()) === "mm/dd/yyyy",
      `in the order the locale writes one (${await shown()})`
    )
    expect((await attribute("df1-month-0", "role")) === "spinbutton", "each part a spin button")
    expect(
      (await attribute("df1-month-0", "aria-label")) === "month",
      "named in the locale's words"
    )
    expect((await attribute("df1-month-0", "data-placeholder")) === "", "and empty to begin with")
    expect(
      (await attribute("df1-literal-1", "aria-hidden")) === "true",
      "what stands between is not read"
    )
    expect((await sent()) === "", "nothing is submitted yet")
    await snapshot("a date field, empty")

    await id("df1-month-0").click()
    await settled(page)
    await page.keyboard.type("12")
    await settled(page)
    expect((await focused()) === "df1-day-2", "a part that is whole passes focus on")
    await page.keyboard.type("25")
    await settled(page)
    expect((await focused()) === "df1-year-4", "and so does the next")
    expect((await output()) === "none", "nothing is said until every part is in")
    await page.keyboard.type("2026")
    await settled(page)
    expect((await shown()) === "12/25/2026", `it shows what was typed (${await shown()})`)
    expect((await output()) === "2026-12-25", "and its value is an ISO date")
    expect((await sent()) === "2026-12-25", "which its form submits")
    expect((await attribute("df1-year-4", "aria-valuenow")) === "2026", "a part says its number")
    await snapshot("a date typed")
    await key("ArrowUp")
    expect((await output()) === "2027-12-25", "the arrows turn a part")
    await key("ArrowLeft")
    expect((await focused()) === "df1-day-2", "and move between the parts")
    await key("Backspace")
    expect((await shown()) === "12/dd/2027", "Backspace empties a part")
    expect((await output()) === "null", "and a date with a part missing is no date")
    expect((await sent()) === "", "so nothing is submitted")
    await snapshot("a date with a part emptied")

    // A date typed in a calendar of eras: its value is still an ISO day.
    const reign = async () => ((await id("df2").textContent()) ?? "").replace(/\s+/g, "")
    await id("df2").scrollIntoViewIfNeeded()
    expect((await reign()) === "05/01/1Reiwa", `a field in another calendar (${await reign()})`)
    expect((await attribute("df2-era-6", "role")) === "spinbutton", "its era is a part")
    expect((await attribute("df2-year-4", "aria-valuenow")) === "1", "its year the era's")
    await id("df2-era-6").click()
    await settled(page)
    await key("ArrowDown")
    expect((await reign()) === "05/01/1Heisei", `the arrows turn the era (${await reign()})`)
    expect((await id("df2-output").textContent()) === "1989-05-01", "and the value is an ISO day")
    expect((await attribute("df2-year-4", "aria-valuemax")) === "31", "held to that era's years")
    await snapshot("a date in a calendar of eras")
  },
  async measures({ page, snapshot, id, present, attribute }) {
    const box = (testid: string) =>
      id(testid).evaluate((element) => {
        const { left, right, top, height } = element.getBoundingClientRect()
        return { left, right, middle: top + height / 2 }
      })
    await id("sl4").evaluate((element) => element.scrollIntoView({ block: "center" }))
    await settled(page)
    const control = await box("sl4-control")
    const low = await box("sl4-thumb")
    expect(
      Math.abs(low.left - control.left) < 0.5,
      `a thumb that stays inside has its edge on the control's at the least (${low.left - control.left})`
    )
    expect(
      (await id("sl4-thumb").evaluate((each) => each.style.getPropertyValue("--position"))) !== "",
      "and says where its centre is"
    )
    await id("sl4-thumb").focus()
    await page.keyboard.press("End")
    await settled(page)
    const high = await box("sl4-thumb")
    expect(
      Math.abs(high.right - control.right) < 0.5,
      `and at the most (${high.right - control.right})`
    )
    await snapshot("a slider whose thumb stays inside, at its most")

    // From 0 of -20 to 80, a fifth of the way along: the filled part follows the thumb over it.
    const zero = control.right - control.left - (high.right - high.left)
    const from0 = (await box("sl6-control")).left + (high.right - high.left) / 2 + zero / 5
    const middle = ({ left, right }: { left: number; right: number }) => (left + right) / 2
    const filled = await box("sl6-fill")
    expect(
      Math.abs(filled.left - from0) < 0.5 &&
        Math.abs(filled.right - middle(await box("sl6-thumb"))) < 0.5,
      `a slider with an origin is filled from it to its thumb (${filled.left - from0})`
    )
    await id("sl6-thumb").focus()
    await page.keyboard.press("Home")
    await settled(page)
    const below = await box("sl6-fill")
    expect(
      Math.abs(below.right - from0) < 0.5 &&
        Math.abs(below.left - middle(await box("sl6-thumb"))) < 0.5,
      `and from its thumb to it, with the thumb on the other side (${below.right - from0})`
    )
    await snapshot("a slider filled from its origin, its thumb below it")

    expect((await id("s3-value").textContent()) === "Cherry", "a select shows its value")
    await id("s3-trigger").click()
    await settled(page)
    const from = Date.now()
    while ((await attribute("s3-positioner", "data-side")) !== "none" && Date.now() - from < 3000)
      await page.waitForTimeout(25)
    await settled(page)
    expect(
      (await attribute("s3-positioner", "data-side")) === "none",
      "asked to, its list opens over its trigger: on no side of it"
    )
    const shown = await box("s3-value")
    const item = await box("s3-Cherry-text")
    expect(
      Math.abs(item.middle - shown.middle) < 2,
      `the chosen item's text lies on the trigger's (${item.middle - shown.middle})`
    )
    expect(Math.abs(item.left - shown.left) < 1, `from the same edge (${item.left - shown.left})`)
    await snapshot("a select open over its trigger")
    // The wheel turned over the page's corner, clear of the list: the page is held while the
    // list lies over its trigger, and scrolls again once it has closed.
    const scrolled = () => page.evaluate(() => window.scrollY)
    const before = await scrolled()
    await page.mouse.move(4, 4)
    await page.mouse.wheel(0, -200)
    await page.waitForTimeout(150)
    expect((await scrolled()) === before, `the page stays still while it is open (${before})`)
    const over = await box("s3-Cherry-text")
    expect(
      Math.abs(over.middle - (await box("s3-value")).middle) < 2,
      "and the list stays on its trigger"
    )
    await page.keyboard.press("Escape")
    const closing = Date.now()
    while ((await present("s3-popup")) && Date.now() - closing < 3000) await page.waitForTimeout(25)
    await settled(page)
    expect(!(await present("s3-popup")), "Escape closes it")
    await page.mouse.wheel(0, -200)
    const turning = Date.now()
    while ((await scrolled()) === before && Date.now() - turning < 3000)
      await page.waitForTimeout(25)
    expect((await scrolled()) < before, "and the page scrolls again")
  },
  async entry({ page, snapshot, id, present, attribute, focused }) {
    const key = async (name: string) => {
      await page.keyboard.press(name)
      await settled(page)
    }
    const until = async (read: () => Promise<unknown>, wanted: unknown, message: string) => {
      const from = Date.now()
      let got = await read()
      while (got !== wanted && Date.now() - from < 3000) {
        await page.waitForTimeout(25)
        got = await read()
      }
      expect(got === wanted, `${message} (it is ${String(got)})`)
      await settled(page)
    }
    const sent = (name: string) =>
      page.evaluate(
        (called) => document.querySelector<HTMLInputElement>(`input[name="${called}"]`)?.value,
        name
      )
    await id("nf1").evaluate((element) => element.scrollIntoView({ block: "center" }))
    expect((await id("nf1-input").inputValue()) === "5", "a number field writes its number")
    expect((await attribute("nf1-group", "role")) === "group", "its input and buttons are a group")
    expect(
      (await attribute("nf1-input", "aria-roledescription")) === "Number field",
      "its input says what it is"
    )
    expect((await attribute("nf1-input", "id")) === "nf1-entry", "its input keeps the page's id")
    expect(
      (await attribute("nf1-up", "aria-controls")) === "nf1-entry",
      "and its buttons name the input by it"
    )
    expect((await attribute("nf1-up", "aria-label")) === "Augmenter", "named in the page's words")
    expect((await attribute("nf1-down", "aria-label")) === "Diminuer", "the one down too")
    expect((await sent("qty")) === "5", "and a hidden input holds it for a form")
    await id("nf1-input").focus()
    await key("ArrowUp")
    expect((await id("nf1-input").inputValue()) === "6", "an arrow steps it")
    expect((await id("nf1-output").textContent()) === "6", "and the caller hears the number")
    await id("nf1-up").click()
    await settled(page)
    expect((await id("nf1-input").inputValue()) === "7", "a button steps it")
    expect((await focused()) === "nf1-input", "and focus stays in the input")
    await key("End")
    expect((await id("nf1-input").inputValue()) === "10", "End goes to its most")
    expect((await attribute("nf1-up", "data-disabled")) === "", "where the button up is disabled")
    await snapshot("a number field at its most")
    await key("Control+a")
    await page.keyboard.type("3x")
    await settled(page)
    expect((await id("nf1-input").inputValue()) === "3", "only a number is taken")
    expect((await sent("qty")) === "3", "and the form's value follows")
    await key("Tab")
    expect((await attribute("nf1-input", "data-touched")) === "", "left, it says so")
    await snapshot("a number field typed in and left")

    // A finger's drag on the scrub area, sent as a browser sends one. No engine locks the
    // pointer for a finger, so the same drag is played in each; a mouse's lock is the
    // browser's to give, and no runner can press the reader's own button for it.
    const finger = (type: string, x: number, on?: string) =>
      page.evaluate(
        ([kind, at, testid]) => {
          const target = testid ? document.querySelector(`[data-testid="${testid}"]`)! : window
          target.dispatchEvent(
            new PointerEvent(kind, {
              clientX: at,
              clientY: 10,
              button: 0,
              pointerId: 5,
              pointerType: "touch",
              bubbles: true,
              cancelable: true,
            })
          )
        },
        [type, x, on] as const
      )
    expect((await attribute("nf1-scrub", "role")) === "presentation", "a scrub area names nothing")
    await finger("pointerdown", 100, "nf1-scrub")
    await settled(page)
    expect(
      (await attribute("nf1", "data-scrubbing")) === "",
      "pressed, the field says it is scrubbed"
    )
    expect((await attribute("nf1-input", "data-scrubbing")) === "", "on its input too")
    await finger("pointermove", 103)
    await finger("pointermove", 105)
    await settled(page)
    expect((await id("nf1-input").inputValue()) === "8", "dragged to the right, the number grows")
    await snapshot("a number field being scrubbed")
    await finger("pointermove", 135)
    await finger("pointerup", 135)
    await settled(page)
    expect((await id("nf1-input").inputValue()) === "10", "and stops at its most")
    expect((await id("nf1-output").textContent()) === "10", "the caller hears each step")
    expect((await sent("qty")) === "10", "and the form's value follows")
    expect((await attribute("nf1", "data-scrubbing")) === null, "let go, it is scrubbed no more")
    await snapshot("a number field scrubbed and let go")

    expect((await attribute("ac1-input", "role")) === "combobox", "an autocomplete is a combobox")
    expect((await attribute("ac1-input", "name")) === "place", "whose input is the form's own")
    await id("ac1-input").focus()
    await page.keyboard.type("os")
    await until(() => present("ac1-popup"), true, "typing opens its suggestions")
    expect(await present("ac1-Oslo"), "the ones that match")
    expect((await attribute("ac1-Paris", "hidden")) !== null, "and not the ones that do not")
    expect(
      (await attribute("ac1-input", "aria-activedescendant")) === null,
      "none is taken until an arrow goes to one"
    )
    const previewed = () => id("ac1-lit").textContent()
    expect((await previewed()) === "none", "and the caller hears of none")
    await snapshot("an autocomplete suggesting")
    await key("ArrowDown")
    await key("ArrowDown")
    expect(
      (await attribute("ac1-input", "aria-activedescendant")) === "ac1-Osaka",
      "the arrows go through them"
    )
    expect((await previewed()) === "Osaka", "the caller hearing which one they are on")
    await key("Enter")
    await until(() => present("ac1-popup"), false, "Enter takes the one the arrows are on")
    expect((await id("ac1-input").inputValue()) === "Osaka", "and writes it into the input")
    expect((await id("ac1-output").textContent()) === "Osaka", "which the caller hears")
    expect((await previewed()) === "none", "and that none is highlighted, closed")
    await page.keyboard.type("x")
    await until(() => present("ac1-empty"), true, "with nothing to suggest, it says so")
    await key("Escape")
    await until(() => present("ac1-popup"), false, "Escape closes the list")
    expect((await id("ac1-input").inputValue()) === "Osakax", "and keeps what was typed")
    await snapshot("an autocomplete closed on what was typed")

    await id("s4-trigger").click()
    await until(() => present("s4-popup"), true, "a select with a list inside its popup opens")
    expect((await attribute("s4-list", "role")) === "listbox", "the list is the listbox")
    expect((await attribute("s4-popup", "role")) === "presentation", "and the popup is not")
    expect(
      (await attribute("s4-trigger", "aria-controls")) === "s4-list",
      "its trigger names the list"
    )
    await until(() => present("s4-down"), true, "there is more below: an arrow says so")
    expect(!(await present("s4-up")), "and none above")
    expect((await attribute("s4-down", "data-direction")) === "down", "it says which way it goes")
    await snapshot("a select with more of its list below")
    await id("s4-list").evaluate((element) => {
      element.scrollTop = element.scrollHeight
    })
    await until(() => present("s4-down"), false, "at the end the arrow down goes")
    await until(() => present("s4-up"), true, "and the arrow up is there")
    await snapshot("a select scrolled to its end")
    await key("Escape")
    await until(() => present("s4-popup"), false, "Escape closes it")

    const completed = () =>
      id("ac3-input").evaluate((element: HTMLInputElement) => {
        const { value, selectionStart, selectionEnd } = element
        return `${value} [${value.slice(selectionStart ?? 0, selectionEnd ?? 0)}]`
      })
    expect(
      (await attribute("ac3-input", "aria-autocomplete")) === "both",
      "an autocomplete that completes in its input says so"
    )
    await id("ac3-input").focus()
    await page.keyboard.type("o")
    await until(() => present("ac3-popup"), true, "typing opens its suggestions")
    await until(
      completed,
      "oslo [slo]",
      "the rest of the first is written after what was typed, selected"
    )
    expect(
      (await attribute("ac3-input", "aria-activedescendant")) === "ac3-Oslo",
      "and that suggestion is the one on"
    )
    await snapshot("an autocomplete completing")
    await page.keyboard.type("sa")
    await until(completed, "osaka [ka]", "typing on replaces the completion with the next")
    await key("Backspace")
    await until(completed, "osa []", "Backspace takes it away and does not write it again")
    await page.keyboard.type("k")
    await until(completed, "osaka [a]", "a letter typed completes again")
    await key("Enter")
    await until(() => present("ac3-popup"), false, "Enter takes the suggestion")
    expect((await completed()) === "Osaka []", "and writes it into the input as it is")
    await snapshot("an autocomplete completed")
  },
  async picking({ page, snapshot, id, present, attribute, focused }) {
    const key = async (name: string) => {
      await page.keyboard.press(name)
      await settled(page)
    }
    const until = async (read: () => Promise<unknown>, wanted: unknown, message: string) => {
      const from = Date.now()
      let got = await read()
      while (got !== wanted && Date.now() - from < 3000) {
        await page.waitForTimeout(25)
        got = await read()
      }
      expect(got === wanted, `${message} (it is ${String(got)})`)
      await settled(page)
    }
    const shown = async () => ((await id("dk1-field").textContent()) ?? "").replace(/\s+/g, "")
    const sent = () =>
      page.evaluate(() => document.querySelector<HTMLInputElement>('input[name="due"]')?.value)
    await id("dk1-field").evaluate((element) => element.scrollIntoView({ block: "center" }))
    expect(
      (await shown()) === "03/14/2026",
      `a date picker's field writes its day (${await shown()})`
    )
    expect((await sent()) === "2026-03-14", "and submits it")
    expect((await attribute("dk1-trigger", "aria-haspopup")) === "dialog", "its button has a popup")
    await id("dk1-trigger").click()
    await until(() => present("dk1-popup"), true, "which opens its calendar")
    expect(
      (await id("dk1-heading").textContent())?.trim() === "March 2026",
      "on the month of its day"
    )
    expect(
      (await attribute("dk1-2026-03-14", "data-selected")) === "",
      "where its day is the chosen one"
    )
    await snapshot("a date picker with its calendar open")
    await id("dk1-2026-03-20").click()
    await until(() => present("dk1-popup"), false, "a day picked closes the calendar")
    expect((await shown()) === "03/20/2026", "and is written into the field")
    expect((await id("dk1-output").textContent()) === "2026-03-20", "the caller hears it")
    expect((await sent()) === "2026-03-20", "and the form's value follows")
    expect((await focused()) === "dk1-trigger", "focus goes back to the button")
    await id("dk1-month-0").click()
    await settled(page)
    await page.keyboard.type("04")
    await settled(page)
    expect((await id("dk1-output").textContent()) === "2026-04-20", "a day typed is its value too")
    await id("dk1-trigger").click()
    await until(() => present("dk1-popup"), true, "opened again")
    expect(
      (await id("dk1-heading").textContent())?.trim() === "April 2026",
      "the calendar shows the month that was typed"
    )
    await snapshot("a date picker after a month was typed")
    await key("Escape")
    await until(() => present("dk1-popup"), false, "Escape closes it")

    // A range: a field for each end and one calendar, open until the range is whole.
    const written = async (testid: string) =>
      ((await id(testid).textContent()) ?? "").replace(/\s+/g, "")
    const trip = () => id("dk2-output").textContent()
    const tripSent = () =>
      page.evaluate(() =>
        [...document.querySelectorAll<HTMLInputElement>('input[name="trip"]')]
          .map((each) => each.value)
          .join(",")
      )
    await id("dk2-start").evaluate((element) => element.scrollIntoView({ block: "center" }))
    expect(
      (await written("dk2-start")) === "mm/dd/yyyy" && (await written("dk2-end")) === "mm/dd/yyyy",
      "a range picker has a field for each end"
    )
    expect((await attribute("dk2-clear", "data-disabled")) === "", "and nothing to clear")
    expect((await attribute("dk2-week", "aria-pressed")) === "false", "nor a preset that is it")
    await id("dk2-trigger").click()
    await until(() => present("dk2-popup"), true, "its calendar opens")
    expect(
      (await id("dk2-heading").textContent())?.trim() === "March 2026",
      "on the month asked for"
    )
    await snapshot("a range picker open")
    await id("dk2-2026-03-10").click()
    await settled(page)
    expect(await present("dk2-popup"), "the first day picked keeps it open")
    expect((await written("dk2-start")) === "03/10/2026", "and is the first field's")
    expect(
      (await trip()) === '{"start":"2026-03-10","end":null}',
      `heard with no last day yet (${await trip()})`
    )
    expect((await attribute("dk2-2026-03-10", "data-range-start")) === "", "where the range begins")
    await snapshot("a range begun")
    await id("dk2-2026-03-14").click()
    await until(() => present("dk2-popup"), false, "the second day closes it")
    expect((await written("dk2-end")) === "03/14/2026", "and is the last field's")
    expect(
      (await trip()) === '{"start":"2026-03-10","end":"2026-03-14"}',
      `the range is heard whole (${await trip()})`
    )
    expect((await tripSent()) === "2026-03-10,2026-03-14", "and each end is submitted")
    expect((await focused()) === "dk2-trigger", "focus goes back to the button")
    await snapshot("a range picked")
    await id("dk2-end-month-0").click()
    await settled(page)
    await page.keyboard.type("02")
    await settled(page)
    expect(
      (await attribute("dk2-end", "data-invalid")) === "",
      "a last day before the first is invalid"
    )
    await id("dk2-week").click()
    await settled(page)
    expect(
      (await trip()) === '{"start":"2026-03-09","end":"2026-03-15"}',
      `a preset pressed is the value (${await trip()})`
    )
    expect((await written("dk2-end")) === "03/15/2026", "written into the fields")
    expect((await attribute("dk2-week", "data-pressed")) === "", "and says it is the value")
    await snapshot("a range from a preset")
    await id("dk2-clear").click()
    await settled(page)
    expect((await trip()) === "null", "the clear button empties it")
    expect((await written("dk2-start")) === "mm/dd/yyyy", "both fields")
    expect((await focused()) === "dk2-start-month-0", "and gives focus to the first field")
    expect((await attribute("dk2-clear", "data-disabled")) === "", "with nothing left to clear")
    await snapshot("a range cleared")

    expect((await attribute("pg1", "aria-label")) === "Pagination", "pages are a navigation")
    expect(
      (await attribute("pg1-1", "aria-label")) === "Aller à la page 1",
      "its pages are named in the page's words"
    )
    expect((await attribute("pg1-previous", "aria-label")) === "Page précédente", "and Previous")
    expect((await attribute("pg1-next", "aria-label")) === "Page suivante", "and Next")
    const row = () =>
      page.evaluate(() =>
        [...document.querySelectorAll('[data-testid="pg1"] > *')]
          .slice(1, -1)
          .map((each) => each.textContent?.trim())
          .join(" ")
      )
    expect(
      (await row()) === "1 2 3 4 5 … 20",
      `the first of them, a mark, and the last (${await row()})`
    )
    expect(
      (await attribute("pg1-1", "aria-current")) === "page",
      "the page shown is the current one"
    )
    expect((await attribute("pg1-previous", "data-disabled")) === "", "with none before it")
    await snapshot("pagination on its first page")
    await id("pg1-5").click()
    await settled(page)
    expect((await row()) === "1 … 4 5 6 … 20", `the row follows the page (${await row()})`)
    expect((await id("pg1-output").textContent()) === "5", "and the caller hears it")
    expect((await focused()) === "pg1-5", "the page pressed keeps focus")
    await id("pg1-next").click()
    await settled(page)
    expect((await attribute("pg1-6", "aria-current")) === "page", "Next goes a page on")
    await snapshot("pagination in the middle")

    await id("s5-trigger").click()
    await until(() => present("s5-popup"), true, "a select with groups opens")
    expect((await attribute("s5-fruit", "role")) === "group", "its items are in groups")
    expect(
      (await attribute("s5-fruit", "aria-labelledby")) === "s5-fruit-label",
      "each named by its label"
    )
    expect(
      (await attribute("s5-lone", "role")) === "presentation",
      "a label with no group around it is plain text"
    )
    expect(
      (await attribute("s5-separator", "role")) === "separator",
      "a line stands between groups"
    )
    await key("End")
    expect((await focused()) === "s5-Carrot", "the keys go through every group's items")
    await snapshot("a select with groups")
    await key("Escape")
    await until(() => present("s5-popup"), false, "Escape closes it")
  },
  async groups({ page, snapshot, id, present, attribute }) {
    const until = async (read: () => Promise<unknown>, wanted: unknown, message: string) => {
      const from = Date.now()
      let got = await read()
      while (got !== wanted && Date.now() - from < 3000) {
        await page.waitForTimeout(25)
        got = await read()
      }
      expect(got === wanted, `${message} (it is ${String(got)})`)
      await settled(page)
    }
    await id("ac2-input").evaluate((element) => element.scrollIntoView({ block: "center" }))
    expect(
      (await id("ac2-input").inputValue()) === "Par",
      "an input with a text to begin with says it, as its server drew it"
    )
    await snapshot("an autocomplete with a text to begin with")
    await id("ac2-input").focus()
    await page.keyboard.press("End")
    await page.keyboard.type("i")
    await until(() => present("ac2-popup"), true, "typing opens its suggestions")
    expect((await attribute("ac2-west", "role")) === "group", "its suggestions are in groups")
    expect(
      (await attribute("ac2-west", "aria-labelledby")) === "ac2-west-label",
      "each named by its label"
    )
    expect(
      (await attribute("ac2-west", "hidden")) === null,
      "a group with a suggestion shown is shown"
    )
    expect(
      (await attribute("ac2-north", "hidden")) !== null,
      "and one with none shown is hidden, its label with it"
    )
    expect(
      (await attribute("ac2-lone", "role")) === "presentation",
      "a label with no group around it is plain text"
    )
    expect(
      (await attribute("ac2-separator", "role")) === "separator",
      "a line stands between groups"
    )
    await snapshot("an autocomplete with one group shown")
    await page.keyboard.press("ArrowDown")
    await settled(page)
    expect(
      (await attribute("ac2-input", "aria-activedescendant")) === "ac2-Paris",
      "the arrows go to what is shown, past a hidden group"
    )
    await page.keyboard.press("Enter")
    await until(() => present("ac2-popup"), false, "Enter takes it")
    expect((await id("ac2-input").inputValue()) === "Paris", "and writes it into the input")
  },
  async container({ page, snapshot, id, present }) {
    await id("pc1-trigger").evaluate((element) => element.scrollIntoView({ block: "center" }))
    await id("pc1-trigger").click()
    const from = Date.now()
    while (!(await present("pc1-popup")) && Date.now() - from < 3000) await page.waitForTimeout(25)
    await settled(page)
    expect(await present("pc1-popup"), "a popup inside a portal provider opens")
    const where = await id("pc1-popup").evaluate(
      (element) =>
        element.closest("[data-kirana-portal]")?.parentElement?.getAttribute("data-testid") ?? null
    )
    expect(
      where === "pc1-box",
      `and is drawn in the provider's container, not the page's end (${where})`
    )
    await snapshot("a popup in a container")
    await page.keyboard.press("Escape")
    const closing = Date.now()
    while ((await present("pc1-popup")) && Date.now() - closing < 3000)
      await page.waitForTimeout(25)
    await settled(page)
    expect(!(await present("pc1-popup")), "Escape closes it")
  },
  async command({ page, snapshot, id, present, attribute, focused }) {
    const key = async (name: string) => {
      await page.keyboard.press(name)
      await settled(page)
    }
    const hidden = async (testid: string) => (await attribute(testid, "hidden")) !== null
    await id("in1").scrollIntoViewIfNeeded()
    expect((await attribute("in1-label", "for")) === "in1", "a label names its control")
    await id("in1-label").click()
    await settled(page)
    expect((await focused()) === "in1", "and a press on it reaches the control")
    expect((await attribute("in1", "data-focused")) === "", "an input says it has focus")
    await page.keyboard.type("Ada")
    await settled(page)
    expect((await attribute("in1", "data-filled")) === "", "that it holds something")
    expect((await attribute("in1", "data-dirty")) === "", "that it changed")
    expect((await id("in1-output").textContent()) === "Ada", "and the caller hears the text")
    await snapshot("an input typed in")
    await id("in2-label").click()
    await settled(page)
    expect((await focused()) === "in2-input", "in a field, the label is the field's")
    expect((await attribute("in1", "data-touched")) === "", "an input left says so")
    expect(
      (await attribute("in2-input", "id")) === "in2-control",
      "and the input is the field's control"
    )
    await page.keyboard.type("a")
    await settled(page)
    expect((await attribute("in2", "data-dirty")) === "", "the field hears what is typed in it")
    await snapshot("an input in a field")

    expect((await attribute("cm1-input", "role")) === "combobox", "a command's input is a combobox")
    expect((await attribute("cm1-input", "aria-controls")) === "cm1-list", "of its list")
    expect((await attribute("cm1-file", "role")) === "group", "items are in groups")
    expect(
      (await attribute("cm1-file", "aria-labelledby")) === "cm1-file-heading",
      "named by their headings"
    )
    // At rest, before it is used: the first command is highlighted already (`autoHighlight`).
    expect(
      (await attribute("cm1-new", "data-highlighted")) === "",
      "at rest, the first command is highlighted"
    )
    await id("cm1-input").focus()
    await settled(page)
    expect(
      (await attribute("cm1-input", "aria-activedescendant")) === "cm1-new",
      "with focus in the input, the first command is the one Enter does"
    )
    expect((await attribute("cm1-new", "data-highlighted")) === "", "and is highlighted")
    await snapshot("a command list in use")
    await key("ArrowUp")
    expect(
      (await attribute("cm1-input", "aria-activedescendant")) === "cm1-copy",
      "a step back from the first goes round to the last, past a disabled one"
    )
    await key("ArrowDown")
    await key("ArrowDown")
    expect(
      (await attribute("cm1-open", "data-highlighted")) === "",
      "the arrows move the highlight"
    )
    await key("Enter")
    expect((await id("cm1-output").textContent()) === "open", "Enter chooses it")
    expect((await focused()) === "cm1-input", "and focus stays in the input")
    await id("cm1-paste").click({ force: true })
    await settled(page)
    expect((await id("cm1-output").textContent()) === "open", "a disabled item is not chosen")

    await page.keyboard.type("lo")
    await settled(page)
    expect(!(await hidden("cm1-open")), "an item answers to its keywords")
    expect(await hidden("cm1-new"), "one that does not match is hidden")
    expect(await hidden("cm1-edit"), "and so is a group with none shown")
    expect(await hidden("cm1-separator"), "and the line between groups")
    expect(
      (await attribute("cm1-input", "aria-activedescendant")) === "cm1-open",
      "the highlight is on the first still shown"
    )
    await snapshot("a command list filtered")
    await page.keyboard.type("x")
    await settled(page)
    expect(await present("cm1-empty"), "nothing found is said")
    expect((await attribute("cm1-list", "data-empty")) === "", "and the list says it is empty")
    await snapshot("a command list with nothing found")
    await key("Backspace")
    await key("Backspace")
    await key("Backspace")
    expect(!(await present("cm1-empty")), "emptied, every command is back")
    expect(!(await hidden("cm1-edit")), "with its group")
    await id("cm1-copy").click()
    await settled(page)
    expect(
      (await id("cm1-output").textContent()) === "Copy",
      "a press chooses an item, one given no value named by its text"
    )
    await snapshot("a command list emptied again")

    // A highlight its caller holds, items that hear their own choosing, and rows that stay.
    const lit = async (testid: string) => (await attribute(testid, "data-highlighted")) === ""
    const ran = async () => await id("cm2-output").textContent()
    await id("cm2").scrollIntoViewIfNeeded()
    expect(await lit("cm2-beta"), "the caller's highlight wins over the first item")
    expect(!(await lit("cm2-alpha")), "which is not highlighted")
    await id("cm2-input").focus()
    await settled(page)
    expect(
      (await attribute("cm2-input", "aria-activedescendant")) === "cm2-beta",
      "with focus in the input, the caller's item is the one Enter does"
    )
    await key("ArrowUp")
    expect((await id("cm2-lit").textContent()) === "alpha", "a key asks the caller")
    expect(await lit("cm2-alpha"), "who moves it")
    await key("Enter")
    expect(
      (await ran()) === "item:alpha root:alpha",
      "an item hears its own choosing before the root does"
    )
    await snapshot("a command list whose caller holds the highlight")
    await id("cm2-none").click()
    await settled(page)
    expect(
      !(await lit("cm2-alpha")) && !(await lit("cm2-beta")),
      "the caller's null: no item is highlighted"
    )
    expect(
      (await attribute("cm2-input", "aria-activedescendant")) === null,
      "and the input names none"
    )
    await id("cm2-gamma-button").click()
    await settled(page)
    expect(await lit("cm2-gamma"), "the caller moves it where it likes")
    await id("cm2-input").focus()
    await settled(page)
    await key("Enter")
    expect(
      (await ran()) === "item:alpha root:alpha root:gamma",
      "Enter chooses the caller's item; one with no handler of its own, the root alone hears"
    )
    await page.keyboard.type("zz")
    await settled(page)
    expect(await hidden("cm2-alpha"), "what is typed hides what does not match")
    expect(!(await hidden("cm2-create")), "but an item that always renders stays")
    expect(!(await hidden("cm2-more")), "and so does a group that always renders")
    expect(await hidden("cm2-gamma"), "whose items are filtered still")
    expect(await present("cm2-empty"), "nothing matched, and that is said")
    expect((await attribute("cm2-list", "data-empty")) === "", "by the list too")
    expect(
      (await id("cm2-lit").textContent()) === "create",
      "what is typed asks for the first item shown"
    )
    expect(await lit("cm2-create"), "and the caller puts it there")
    await snapshot("a command list with rows that always render")
    await key("Enter")
    expect((await ran()) === "item:create root:create", "a kept item is chosen as any other")
    await key("Backspace")
    await key("Backspace")
    expect(!(await hidden("cm2-alpha")), "emptied, every item is back")
  },
  async "combobox-data"({ page, snapshot, id, present, attribute, focused }) {
    const key = async (name: string) => {
      await page.keyboard.press(name)
      await settled(page)
    }
    const drawn = (popup: string) =>
      page.evaluate(
        (testid) =>
          [...document.querySelectorAll<HTMLElement>(`[data-testid="${testid}"] [role="option"]`)]
            .map((each) => `${each.id}${each.hidden ? " hidden" : ""}`)
            .join(),
        popup
      )
    const groups = () =>
      page.evaluate(() =>
        [...document.querySelectorAll('[data-testid="cd1-list"] [role="group"]')]
          .map((each) => each.id)
          .join()
      )
    const text = (testid: string) =>
      id(testid).evaluate((element) => (element.textContent ?? "").trim())
    const sent = () =>
      page.evaluate(() => document.querySelector<HTMLInputElement>('input[name="berry"]')?.value)
    await id("cd1-trigger").evaluate((element) => element.scrollIntoView({ block: "center" }))

    // Items given as data, in groups, behind a button that is the combobox.
    expect(
      (await text("cd1-value")) === "Pick one",
      "a value part says its placeholder while nothing is chosen"
    )
    expect(
      (await attribute("cd1-status", "role")) === "status" &&
        (await attribute("cd1-status", "aria-live")) === "polite" &&
        (await attribute("cd1-status", "aria-atomic")) === "true",
      "a status is one that is said politely and whole"
    )
    expect((await text("cd1-status")) === "", "in the page before it has anything to say")
    await id("cd1-trigger").click()
    await settled(page)
    await snapshot("a list drawn from data, in its groups")
    expect((await focused()) === "cd1-input", "opened, its input has focus")
    expect(
      (await drawn("cd1-popup")) === "cd1-apple,cd1-apricot,cd1-banana,cd1-beet,cd1-carrot",
      "every item of the data is drawn"
    )
    expect((await groups()) === "cd1-g-Fruits,cd1-g-Roots", "in the groups it was given in")
    expect(
      (await attribute("cd1-g-Fruits", "aria-labelledby")) === "cd1-g-Fruits-label",
      "each named by its label"
    )
    expect(
      (await attribute("cd1-banana", "aria-disabled")) === "true",
      "an item its data disables is disabled"
    )
    await id("cd1-apricot").evaluate((element) => {
      ;(element as HTMLElement & { kept?: boolean }).kept = true
    })
    await page.keyboard.type("ap")
    await settled(page)
    await snapshot("data filtered by what is typed")
    expect(
      (await drawn("cd1-popup")) === "cd1-apple,cd1-apricot",
      "typed at, only what is left is in the page: nothing is hidden"
    )
    expect((await groups()) === "cd1-g-Fruits", "a group with nothing left is not drawn")
    expect(
      await id("cd1-apricot").evaluate(
        (element) => (element as HTMLElement & { kept?: boolean }).kept === true
      ),
      "an item that is left keeps its element"
    )
    expect(
      (await attribute("cd1-input", "aria-activedescendant")) === "cd1-apple",
      "the first item left is highlighted once it is in the page"
    )
    expect((await text("cd1-status")) === "2 left", "the status says what its caller writes")
    await page.keyboard.type("x")
    await settled(page)
    await snapshot("no data left")
    expect((await drawn("cd1-popup")) === "", "nothing holds the text")
    expect(await present("cd1-empty"), "and the list says so")
    expect((await text("cd1-status")) === "0 left", "as the status does")
    await key("Backspace")
    expect(!(await present("cd1-empty")), "until something does again")
    await key("ArrowDown")
    await key("Enter")
    await snapshot("chosen from data")
    expect(!(await present("cd1-popup")), "Enter chooses the highlighted item and closes")
    expect((await text("cd1-value")) === "Apricot", "the value part says the chosen item's label")
    expect((await focused()) === "cd1-trigger", "and focus is back on the button")
    expect((await text("cd1-status")) === "", "the status is still there, with nothing to say")

    // A combobox that is only to be read.
    expect(
      (await id("cd2-input").inputValue()) === "Cherry",
      "a value is named from the data before the list has opened"
    )
    expect(
      (await attribute("cd2-input", "readonly")) === "" &&
        (await attribute("cd2-input", "aria-readonly")) === "true" &&
        (await attribute("cd2-input", "data-readonly")) === "",
      "read only, its input says so"
    )
    await id("cd2-input").click()
    await settled(page)
    await snapshot("read only, open")
    expect(await present("cd2-popup"), "a press opens it all the same: only its value is locked")
    expect((await focused()) === "cd2-input", "with focus in its input")
    expect(
      (await attribute("cd2-popup", "aria-readonly")) === "true",
      "its list says it is to be read"
    )
    expect(
      (await attribute("cd2-input", "aria-activedescendant")) === "cd2-cherry",
      "on the chosen item"
    )
    await page.keyboard.type("b")
    await key("ArrowUp")
    expect(
      (await id("cd2-input").inputValue()) === "Cherry" &&
        (await drawn("cd2-popup")) === "cd2-blackberry,cd2-blueberry,cd2-cherry",
      "nothing typed is taken, so nothing is filtered"
    )
    expect(
      (await attribute("cd2-input", "aria-activedescendant")) === "cd2-blueberry",
      "the arrows go through it"
    )
    await key("Enter")
    await id("cd2-blackberry").click()
    await settled(page)
    expect(
      (await present("cd2-popup")) && (await sent()) === "cherry",
      "neither Enter nor a press chooses"
    )
    await key("Escape")
    expect(!(await present("cd2-popup")), "Escape closes it")
    await id("cd2-clear").click()
    await settled(page)
    expect((await id("cd2-input").inputValue()) === "Cherry", "its clear button does nothing")
    expect((await sent()) === "cherry", "and its value is still submitted")
    await snapshot("read only")
    await id("cd2-unlock").click()
    await settled(page)
    expect((await attribute("cd2-input", "readonly")) === null, "no longer read only")
    await id("cd2-input").focus()
    await id("cd2-input").fill("")
    await page.keyboard.type("bl")
    await settled(page)
    await snapshot("a flat list drawn from data")
    expect(
      (await drawn("cd2-popup")) === "cd2-blackberry,cd2-blueberry",
      "it opens on what is left of its data"
    )
    await key("Enter")
    expect((await sent()) === "blackberry", "and what is chosen is its value")
    expect((await id("cd2-input").inputValue()) === "Blackberry", "which the input names")

    const city = () =>
      page.evaluate(() =>
        new FormData(document.querySelector<HTMLFormElement>('[data-testid="cd3-form"]')!).get(
          "city"
        )
      )
    expect(
      (await id("cd3-input").inputValue()) === "Paris",
      "a value that is an object is shown by itemToStringLabel"
    )
    expect((await city()) === "par", "and sent by itemToStringValue")
    await id("cd3-input").focus()
    await id("cd3-input").fill("")
    await page.keyboard.type("osa")
    await settled(page)
    expect((await drawn("cd3-popup")) === "cd3-osl hidden,cd3-osa,cd3-par hidden", "it filters")
    await key("Enter")
    await snapshot("a value that is an object, chosen")
    expect((await id("cd3-input").inputValue()) === "Osaka", "the one chosen is shown so")
    expect((await city()) === "osa", "and sent so")
  },
  async "menu-handle"({ page, snapshot, id, present, focused }) {
    const told = (testid: string, wanted: string) =>
      page.waitForFunction(
        ([from, text]) => document.querySelector(`[data-testid="${from}"]`)?.textContent === text,
        [testid, wanted] as const
      )
    await id("m9-move").click()
    await told("m9-state", "open")
    await snapshot("a menu opened by its handle")
    expect((await focused()) === "m9-popup", "the menu has focus, as a pointer's press gives it")
    await page.keyboard.press("ArrowDown")
    expect((await focused()) === "m9-copy", "and an arrow goes to its first item")
    await page.keyboard.press("Enter")
    await told("m9-state", "closed")
    await snapshot("an item pressed, which its handle follows")

    await id("cm9-move").click()
    await told("cm9-state", "open")
    await snapshot("a context menu opened by its handle")
    const apart = await page.evaluate(() => {
      const box = (testid: string) =>
        document.querySelector(`[data-testid="${testid}"]`)!.getBoundingClientRect()
      const area = box("cm9-area")
      const popup = box("cm9-popup")
      // A context menu's corner is 2 px along and 5 px up from where it opens.
      return [
        area.left + area.width / 2 + 2 - popup.left,
        area.top + area.height / 2 - 5 - popup.top,
      ]
    })
    expect(
      apart.every((each) => Math.abs(each) <= 1),
      `it opens at the middle of its area (${apart.join(", ")} off)`
    )
    await page.keyboard.press("Escape")
    await told("cm9-state", "closed")
    await snapshot("closed by Escape")
    expect(!(await present("cm9-popup")), "and closes as any")
  },

  async menubar({ page, snapshot, id, present, attribute, focused }) {
    const key = async (name: string) => {
      await page.keyboard.press(name)
      await settled(page)
    }
    await id("mb1").evaluate((element) => element.scrollIntoView({ block: "start" }))
    expect((await attribute("mb1", "role")) === "menubar", "the bar is a menubar")
    expect((await attribute("mb1-file", "role")) === "menuitem", "a menu's trigger is its item")
    expect((await attribute("mb1-file", "aria-haspopup")) === "menu", "that has a menu")
    expect((await attribute("mb1-file", "tabindex")) === "0", "before focus, the first menu")
    expect((await attribute("mb1-edit", "tabindex")) === "-1", "is the bar's one stop for Tab")
    expect((await attribute("mb1-help", "tabindex")) === "-1", "and the last is none")

    await id("mb1-file").focus()
    await key("ArrowRight")
    expect((await focused()) === "mb1-edit", "ArrowRight goes to the next trigger")
    await key("ArrowRight")
    expect((await focused()) === "mb1-help", "past a disabled one")
    await key("ArrowRight")
    expect((await focused()) === "mb1-file", "and round")
    await snapshot("focus in the bar")
    expect((await attribute("mb1-file", "tabindex")) === "0", "the bar is one stop")
    expect((await attribute("mb1-help", "tabindex")) === "-1", "at the trigger focus was on")

    await key("ArrowDown")
    await snapshot("a menu open")
    expect((await focused()) === "mb1f-new", "ArrowDown opens the menu on its first item")
    await key("ArrowRight")
    await snapshot("the next menu in its place")
    expect(!(await present("mb1f-popup")), "ArrowRight closes it")
    expect((await focused()) === "mb1e-undo", "and opens the next, on its first item")

    await key("ArrowDown")
    await key("ArrowRight")
    expect((await focused()) === "mb1em-next", "on a submenu's trigger, the arrow opens it")
    expect(await present("mb1e-popup"), "and its menu stays")
    await key("ArrowLeft")
    expect((await focused()) === "mb1e-find", "the arrow back closes the submenu only")
    await key("ArrowRight")
    await key("ArrowRight")
    await snapshot("across from a submenu")
    expect((await focused()) === "mb1h-about", "from an item that opens nothing, across")
    expect(!(await present("mb1em-popup")), "the submenu has closed")
    expect(!(await present("mb1e-popup")), "and its menu")
    await key("ArrowLeft")
    expect((await focused()) === "mb1e-undo", "ArrowLeft goes back, past the disabled menu")
    await key("Escape")
    expect((await focused()) === "mb1-edit", "Escape gives focus to the menu's trigger")
    expect(!(await present("mb1e-popup")), "and nothing is open")

    await id("mb1-help").hover()
    await settled(page)
    expect(!(await present("mb1h-popup")), "with nothing open, the pointer opens nothing")
    await id("mb1-file").click()
    await settled(page)
    expect(await present("mb1f-popup"), "a press opens a menu")
    await id("mb1-help").hover()
    await snapshot("another opened by the pointer")
    expect(await present("mb1h-popup"), "the pointer on another trigger opens that one")
    expect(!(await present("mb1f-popup")), "in place of the first")
    await id("mb1h-about").click()
    await snapshot("chosen")
    expect(!(await present("mb1h-popup")), "a chosen item closes the menu")
    expect((await id("mb1-output").textContent()) === "mb1h-about", "and is heard")
    expect((await focused()) === "mb1-help", "focus is on its trigger")
  },

  async "checkbox-group"({ page, snapshot, id, attribute, focused }) {
    const output = () => id("cg1-output").textContent()
    const sent = () =>
      page.evaluate(() =>
        new FormData(document.querySelector<HTMLFormElement>('[data-testid="cg1-form"]')!)
          .getAll("topping")
          .join()
      )
    const input = (testid: string, name: string) =>
      id(testid).evaluate(
        (element, wanted) => element.querySelector("input")?.getAttribute(wanted) ?? null,
        name
      )
    const checked = (testid: string) => attribute(testid, "aria-checked")
    await snapshot("at rest")
    expect((await attribute("cg1", "role")) === "group", "the root groups the boxes")
    expect((await checked("cg1-ham")) === "true", "a box whose value the group holds is checked")
    expect((await checked("cg1-cheese")) === "false", "and no other")
    expect((await checked("cg1-all")) === "mixed", "the parent is mixed while some are")
    expect((await attribute("cg1-all", "data-indeterminate")) === "", "for a style too")
    expect((await attribute("cg1-all", "data-parent")) === "", "and says it is the parent")
    expect(
      (await attribute("cg1-all", "aria-controls")) === "cg1-0 cg1-1 cg1-2",
      "the parent names the boxes it stands for"
    )
    expect((await attribute("cg1-olives", "id")) === "cg1-2", "each by its place in `allValues`")
    expect((await sent()) === "ham", "a checked box is submitted under its name, as its value")
    expect((await input("cg1-all", "name")) === null, "the parent is not submitted")

    await id("cg1-olives").click()
    await snapshot("a box checked by a press")
    expect((await output()) === "ham,olives", "the caller hears the group's value")
    expect((await sent()) === "ham,olives", "and the form has both")
    await id("cg1-cheese").focus()
    await page.keyboard.press("Space")
    expect((await checked("cg1-cheese")) === "true", "Space checks a box")
    expect((await checked("cg1-all")) === "true", "every box checked: the parent is checked")
    await page.keyboard.press("Space")
    await snapshot("a box unchecked by Space")
    expect((await output()) === "ham,olives", "and unchecks it")

    await id("cg1-all").click()
    await snapshot("every box set by the parent")
    expect((await output()) === "cheese,ham,olives", "a mixed parent checks every box")
    await id("cg1-all").click()
    await snapshot("every box cleared by the parent")
    expect((await output()) === "", "pressed again, it unchecks them all")
    expect((await checked("cg1-all")) === "false", "and is unchecked")
    expect((await sent()) === "", "nothing is submitted")
    await id("cg1-all").click()
    await snapshot("back to the mixed set")
    expect((await output()) === "ham,olives", "and again, it goes back to the set it started from")
    expect((await checked("cg1-all")) === "mixed", "which is mixed")

    await id("cg1-reset").click()
    await snapshot("after a reset")
    expect((await output()) === "ham", "a reset puts the group back to its first value")
    expect((await sent()) === "ham", "and its native inputs with it")
    expect((await checked("cg1-olives")) === "false", "a box says so")

    expect(
      (await attribute("cg2-group", "id")) === "cg2-control",
      "in a field, the field's control"
    )
    expect(
      (await attribute("cg2-group", "aria-labelledby")) === "cg2-label",
      "named by the field's label"
    )
    expect((await input("cg2-straw", "name")) === "extras", "its boxes take the field's name")
    expect(
      (await input("cg2-straw", "id")) === "cg2-straw-input",
      "and none takes the id the label is for"
    )
    expect((await attribute("cg2-napkins", "aria-labelledby")) === null, "or the label")
    expect((await attribute("cg2", "data-filled")) === "", "the field is filled by the values")
    await id("cg2-label").click()
    expect((await focused()) === "cg2-napkins", "a press on the label goes to the first box")
    await id("cg2-napkins").click()
    await snapshot("a group in a field, emptied")
    expect((await attribute("cg2", "data-filled")) === null, "empty, the field is not filled")
    expect((await attribute("cg2", "data-dirty")) === "", "and is dirty")
    expect((await attribute("cg2-straw", "data-dirty")) === "", "which every box says")
  },

  async "read-only"({ page, snapshot, id, present, attribute, focused }) {
    // Where the page stands when the list opens is the scenario's to say, not a focus's.
    await id("ro1").evaluate((element) => element.scrollIntoView({ block: "center" }))
    await snapshot("at rest")
    expect((await attribute("ro1-thumb", "aria-readonly")) === "true", "a read-only thumb says so")
    expect((await attribute("ro1", "data-readonly")) === "", "and every part, for a style")
    expect((await attribute("ro1-control", "data-readonly")) === "", "the control too")
    expect((await attribute("ro1-thumb", "tabindex")) === "0", "it is still a stop for Tab")
    expect((await attribute("ro1-thumb", "aria-disabled")) === null, "and is not disabled")
    await id("ro1-thumb").focus()
    // A key it does not answer is the page's: only one that scrolls nothing is pressed here.
    await page.keyboard.press("ArrowRight")
    await page.keyboard.press("Shift+ArrowRight")
    expect((await attribute("ro1-thumb", "aria-valuenow")) === "40", "no key moves it")
    const box = (await id("ro1-control").boundingBox())!
    await page.mouse.click(box.x + box.width * 0.9, box.y + box.height / 2)
    await snapshot("a read-only slider, pressed")
    expect((await attribute("ro1-thumb", "aria-valuenow")) === "40", "and no press")
    expect((await attribute("ro1", "data-dragging")) === null, "nothing is dragged")
    expect((await focused()) === "ro1-thumb", "the press leaves focus on its thumb")

    expect(
      (await attribute("ro2-trigger", "aria-readonly")) === "true",
      "a read-only select says so"
    )
    expect((await attribute("ro2-trigger", "data-readonly")) === "", "for a style too")
    expect((await attribute("ro2-trigger", "disabled")) === null, "it is not disabled")
    await id("ro2-trigger").evaluate((element) => element.scrollIntoView({ block: "center" }))
    await id("ro2-trigger").click()
    await snapshot("a read-only select, open")
    expect(await present("ro2-popup"), "its list still opens, to be read")
    expect((await attribute("ro2-popup", "aria-readonly")) === "true", "and says it is read-only")
    expect((await focused()) === "ro2-Banana", "focus is on the chosen item")
    await page.keyboard.press("ArrowUp")
    expect((await focused()) === "ro2-Apple", "the arrows still move through it")
    await page.keyboard.press("Enter")
    await id("ro2-Apple").click()
    await snapshot("a read-only select, an item pressed")
    expect(await present("ro2-popup"), "a press on an item chooses nothing and closes nothing")
    expect((await id("ro2-value").textContent()) === "Banana", "the value is as it was")
    expect((await attribute("ro2-Apple", "aria-selected")) === "false", "and the item not chosen")
    await page.keyboard.press("Escape")
    await snapshot("a read-only select, closed")
    expect(!(await present("ro2-popup")), "Escape closes it")
    expect((await focused()) === "ro2-trigger", "and focus is back on the trigger")
  },
  async editing({ page, snapshot, id, attribute, focused }) {
    const key = async (name: string) => {
      await page.keyboard.press(name)
      await settled(page)
    }
    const press = async (testid: string) => {
      await id(testid).click()
      await settled(page)
    }
    const text = async (testid: string) => (await id(testid).textContent())?.trim()
    const shown = (testid: string) =>
      id(testid).evaluate((element) => !(element as HTMLElement).hidden)
    await id("rt1").evaluate((element) => element.scrollIntoView({ block: "center" }))

    // A rating: radios, one stop for Tab, halves.
    expect((await attribute("rt1", "role")) === "radiogroup", "a rating is a radio group")
    expect((await attribute("rt1-2", "aria-checked")) === "true", "the item at its value is chosen")
    expect((await attribute("rt1-2", "tabindex")) === "0", "and is where Tab stops")
    expect((await attribute("rt1-2", "aria-label")) === "2 sur 5", "named in the page's words")
    expect((await attribute("rt1-3", "data-filled")) === null, "the items after it are not filled")
    await snapshot("a rating at rest")
    await press("rt1-4")
    expect((await text("rt1-output")) === "4", "a press gives the item's place")
    expect((await attribute("rt1-4", "aria-checked")) === "true", "and the item is the chosen one")
    await id("rt1-4").focus()
    await key("ArrowLeft")
    expect((await text("rt1-output")) === "3.5", "an arrow moves by half where halves are given")
    expect((await attribute("rt1-4", "aria-label")) === "3.5 sur 5", "and its item says the half")
    expect((await attribute("rt1-4", "data-half")) === "", "the item it half fills says so")
    expect((await focused()) === "rt1-4", "focus is on the item that holds the value")
    expect(
      (await page.evaluate(
        () => (document.querySelector('input[name="stars"]') as HTMLInputElement).value
      )) === "3.5",
      "and a form reads it"
    )
    await snapshot("a rating at a half")
    await key("Home")
    expect((await text("rt1-output")) === "0.5", "Home is the least that can be given")

    // Steps: tabs in order.
    expect((await attribute("st1-list", "role")) === "tablist", "steps are tabs")
    expect((await attribute("st1-trigger-0", "aria-selected")) === "true", "the first is shown")
    expect(
      (await attribute("st1-trigger-2", "aria-disabled")) === "true",
      "in order, a step not reached cannot be gone to"
    )
    expect(await shown("st1-content-0"), "its content is in the page")
    expect(!(await shown("st1-content-1")), "and the others are hidden")
    await snapshot("steps at the first")
    // Pressed all the same: the runner would wait for a step that says it is disabled.
    await id("st1-trigger-2").click({ force: true })
    await settled(page)
    expect((await text("st1-output")) === "0", "a press on a step not reached does nothing")
    await press("st1-next")
    expect((await text("st1-output")) === "1", "Next goes a step on")
    expect((await attribute("st1-item-0", "data-complete")) === "", "the step before is done")
    expect((await attribute("st1-item-1", "data-current")) === "", "and this one is the current")
    await snapshot("steps at the second")
    await id("st1-trigger-1").focus()
    await key("ArrowLeft")
    expect((await focused()) === "st1-trigger-0", "the arrows move between the steps")
    expect((await text("st1-output")) === "1", "without going to one")
    await key("Enter")
    expect((await text("st1-output")) === "0", "a press on a step that is done goes back to it")
    await press("st1-next")
    await press("st1-next")
    await press("st1-next")
    expect((await text("st1-output")) === "3", "past the last, every step is done")
    expect(await shown("st1-completed"), "and what is shown then is in the page")
    expect((await attribute("st1-next", "data-disabled")) === "", "with nothing after it")
    await snapshot("steps all done")

    // An editable text.
    expect((await text("ed1-preview")) === "Apollo", "an editable reads as its text")
    expect(!(await shown("ed1-input")), "with its input hidden")
    expect((await attribute("ed1-input", "id")) === "ed1-entry", "its input keeps the page's id")
    await snapshot("an editable at rest")
    await press("ed1-edit")
    expect(
      (await focused()) === "ed1-input",
      "its trigger starts the edit, with focus in the input"
    )
    expect((await attribute("ed1", "data-editing")) === "", "and the root says so")
    expect(!(await shown("ed1-preview")), "the preview is hidden meanwhile")
    await snapshot("an editable being edited")
    await page.keyboard.type("Atlas")
    await key("Enter")
    expect((await text("ed1-output")) === "Atlas", "Enter keeps what was typed over the selection")
    expect((await text("ed1-preview")) === "Atlas", "and the preview says it")
    expect((await focused()) === "ed1-edit", "focus is back where the edit began")
    await press("ed1-edit")
    await page.keyboard.type("Zeus")
    await key("Escape")
    expect((await text("ed1-preview")) === "Atlas", "Escape drops what was typed")
    await id("ed1-preview").focus()
    await settled(page)
    expect((await focused()) === "ed1-input", "focus reaching the preview starts an edit too")
    await page.keyboard.type("Borealis")
    await press("ed1-submit")
    expect((await text("ed1-output")) === "Borealis", "its button keeps the edit")
    await snapshot("an editable after an edit")

    // A password that can be shown.
    expect((await attribute("pw1-input", "type")) === "password", "a password is hidden")
    expect((await attribute("pw1-toggle", "aria-label")) === "Show password", "its button says so")
    expect(
      (await attribute("pw1-toggle", "aria-pressed")) === null,
      "its name tells its state, not aria-pressed"
    )
    expect((await text("pw1-indicator")) === "hidden", "its mark is drawn from its state")
    await snapshot("a password hidden")
    await id("pw1-input").focus()
    await press("pw1-toggle")
    expect((await attribute("pw1-input", "type")) === "text", "the button shows it")
    expect((await text("pw1-output")) === "true", "and the caller hears")
    expect((await focused()) === "pw1-input", "focus stays in the input")
    expect((await attribute("pw1-indicator", "data-visible")) === "", "its mark says which it is")
    expect(
      (await attribute("pw1-toggle", "aria-label")) === "Hide password",
      "and its button's name says the other"
    )
    expect((await attribute("pw1-toggle", "aria-pressed")) === null, "still with no aria-pressed")
    expect((await text("pw1-indicator")) === "shown", "and what is drawn from its state follows")
    await snapshot("a password shown")
    await press("ef1-reset")
    expect((await attribute("pw1-input", "type")) === "password", "a reset hides it again")
    expect((await text("rt1-output")) === "2", "and the rating is what it began as")
    expect((await text("ed1-output")) === "Apollo", "and the text too")
    await snapshot("after the form is reset")
  },
  async tagging({ page, snapshot, id, attribute, focused }) {
    const key = async (name: string) => {
      await page.keyboard.press(name)
      await settled(page)
    }
    const press = async (testid: string) => {
      await id(testid).click()
      await settled(page)
    }
    const text = async (testid: string) => (await id(testid).textContent())?.trim()
    const shown = (testid: string) =>
      id(testid).evaluate((element) => !(element as HTMLElement).hidden)
    const sent = (name: string) =>
      page.evaluate(
        (field) =>
          new FormData(document.querySelector('[data-testid="tf1-form"]') as HTMLFormElement)
            .getAll(field)
            .map((each) => (typeof each === "string" ? each : each.name))
            .join(","),
        name
      )
    await id("ti1").evaluate((element) => element.scrollIntoView({ block: "center" }))

    // Tags.
    expect((await attribute("ti1-list", "role")) === "list", "the tags are a list")
    expect((await attribute("ti1-item-red", "role")) === "listitem", "each an item of it")
    expect(
      (await attribute("ti1-remove-red", "aria-label")) === "Retirer red",
      "its button named in the page's words"
    )
    expect((await attribute("ti1-edit-red", "aria-label")) === "Modifier red", "its input too")
    expect((await attribute("ti1-clear", "aria-label")) === null, "Clear is named by its text")
    expect((await sent("colors")) === "red,green", "a form reads each tag under the one name")
    expect((await attribute("ti1-input", "id")) === "ti1-entry", "its input keeps the page's id")
    await snapshot("tags at rest")
    await id("ti1-input").focus()
    await page.keyboard.type("blue")
    await key("Enter")
    expect((await text("ti1-output")) === "red,green,blue", "Enter makes what was typed a tag")
    expect((await id("ti1-input").inputValue()) === "", "and empties the input")
    await page.keyboard.type("red")
    await key("Enter")
    expect((await text("ti1-refused")) === "red:duplicate", "a twin is refused, and said")
    await id("ti1-input").fill("")
    await page.keyboard.type("pink,gr")
    await settled(page)
    expect((await text("ti1-output")) === "red,green,blue,pink", "a delimiter ends a tag as typed")
    expect((await id("ti1-input").inputValue()) === "gr", "what comes after it is still typed")
    await id("ti1-input").fill("")
    await page.keyboard.type("more")
    await key("Enter")
    expect((await text("ti1-refused")) === "more:max", "one too many is refused")
    await id("ti1-input").fill("")
    await snapshot("tags after some were added")
    await key("Backspace")
    expect(
      (await focused()) === "ti1-item-pink",
      "Backspace in the empty input goes onto the last tag"
    )
    expect((await text("ti1-output")) === "red,green,blue,pink", "and takes nothing away yet")
    await key("ArrowLeft")
    expect((await focused()) === "ti1-item-blue", "the arrows move between the tags")
    await key("Backspace")
    expect((await text("ti1-output")) === "red,green,pink", "Backspace on a tag takes it away")
    expect((await focused()) === "ti1-item-green", "and focus goes to the tag before it")
    await key("Enter")
    expect((await focused()) === "ti1-edit-green", "Enter on a tag edits it in place")
    expect(!(await shown("ti1-text-green")), "its text hidden meanwhile")
    await snapshot("a tag being edited")
    await page.keyboard.type("lime")
    await key("Enter")
    expect((await text("ti1-output")) === "red,lime,pink", "and Enter keeps the edit")
    await press("ti1-remove-red")
    expect((await text("ti1-output")) === "lime,pink", "a tag's button takes it away")
    expect((await focused()) === "ti1-input", "with focus in the input")
    expect((await sent("colors")) === "lime,pink", "and the form follows")
    await snapshot("tags after an edit")

    // Files.
    expect((await attribute("fu1-dropzone", "role")) === "group", "a dropzone is a group")
    expect(
      (await attribute("fu1-dropzone", "tabindex")) === null,
      "not a control: the trigger in it is the one stop"
    )
    // The native input is the root's own, its last child: it has no name of the page's to be
    // found by, and a trigger reaches it with no dropzone around.
    const picker = page.locator('[data-testid="fu1"] > input[type="file"]:last-child')
    expect((await picker.count()) === 1, "holding a native file input")
    expect(await picker.evaluate((element) => (element as HTMLElement).hidden), "which is hidden")
    expect(!(await shown("fu1-clear")), "with nothing to clear yet")
    const [chooser] = await Promise.all([
      page.waitForEvent("filechooser"),
      id("fu1-trigger").click(),
    ])
    expect(chooser.isMultiple(), "its trigger opens the picker, for several files")
    await settled(page)
    await snapshot("a file upload at rest")
    const file = (name: string, mimeType = "text/plain") => ({
      name,
      mimeType,
      buffer: Buffer.from("abcd"),
    })
    await picker.setInputFiles([file("a.txt"), file("b.png", "image/png")])
    await settled(page)
    expect((await text("fu1-output")) === "a.txt", "a file that may be taken is")
    expect((await text("fu1-rejected")) === "b.png:type", "one that may not is told, with why")
    expect((await text("fu1-name-a.txt")) === "a.txt", "it is listed by its name")
    expect((await text("fu1-size-a.txt")) === "4 B", "and its size")
    expect(
      (await attribute("fu1-remove-a.txt", "aria-label")) === "Retirer a.txt",
      "with a way out"
    )
    expect((await attribute("fu1-clear", "aria-label")) === null, "Clear is named by its text")
    expect((await sent("docs")) === "a.txt", "a form submits what is held")
    await snapshot("a file upload holding a file")
    await picker.setInputFiles([file("b.txt"), file("c.txt")])
    await settled(page)
    expect((await text("fu1-output")) === "a.txt,b.txt", "several are held, up to its most")
    expect((await text("fu1-rejected")) === "c.txt:too-many", "and one too many is told")
    await press("fu1-remove-a.txt")
    expect((await text("fu1-output")) === "b.txt", "a file's button takes it away")
    await press("fu1-clear")
    expect((await text("fu1-output")) === "", "Clear takes them all")
    expect((await sent("docs")) === "", "and nothing is submitted")

    // A time that is typed.
    expect(
      (await attribute("tm1-hour-0", "role")) === "spinbutton",
      "each part of a time a spin button"
    )
    expect((await text("tm1-hour-0")) === "09", "the hour as the clock of the locale shows it")
    expect((await text("tm1-dayPeriod-4")) === "AM", "with its half of the day")
    expect((await sent("at")) === "09:30", "a form reads it in 24 hours")
    await snapshot("a time field at rest")
    await id("tm1-hour-0").click()
    await page.keyboard.type("4")
    await settled(page)
    expect((await focused()) === "tm1-minute-2", "an hour that is whole passes focus on")
    await page.keyboard.type("15")
    await settled(page)
    expect((await text("tm1-output")) === "04:15", "the time follows what is typed")
    expect((await focused()) === "tm1-dayPeriod-4", "and focus goes on to the half of the day")
    await page.keyboard.type("p")
    await settled(page)
    expect((await text("tm1-output")) === "16:15", "typed by its letter, it is the afternoon")
    await key("ArrowLeft")
    await key("ArrowUp")
    expect((await text("tm1-output")) === "16:16", "the arrows turn a part")
    expect((await attribute("tm1-minute-2", "aria-valuenow")) === "16", "which says its number")
    await snapshot("a time field after it was typed")
    await press("tf1-reset")
    expect((await text("ti1-output")) === "red,green", "a reset gives the tags it began with")
    expect((await text("tm1-output")) === "09:30", "and the time")
    await snapshot("after the form is reset")
  },
  async exploring({ page, snapshot, id, attribute, focused, present }) {
    const key = async (name: string) => {
      await page.keyboard.press(name)
      await settled(page)
    }
    const press = async (testid: string) => {
      await id(testid).click()
      await settled(page)
    }
    const text = async (testid: string) => (await id(testid).textContent())?.trim()
    const sent = () =>
      page.evaluate(() =>
        String(
          new FormData(document.querySelector('[data-testid="pk1-form"]') as HTMLFormElement).get(
            "color"
          )
        )
      )
    await id("tr1").evaluate((element) => element.scrollIntoView({ block: "center" }))

    // A tree: one stop for Tab, the arrows over the nodes that are shown.
    expect((await attribute("tr1", "role")) === "tree", "a tree is a tree")
    expect((await attribute("tr1-docs", "role")) === "treeitem", "each node a tree item")
    expect((await attribute("tr1-docs", "aria-expanded")) === "true", "an open branch says so")
    expect((await attribute("tr1-music", "aria-expanded")) === "false", "and a closed one")
    expect((await attribute("tr1-notes", "aria-expanded")) === null, "a leaf says neither")
    expect((await attribute("tr1-letter", "aria-level")) === "2", "a node says how deep it is")
    expect((await attribute("tr1-letter", "aria-selected")) === "true", "the chosen node says so")
    expect((await attribute("tr1-letter", "tabindex")) === "0", "and is where Tab stops")
    expect((await attribute("tr1-docs", "tabindex")) === "-1", "the others are not")
    expect(!(await present("tr1-work-group")), "a closed branch's group is not in the page")
    await snapshot("a tree at rest")
    await id("tr1-letter").focus()
    await key("ArrowUp")
    expect((await focused()) === "tr1-work", "ArrowUp goes to the node shown before")
    expect((await attribute("tr1-work", "data-highlighted")) === "", "which says it has focus")
    await key("ArrowRight")
    expect((await text("tr1-expanded")) === "docs,work", "ArrowRight opens a closed branch")
    expect((await focused()) === "tr1-work", "and focus stays on it")
    expect((await attribute("tr1-report", "aria-level")) === "3", "its children are a level down")
    await key("ArrowRight")
    expect((await focused()) === "tr1-report", "ArrowRight on an open branch goes into it")
    await snapshot("a tree opened two deep")
    await key("ArrowDown")
    await key("ArrowDown")
    expect((await focused()) === "tr1-letter", "ArrowDown goes on through the branch and out")
    await key("ArrowDown")
    expect((await focused()) === "tr1-music", "past a disabled node")
    await key("Enter")
    expect((await text("tr1-selected")) === "music", "Enter chooses a node")
    expect((await text("tr1-expanded")) === "docs,work,music", "and opens a branch")
    await key("ArrowLeft")
    expect((await text("tr1-expanded")) === "docs,work", "ArrowLeft closes an open branch")
    expect((await focused()) === "tr1-music", "and focus stays on it")
    await key("n")
    expect((await focused()) === "tr1-notes", "typing goes to the node whose name it begins")
    expect((await text("tr1-selected")) === "music", "without choosing it")
    await key("Home")
    expect((await focused()) === "tr1-docs", "Home goes to the first node")
    await key("ArrowLeft")
    expect((await text("tr1-expanded")) === "work", "ArrowLeft closes it")
    expect(!(await present("tr1-letter")), "and what it holds is gone from the page")
    await snapshot("a tree with its first branch closed")
    await press("tr1-docs-mark")
    expect((await text("tr1-expanded")) === "work,docs", "a press on the mark opens a branch")
    expect((await text("tr1-selected")) === "music", "and chooses nothing")
    expect((await attribute("tr1-work", "aria-expanded")) === "true", "what was open inside is")
    // Pressed all the same: the runner would wait for a node that says it is disabled.
    await id("tr1-old").click({ force: true })
    await settled(page)
    expect((await text("tr1-selected")) === "music", "a press on a disabled node does nothing")
    await press("tr1-letter")
    expect((await text("tr1-selected")) === "letter", "a press on a node chooses it")
    expect((await focused()) === "tr1-letter", "and gives it focus")
    expect((await attribute("tr1-letter", "tabindex")) === "0", "where Tab stops")
    await snapshot("a tree after a node was pressed")

    // A colour picker: an area, a hue and an alpha, and what a form reads.
    await id("pk1").evaluate((element) => element.scrollIntoView({ block: "center" }))
    expect((await attribute("pk1", "role")) === "group", "a colour picker is a group")
    expect((await text("pk1-text")) === "#ff0000ff", "its text says the colour in its format")
    expect((await sent()) === "#ff0000ff", "which is what a form reads")
    expect((await attribute("pk1-area-thumb", "role")) === "slider", "its area's thumb a slider")
    expect(
      (await attribute("pk1-area-thumb", "aria-roledescription")) === "curseur 2D",
      "of a kind called in the page's words"
    )
    expect(
      (await attribute("pk1-area-thumb", "aria-valuetext")) === "Saturation 100%, Brightness 100%",
      "which says both of what it moves"
    )
    expect((await attribute("pk1-hue-thumb", "aria-valuemax")) === "360", "the hue in degrees")
    await snapshot("a colour picker at rest")
    // Each point is a whole pixel: an engine that lays a box out on part of one takes a
    // pointer at part of one down or up as it likes, and a colour a step away would be chosen.
    const area = (await id("pk1-area").boundingBox())!
    await page.mouse.move(Math.round(area.x + 50), Math.round(area.y + 25))
    await page.mouse.down()
    await settled(page)
    expect((await text("pk1-output")) === "#bf8f8fff", "a press in the area sets the colour there")
    expect((await attribute("pk1-area", "data-dragging")) === "", "and holds its thumb")
    await page.mouse.move(Math.round(area.x + 150), Math.round(area.y + 50), { steps: 4 })
    await settled(page)
    expect((await text("pk1-output")) === "#802020ff", "a drag follows the pointer")
    expect((await text("pk1-committed")) === "", "and nothing is committed while it is held")
    await page.mouse.up()
    await settled(page)
    expect((await text("pk1-committed")) === "#802020ff", "letting go commits the colour")
    expect((await attribute("pk1", "data-dragging")) === null, "and the picker lets go")
    expect((await focused()) === "pk1-area-thumb", "focus is on the thumb that was moved")
    await key("ArrowRight")
    await key("ArrowUp")
    expect(
      (await attribute("pk1-area-thumb", "aria-valuetext")) === "Saturation 76%, Brightness 51%",
      "the arrows move the area's thumb a step each way"
    )
    expect((await text("pk1-committed")) === "#821f1fff", "and each is committed")
    await snapshot("a colour picker after its area was dragged")
    const hue = (await id("pk1-hue-track").boundingBox())!
    await page.mouse.click(hue.x + hue.width / 2, hue.y + hue.height / 2)
    await settled(page)
    expect((await attribute("pk1-hue-thumb", "aria-valuenow")) === "180", "a press on the hue")
    expect((await text("pk1-output")) === "#1f8282ff", "turns the colour")
    expect((await focused()) === "pk1-hue-thumb", "and gives its thumb focus")
    const alpha = (await id("pk1-alpha-track").boundingBox())!
    const grip = (await id("pk1-alpha-thumb").boundingBox())!
    await page.mouse.move(Math.round(grip.x + grip.width / 2), Math.round(grip.y + grip.height / 2))
    await page.mouse.down()
    await page.mouse.move(
      Math.round(alpha.x + alpha.width / 2),
      Math.round(grip.y + grip.height / 2),
      { steps: 4 }
    )
    await page.mouse.up()
    await settled(page)
    expect((await attribute("pk1-alpha-thumb", "aria-valuenow")) === "50", "its thumb dragged")
    expect((await text("pk1-committed")) === "#1f828280", "the alpha is in the colour")
    await key("ArrowLeft")
    expect((await attribute("pk1-alpha-thumb", "aria-valuenow")) === "49", "and keys move it")
    await snapshot("a colour picker after its sliders were moved")
    await id("pk1-hex").fill("")
    await page.keyboard.type("336699")
    await settled(page)
    expect((await text("pk1-output")) === "#336699ff", "a hex typed is the colour")
    expect((await text("pk1-committed")) === "#1f82827d", "and is not committed while typed")
    // Enter in a form's one text input submits the form, as the browser does: Tab leaves it.
    await key("Tab")
    expect((await text("pk1-committed")) === "#336699ff", "leaving the input commits it")
    expect((await id("pk1-hex").inputValue()) === "#336699ff", "the input says it as written")
    await press("pk1-blue")
    expect((await text("pk1-committed")) === "#0000ffff", "a preset pressed is the colour")
    expect((await attribute("pk1-blue", "aria-pressed")) === "true", "and says so")
    expect((await attribute("pk1-green", "aria-pressed")) === "false", "the other does not")
    await snapshot("a colour picker after a preset")
    await press("pk1-format")
    expect((await text("pk1-written")) === "rgb", "its trigger goes to the next format")
    expect((await text("pk1-format")) === "rgb", "which it says")
    expect((await text("pk1-text")) === "rgba(0, 0, 255, 1)", "and the colour is written in it")
    expect((await text("pk1-output")) === "rgba(0, 0, 255, 1)", "and told so")
    expect((await sent()) === "rgba(0, 0, 255, 1)", "and a form reads it so")
    await snapshot("a colour picker in another format")
    await press("pk1-reset")
    expect((await sent()) === "rgba(255, 0, 0, 1)", "a reset gives the colour it began with")
    expect((await id("pk1-hex").inputValue()) === "#ff0000ff", "and its input says it")
    await snapshot("a colour picker after its form was reset")

    // A tour: a step at a time, against an element of the page, the rest of it inert.
    await id("tu1-open").evaluate((element) => element.scrollIntoView({ block: "center" }))
    expect(!(await present("tu1-popup")), "a closed tour draws nothing")
    await press("tu1-open")
    expect((await text("tu1-output")) === "true", "it opens")
    expect((await attribute("tu1-popup", "role")) === "dialog", "its popup a dialog")
    const named = await id("tu1-popup").evaluate(
      (element) =>
        document.getElementById(element.getAttribute("aria-labelledby") ?? "")?.textContent
    )
    expect(named === "Files", "named by its step's title")
    expect((await text("tu1-count")) === "1 of 3", "the page says where it is")
    expect((await focused()) === "tu1-next", "focus goes to its button that goes on")
    expect((await attribute("tu1-previous", "aria-disabled")) === "true", "nothing is before")
    expect(
      await id("tu1-spotlight").evaluate((element) =>
        ["left", "top", "width", "height"].every((side) =>
          (element as HTMLElement).style.getPropertyValue(`--spotlight-${side}`).endsWith("px")
        )
      ),
      "the spotlight is told where its hole is"
    )
    expect(
      await page.evaluate(() =>
        [...document.querySelectorAll("main button")].every((each) =>
          each.closest("[inert], [aria-live]")
        )
      ),
      "and the page under it is inert, but for what speaks over it"
    )
    await snapshot("a tour at its first step")
    await key("ArrowRight")
    expect((await text("tu1-step")) === "1", "ArrowRight goes a step on")
    expect((await text("tu1-title")) === "Stars", "to the step about another section")
    expect((await text("tu1-count")) === "2 of 3", "and says so")
    expect((await focused()) === "tu1-next", "focus stays where it was")
    await snapshot("a tour at its second step")
    await press("tu1-previous")
    expect((await text("tu1-step")) === "0", "its button goes back a step")
    expect((await text("tu1-title")) === "Files", "to the first")
    await press("tu1-next")
    await press("tu1-next")
    expect((await text("tu1-step")) === "2", "and its other on")
    expect((await attribute("tu1-popup", "data-centered")) === "", "a step with no target")
    expect((await text("tu1-next")) === "Done", "the last")
    expect((await attribute("tu1-next", "data-last")) === "", "says it is")
    await snapshot("a tour at its last step")
    await key("Escape")
    expect((await text("tu1-output")) === "false", "Escape ends it")
    expect(!(await present("tu1-popup")), "and it is gone")
    expect((await focused()) === "tu1-open", "focus is back on what opened it")
    expect(
      (await id("tu1-open").evaluate((element) => element.closest("[inert]"))) === null,
      "and the page is not inert"
    )
    await snapshot("a tour closed")
  },
  async segmented({ page, snapshot, id, attribute, focused }) {
    const key = async (name: string) => {
      await page.keyboard.press(name)
      await settled(page)
    }
    const press = async (testid: string) => {
      await id(testid).click()
      await settled(page)
    }
    const text = async (testid: string) => (await id(testid).textContent())?.trim()
    const sent = () =>
      page.evaluate(() =>
        new FormData(document.querySelector('[data-testid="sg1-form"]') as HTMLFormElement)
          .getAll("view")
          .join()
      )
    // Where the indicator is drawn by its variables, against the item, as the browser lays both
    // out: the design reads the variables, and the two must lie one over the other.
    const covers = (mark: string, item: string) =>
      page.evaluate(
        ([one, other]) => {
          const a = document.querySelector(`[data-testid="${one}"]`)!.getBoundingClientRect()
          const b = document.querySelector(`[data-testid="${other}"]`)!.getBoundingClientRect()
          return [a.left - b.left, a.top - b.top, a.width - b.width, a.height - b.height].every(
            (each) => Math.abs(each) < 0.01
          )
        },
        [mark, item]
      )
    const boxed = (mark: string) =>
      id(mark).evaluate((element) =>
        (element as HTMLElement).style.getPropertyValue("--checked-item-width")
      )
    await id("sg1").evaluate((element) => element.scrollIntoView({ block: "center" }))

    // A segmented control: a radio group, one stop for Tab, a mark that lies behind the choice.
    expect((await attribute("sg1", "role")) === "radiogroup", "a segmented control is radios")
    expect((await attribute("sg1", "aria-orientation")) === "horizontal", "laid out across")
    expect((await attribute("sg1-list", "role")) === "radio", "each item a radio")
    expect((await attribute("sg1-list", "aria-checked")) === "true", "its default is chosen")
    expect((await attribute("sg1-list", "tabindex")) === "0", "and is where Tab stops")
    expect((await attribute("sg1-grid", "tabindex")) === "-1", "and no other item is")
    expect((await attribute("sg1-mark", "role")) === "presentation", "its indicator is not read")
    expect(
      (await attribute("sg1-mark", "data-activation-direction")) === "none",
      "and has not moved yet"
    )
    expect(await covers("sg1-mark", "sg1-list"), "the indicator lies behind the chosen item")
    expect((await sent()) === "list", "a form reads its value")
    expect(
      await page.evaluate(() =>
        [...document.querySelectorAll('[data-fixture="segmented"] input')].every(
          (each) => !(each as HTMLInputElement).required
        )
      ),
      "its hidden radios are never required"
    )
    await snapshot("at rest")

    await press("sg1-grid")
    expect((await text("sg1-output")) === "grid", "a press chooses, and its caller hears")
    expect((await attribute("sg1-grid", "aria-checked")) === "true", "the item says so")
    expect((await focused()) === "sg1-grid", "with focus on it")
    expect(
      (await attribute("sg1-mark", "data-activation-direction")) === "right",
      "the indicator says it moved right"
    )
    expect(
      await covers("sg1-mark", "sg1-grid"),
      "and lies behind the chosen item, made wider by its heavier text"
    )
    await snapshot("chosen by a press")
    await key("ArrowRight")
    expect((await focused()) === "sg1-table", "an arrow passes a disabled item")
    expect((await text("sg1-output")) === "table", "and chooses as it moves")
    await key("ArrowRight")
    expect((await focused()) === "sg1-list", "and goes round from the last to the first")
    await key("ArrowUp")
    expect((await focused()) === "sg1-table", "the arrows of the other axis move too")
    expect(await covers("sg1-mark", "sg1-table"), "the indicator follows the keys")
    // Pressed all the same: the runner would wait for an item that says it is disabled.
    await id("sg1-board").click({ force: true })
    await settled(page)
    expect((await text("sg1-output")) === "table", "a press on a disabled item chooses nothing")
    await snapshot("chosen by the keys")
    await press("sg1-reset")
    expect((await text("sg1-output")) === "list", "a reset goes back to the value it began with")
    expect((await sent()) === "list", "and the form reads it")
    expect(
      (await attribute("sg1-mark", "data-activation-direction")) === "left",
      "the indicator went back left"
    )
    expect(await covers("sg1-mark", "sg1-list"), "behind the item it began on")
    await snapshot("after the form is reset")

    // Down, held by its caller, not going round.
    expect((await attribute("sg2", "aria-orientation")) === "vertical", "laid out down")
    expect((await attribute("sg2-top", "data-orientation")) === "vertical", "every part says it")
    expect(await covers("sg2-mark", "sg2-top"), "the indicator lies behind the held item")
    await press("sg2-middle")
    expect((await text("sg2-output")) === "middle", "its caller holds what was chosen")
    expect((await attribute("sg2-middle", "aria-checked")) === "true", "and gives it back")
    expect(
      (await attribute("sg2-mark", "data-activation-direction")) === "down",
      "the indicator moved down"
    )
    expect(await covers("sg2-mark", "sg2-middle"), "behind the item chosen")
    await key("ArrowDown")
    expect((await focused()) === "sg2-bottom", "an arrow goes on")
    await key("ArrowDown")
    expect((await focused()) === "sg2-bottom", "and not round, when told not to")
    await key("ArrowLeft")
    expect((await focused()) === "sg2-middle", "the arrows across move it too")
    expect(
      (await attribute("sg2-mark", "data-activation-direction")) === "up",
      "the indicator moved up"
    )
    await press("sg2-set")
    expect(
      (await attribute("sg2-bottom", "aria-checked")) === "true",
      "a value its caller sets is shown"
    )
    expect(await covers("sg2-mark", "sg2-bottom"), "and the indicator follows it")
    expect(
      (await attribute("sg2-mark", "data-activation-direction")) === "down",
      "and says which way it moved, whoever moved it"
    )
    await snapshot("held by its caller")

    // In a field, needed, with nothing chosen.
    expect(
      (await attribute("sg3", "aria-labelledby")) === "sg3-field-label",
      "named by its field's label"
    )
    expect((await boxed("sg3-mark")) === "", "with nothing chosen its indicator has no box")
    expect(
      (await attribute("sg3-compact", "tabindex")) === "0" &&
        (await attribute("sg3-roomy", "tabindex")) === "0",
      "and every item takes Tab until one is reached"
    )
    await id("sg3-submit").click()
    await id("sg3-error").waitFor({ state: "attached", timeout: 3000 })
    await settled(page)
    expect((await attribute("sg3", "data-invalid")) === "", "needed and sent empty, it is invalid")
    expect(((await text("sg3-error")) ?? "") !== "", "and says so in the browser's words")
    expect((await focused()) === "sg3-compact", "focus goes to its first item")
    expect((await text("sg3-sent")) === "", "and nothing is sent")
    await snapshot("in a field, sent empty")
    await press("sg3-roomy")
    await id("sg3-error").waitFor({ state: "detached", timeout: 3000 })
    expect(
      (await attribute("sg3-mark", "data-activation-direction")) === "none",
      "from nothing chosen, the indicator does not slide in"
    )
    expect(await covers("sg3-mark", "sg3-roomy"), "it is drawn behind the first choice")
    await press("sg3-submit")
    expect((await text("sg3-sent")) === '{"density":"roomy"}', "and the form sends it")
    await snapshot("in a field, sent")

    // Disabled whole.
    expect((await attribute("sg4", "aria-disabled")) === "true", "a disabled control says so")
    expect((await attribute("sg4-light", "tabindex")) === "-1", "and takes no focus")
    await id("sg4-dark").click({ force: true })
    await settled(page)
    expect((await attribute("sg4-light", "aria-checked")) === "true", "and no press changes it")

    // Where the text runs right to left.
    await id("sg5-one").focus()
    await key("ArrowLeft")
    expect((await focused()) === "sg5-two", "the left arrow goes on to the next item")
    expect((await attribute("sg5-two", "aria-checked")) === "true", "and chooses it")
    expect(
      (await attribute("sg5-mark", "data-activation-direction")) === "left",
      "the indicator moved left on the screen"
    )
    expect(await covers("sg5-mark", "sg5-two"), "behind the item chosen")
    await snapshot("right to left")
  },
  async sorting({ page, snapshot, id, attribute, focused }) {
    const key = async (name: string) => {
      await page.keyboard.press(name)
      await settled(page)
    }
    const text = async (testid: string) => (await id(testid).textContent())?.trim()
    const offset = (testid: string) =>
      id(testid).evaluate((element: HTMLElement) =>
        ["x", "y"]
          .map((axis) => element.style.getPropertyValue(`--sortable-list-item-offset-${axis}`))
          .join(" ")
          .trim()
      )
    await id("so1").evaluate((element) => element.scrollIntoView({ block: "center" }))

    // A list whose whole items are dragged, and one dragged by its handles, side by side, right
    // to left, in its caller's words.
    expect((await attribute("so1", "role")) === "list", "a sortable list is a list")
    expect((await attribute("so1-apple", "role")) === "listitem", "of items")
    expect((await attribute("so1-apple", "tabindex")) === "0", "each a stop for Tab")
    expect((await attribute("so1-cherry", "tabindex")) === null, "but a disabled one")
    expect((await attribute("so1-cherry", "data-disabled")) === "", "which says so")
    expect((await attribute("so2-one", "tabindex")) === null, "an item its handle drags is none")
    expect((await attribute("so2-one-handle", "type")) === "button", "its handle is a button")
    expect((await attribute("so2-one-handle", "aria-label")) === "Déplacer one", "named after it")
    expect(
      (await attribute("so1-apple", "aria-description"))?.startsWith("Press Space or Enter") ===
        true,
      "an item says how it is picked up"
    )
    expect((await attribute("so1-cherry", "aria-description")) === null, "where it can be")
    expect(
      (await attribute("so2-one-handle", "aria-description")) === "Space moves it",
      "a handle in its place, in its caller's words"
    )
    expect((await attribute("so2-one", "aria-description")) === null, "and its item then not")
    expect((await attribute("so1-status", "role")) === "status", "each step is said")
    expect((await attribute("so1-status", "aria-live")) === "polite", "politely")
    await snapshot("sortable lists at rest")

    // The keys pick an item up, move it and drop it; nothing in the page moves meanwhile.
    await id("so1-apple").focus()
    await key(" ")
    expect((await attribute("so1-apple", "data-dragging")) === "", "Space picks it up")
    expect((await attribute("so1", "data-dragging")) === "", "and the list says so")
    expect(
      (await text("so1-status"))?.startsWith("Picked up Apple, position 1 of 4.") === true,
      `which is said (${await text("so1-status")})`
    )
    await key("ArrowDown")
    await key("ArrowDown")
    expect(
      (await attribute("so1-cherry", "data-drop-target")) === "",
      "two places on, past a disabled item, it would take the third's"
    )
    expect((await offset("so1-apple")) === "0px 64px", "drawn there")
    expect((await offset("so1-banana")) === "0px -32px", "the items it passed making room")
    expect((await offset("so1-damson")) === "", "and the rest where they lie")
    expect((await text("so1-status")) === "Apple, position 3 of 4.", "each move is said")
    expect((await text("so1-order")) === "apple,banana,cherry,damson", "the order is untouched")
    await snapshot("an item moved two places by the keys")
    await keepsItself(id("so1-apple"), () => key(" "))
    expect((await text("so1-order")) === "banana,cherry,apple,damson", "dropped, it is moved")
    expect((await text("so1-moved")) === "apple:0>2:keyboard", "by its caller, told the move")
    expect((await text("so1-status")) === "Dropped Apple at position 3 of 4.", "which is said")
    expect((await attribute("so1-apple", "data-dragging")) === null, "and it is let go")
    expect((await offset("so1-apple")) === "", "drawn where it lies")
    expect((await offset("so1-banana")) === "", "as is every other")
    await snapshot("an item dropped by the keys")
    await key(" ")
    await key("ArrowUp")
    await key("Escape")
    expect((await text("so1-order")) === "banana,cherry,apple,damson", "Escape puts it back")
    expect((await text("so1-status")) === "Apple put back at position 3 of 4.", "which is said")
    expect((await offset("so1-cherry")) === "", "and nothing is drawn moved")

    // By a handle, side by side, right to left: the next place is to the left.
    await id("so2-one-handle").focus()
    await key("Enter")
    await key("ArrowLeft")
    expect((await attribute("so2-one-handle", "data-dragging")) === "", "its handle picks it up")
    expect((await attribute("so2-two", "data-drop-target")) === "", "ArrowLeft goes on")
    expect((await offset("so2-one")) === "-84px 0px", "leftwards")
    await snapshot("an item moved by its handle's keys, right to left")
    await keepsItself(id("so2-one-handle"), () => key("Enter"))
    expect((await text("so2-order")) === "two,one,three", "Enter drops it")
    expect((await text("so2-status")) === "one: 2 / 3", "said in its caller's words")

    // A mouse drags an item from anywhere on it, past the items it goes by.
    const box = (await id("so1-banana").boundingBox())!
    const x = box.x + 40
    const y = box.y + box.height / 2
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x, y + 2)
    expect((await attribute("so1-banana", "data-dragging")) === null, "a press is not a drag")
    for (const by of [10, 30, 50, 70]) await page.mouse.move(x, y + by)
    expect((await attribute("so1-banana", "data-dragging")) === "", "past a few pixels it is")
    expect((await offset("so1-banana")) === "0px 70px", "under the pointer")
    expect((await attribute("so1-apple", "data-drop-target")) === "", "past two items' middles")
    await snapshot("an item dragged by a mouse")
    await page.mouse.up()
    await settled(page)
    expect((await text("so1-order")) === "cherry,apple,banana,damson", "let go, it is moved")
    expect((await text("so1-moved")) === "banana:0>2:mouse", "and its caller told the mouse")
    expect((await focused()) === "so1-banana", "the item pressed keeps focus")
    expect((await offset("so1-banana")) === "", "drawn where it lies")
    const selected = await page.evaluate(() => getSelection()?.toString() ?? "")
    expect(selected === "", `a drag selects no text ("${selected}")`)
    await snapshot("an item let go by a mouse")
  },
  async grid({ page, snapshot, id, attribute, focused }) {
    const key = async (name: string) => {
      await page.keyboard.press(name)
      await settled(page)
    }
    const press = async (testid: string, modifiers?: "ControlOrMeta"[]) => {
      await id(testid).click(modifiers ? { modifiers } : {})
      await settled(page)
    }
    const text = async (testid: string) => (await id(testid).textContent())?.trim()
    // The rows in the order the page draws them.
    const order = () =>
      page.evaluate(() =>
        [...document.querySelectorAll('[data-testid="dg1-body"] > [role="row"]')]
          .map((each) => each.getAttribute("data-testid")!.slice(4))
          .join(",")
      )
    await id("dg1").evaluate((element) => element.scrollIntoView({ block: "center" }))

    // A data grid: the stop for Tab until a cell has been, its rows chosen, its sort said.
    expect((await attribute("dg1", "role")) === "grid", "a data grid is a grid")
    expect((await attribute("dg1", "tabindex")) === "0", "the stop for Tab until a cell has been")
    expect(
      (await attribute("dg1", "aria-multiselectable")) === "true",
      "rows chosen several at a time"
    )
    expect((await attribute("dg1-h-name", "role")) === "columnheader", "a header a column header")
    expect((await attribute("dg1-notes-name", "role")) === "gridcell", "a cell a grid cell")
    expect((await attribute("dg1-notes-name", "tabindex")) === "-1", "no cell is a stop yet")
    expect((await attribute("dg1-notes", "aria-selected")) === "true", "a chosen row says so")
    expect((await attribute("dg1-budget", "aria-selected")) === "false", "and one that is not")
    expect((await attribute("dg1-head-row", "aria-selected")) === null, "a header's row neither")
    expect((await attribute("dg1-archive", "aria-disabled")) === "true", "a disabled row says it")
    expect((await attribute("dg1-h-name", "aria-sort")) === "ascending", "the sort is said")
    expect((await attribute("dg1-h-size", "aria-sort")) === null, "by one header")
    expect((await attribute("dg1-all", "aria-checked")) === "mixed", "select-all says some are")
    expect((await attribute("dg1-all", "aria-label")) === "Tout choisir", "in the page's words")
    expect(
      (await attribute("dg1-notes-box", "aria-label")) === "Choisir notes",
      "and a row's box is named after its row"
    )
    expect((await order()) === "archive,budget,notes,photo", "the page draws its rows sorted")
    await snapshot("a data grid at rest")

    // The keys move one cell at a time; Enter sorts by a header, or reaches a cell's control.
    await id("dg1").focus()
    expect((await focused()) === "dg1-h-pick", "focus on the grid goes on to its first cell")
    expect((await attribute("dg1", "tabindex")) === "-1", "which is the stop from then on")
    await key("ArrowRight")
    expect((await focused()) === "dg1-h-name", "ArrowRight goes a cell along")
    expect((await attribute("dg1-h-name", "data-highlighted")) === "", "which says it has focus")
    await key("Enter")
    expect((await text("dg1-sort")) === "name descending", "Enter on a header sorts the other way")
    expect((await order()) === "photo,notes,budget,archive", "and the page draws it")
    expect((await attribute("dg1-h-name", "aria-sort")) === "descending", "the header says it")
    expect((await focused()) === "dg1-h-name", "and keeps focus")
    await snapshot("a data grid sorted by the keys")
    await key("ArrowDown")
    expect((await focused()) === "dg1-photo-name", "ArrowDown goes a row down")
    await key("ArrowDown")
    expect((await focused()) === "dg1-notes-name", "in the same column")
    await key(" ")
    expect((await text("dg1-selected")) === "", "Space takes a chosen row away")
    await key(" ")
    expect((await text("dg1-selected")) === "notes", "and chooses it again")
    await key("Shift+ArrowDown")
    expect((await focused()) === "dg1-budget-name", "Shift+ArrowDown moves")
    expect((await text("dg1-selected")) === "notes,budget", "and chooses the rows it crosses")
    await key("ArrowDown")
    expect((await focused()) === "dg1-archive-name", "a disabled row's cells are reached")
    await key(" ")
    expect((await text("dg1-selected")) === "notes,budget", "but it is not chosen")
    expect((await attribute("dg1-all", "aria-checked")) === "mixed", "some rows are chosen")
    await snapshot("a data grid's rows chosen by the keys")
    await key("ArrowUp")
    await key("End")
    expect((await focused()) === "dg1-budget-open", "End goes to the row's last cell")
    await key("Enter")
    expect((await focused()) === "dg1-budget-button", "Enter gives the control it holds focus")
    await key("Enter")
    expect((await text("dg1-opened")) === "budget", "which hears its own keys")
    await key("Escape")
    expect((await focused()) === "dg1-budget-open", "Escape gives the cell its focus back")
    await key("Control+Home")
    expect((await focused()) === "dg1-h-pick", "Ctrl+Home goes to the first cell")
    await key("Control+End")
    expect((await focused()) === "dg1-archive-open", "Ctrl+End to the last")
    await key("Tab")
    expect((await focused()) === "dg1-after", "Tab leaves the grid, past its cells' controls")
    await key("Shift+Tab")
    expect((await focused()) === "dg1-archive-open", "and Shift+Tab comes back to its stop")
    await snapshot("a data grid after its keys")

    // The pointer chooses rows, by a press, its box and select-all, and sorts by a header.
    await press("dg1-photo-size")
    expect((await text("dg1-selected")) === "photo", "a press chooses a row alone")
    expect((await focused()) === "dg1-photo-size", "and gives its cell focus")
    await press("dg1-budget-name", ["ControlOrMeta"])
    expect((await text("dg1-selected")) === "photo,budget", "with Ctrl or ⌘ one is added")
    await press("dg1-notes-button")
    expect((await text("dg1-opened")) === "notes", "a press on a cell's control is the control's")
    expect((await text("dg1-selected")) === "photo,budget", "and chooses no row")
    await press("dg1-all")
    expect((await text("dg1-selected")) === "photo,budget,notes", "select-all chooses every row")
    expect((await attribute("dg1-all", "aria-checked")) === "true", "and says so")
    await snapshot("a data grid with every row chosen")
    await press("dg1-all")
    expect((await text("dg1-selected")) === "", "pressed again, it takes them away")
    await press("dg1-notes-box")
    expect((await text("dg1-selected")) === "notes", "a row's own box chooses it")
    expect((await attribute("dg1-notes-box", "aria-checked")) === "true", "and says so")
    await press("dg1-h-size")
    expect((await text("dg1-sort")) === "size ascending", "a press on a header sorts by it")
    expect((await order()) === "notes,photo,budget,archive", "and the page draws it")
    expect((await attribute("dg1-h-name", "aria-sort")) === null, "the other says nothing now")
    await snapshot("a data grid sorted by the pointer")
  },
  async mentions({ page, snapshot, id, present, attribute, focused }) {
    const key = async (name: string) => {
      await page.keyboard.press(name)
      await settled(page)
    }
    const type = async (text: string) => {
      await page.keyboard.type(text)
      await settled(page)
    }
    const text = async (testid: string) => (await id(testid).textContent())?.trim()
    const value = (testid: string) => id(testid).inputValue()
    const hidden = async (testid: string) => (await attribute(testid, "hidden")) !== null
    const scrolled = () => page.evaluate(() => window.scrollY)
    await id("mt1").evaluate((element) => element.scrollIntoView({ block: "center" }))

    // At rest: a text area stays a text box, an input is a combobox; both say what opens them.
    expect((await attribute("mt1", "role")) === null, "a text area keeps its own role")
    expect((await attribute("mt1", "aria-expanded")) === null, "and says nothing of expanding")
    expect((await attribute("mt1", "aria-haspopup")) === "listbox", "it says it has a list")
    expect((await attribute("mt1", "data-triggers")) === "@ /", "and what opens it")
    expect((await attribute("mt2", "role")) === "combobox", "an input is a combobox")
    expect((await attribute("mt2", "aria-expanded")) === "false", "which says it is closed")
    expect(!(await present("mt1-popup")), "and no list is in the page")

    // A trigger typed opens its list at the trigger, focus staying in the field.
    await id("mt1").click()
    await settled(page)
    const before = await scrolled()
    await type("Hi @")
    expect(await present("mt1-popup"), "a trigger typed opens the list")
    expect((await focused()) === "mt1", "focus stays in the field")
    expect((await attribute("mt1", "data-popup-open")) === "", "which says it is open")
    expect((await attribute("mt1", "data-trigger")) === "@", "and by which trigger")
    expect((await attribute("mt1", "aria-controls")) === "mt1-popup", "and names the list")
    expect((await attribute("mt1-popup", "role")) === "listbox", "a listbox")
    expect(!(await hidden("mt1-people")), "with the trigger's own items")
    expect(await hidden("mt1-commands"), "and not another trigger's")
    expect((await attribute("mt1-hollis", "data-highlighted")) === "", "the first is highlighted")
    expect(
      (await attribute("mt1", "aria-activedescendant")) === null,
      "but not named while letters are typed"
    )
    expect((await text("mt1-open")) === "open input-change", "the caller hears it open")
    // Placed under the trigger: its left edge where the caret stood before "@".
    const [left, top, trigger, line] = await page.evaluate(() => {
      const field = document.querySelector<HTMLTextAreaElement>('[data-testid="mt1"]')!
      const probe = document.createElement("span")
      probe.style.cssText = "font: 14px/20px monospace; white-space: pre; position: absolute"
      probe.textContent = "Hi "
      document.body.append(probe)
      const width = probe.getBoundingClientRect().width
      probe.remove()
      const box = field.getBoundingClientRect()
      const placed = document
        .querySelector('[data-testid="mt1-positioner"]')!
        .getBoundingClientRect()
      // Inside the field's border and padding, of one pixel and four.
      return [placed.left, placed.top, box.left + 5 + width, box.top + 5 + 20]
    })
    expect(Math.abs(left - trigger) < 1.5, `placed at the trigger: ${left} against ${trigger}`)
    expect(top >= line - 1, `under its line: ${top} against ${line}`)
    expect((await scrolled()) === before, "and the page did not move")
    await snapshot("a trigger typed")

    await type("ine")
    expect(!(await hidden("mt1-ines")), "what is typed after it filters the list")
    expect(await hidden("mt1-hollis"), "without regard to accents")
    await snapshot("its list filtered")
    await key("Backspace")
    await key("Backspace")
    await key("Backspace")
    await key("ArrowDown")
    expect(
      (await attribute("mt1", "aria-activedescendant")) === "mt1-ines",
      "an arrow moves the highlight, and the field names it"
    )
    await key("ArrowDown")
    await key("ArrowDown")
    expect(
      (await attribute("mt1", "aria-activedescendant")) === "mt1-hollis",
      "past a disabled item, and round from the last to the first"
    )
    await key("ArrowUp")
    expect((await attribute("mt1-kofi", "data-highlighted")) === "", "and back")
    expect((await scrolled()) === before, "the page still did not move")
    await snapshot("its highlight moved")
    await key("Enter")
    expect((await value("mt1")) === "Hi @Kofi Mensah ", "Enter writes the item for what was typed")
    expect(
      (await text("mt1-text")) === "Hi @Kofi Mensah",
      "and the caller who holds the text hears it"
    )
    expect((await text("mt1-output")) === "@kofi", "the caller hears what was chosen")
    expect(!(await present("mt1-popup")), "the list closes")
    expect((await focused()) === "mt1", "focus stays in the field")
    expect((await text("mt1-open")) === "closed item-press", "and the caller hears why")
    await snapshot("an item chosen")

    // Another trigger, its own items; Escape leaves the text, and typing on does not reopen.
    await type("/")
    expect(!(await hidden("mt1-status")), "another trigger lists its own items")
    expect(await hidden("mt1-people"), "and not the first's")
    await key("Escape")
    expect(!(await present("mt1-popup")), "Escape closes it")
    expect((await value("mt1")) === "Hi @Kofi Mensah /", "and leaves what was typed")
    expect((await text("mt1-open")) === "closed escape-key", "the caller hears why")
    await type("st")
    expect(!(await present("mt1-popup")), "typing on does not open it again")

    // Nothing found stays open until a space; the caret leaving closes it.
    await type(" @zz")
    expect(await present("mt1-empty"), "nothing found is said")
    expect((await attribute("mt1-popup", "data-empty")) === "", "and the list says it is empty")
    await snapshot("nothing found")
    await type(" ")
    expect(!(await present("mt1-popup")), "a space that no item answers closes it")
    expect((await text("mt1-open")) === "closed input-change", "the caller hears why")
    await type("@ho")
    await key("ArrowLeft")
    await key("ArrowLeft")
    await key("ArrowLeft")
    expect(!(await present("mt1-popup")), "the caret leaving what was typed closes it")
    expect((await text("mt1-open")) === "closed caret-move", "the caller hears why")
    await key("End")
    await type(" @")
    await id("mt1-ines").click()
    await settled(page)
    expect((await value("mt1")).endsWith(" @Inès Moreau "), "a press chooses an item")
    expect((await focused()) === "mt1", "and focus stays in the field")
    await snapshot("an item pressed")

    // An input, which a framework does not hold here.
    await id("mt2").click()
    await type("to @k")
    expect((await attribute("mt2", "aria-expanded")) === "true", "an input says it is open")
    expect(
      (await attribute("mt2-kofi", "data-highlighted")) === "",
      "with the first match highlighted"
    )
    await snapshot("an input's list open")
    await key("Enter")
    expect((await value("mt2")) === "to @Kofi Mensah ", "and Enter writes it there too")
    expect((await text("mt2-output")) === "kofi", "told to its caller")
    expect((await attribute("mt2", "aria-expanded")) === "false", "and it says it is closed")
    await snapshot("an input's item chosen")
  },
  async months({ page, snapshot, id, attribute, focused }) {
    const key = async (name: string) => {
      await page.keyboard.press(name)
      await settled(page)
    }
    const press = async (testid: string) => {
      await id(testid).click()
      await settled(page)
    }
    const text = async (testid: string) => (await id(testid).textContent())?.trim()
    const stops = (testid: string) =>
      page.locator(`[data-testid="${testid}"] td button[tabindex="0"]`).count()
    await id("mp1").evaluate((element) => element.scrollIntoView({ block: "center" }))
    expect(
      (await text("mp1-heading")) === "2026",
      `it names the year shown (${await text("mp1-heading")})`
    )
    expect((await attribute("mp1-grid", "role")) === "grid", "its months are a grid")
    expect((await attribute("mp1-grid", "aria-labelledby")) === "mp1-heading", "named by the year")
    expect((await attribute("mp1", "role")) === "group", "a group around its parts")
    expect(
      (await attribute("mp1", "aria-labelledby")) === (await attribute("mp1-label", "id")),
      "named by its field's label"
    )
    expect(
      (await attribute("mp1-label", "for")) === (await attribute("mp1", "id")),
      "which is for it"
    )
    expect((await id("mp1-grid").locator("tbody tr").count()) === 4, "four rows of three")
    expect((await stops("mp1")) === 1, "one month is the stop for Tab")
    expect((await attribute("mp1-2026-03-01", "tabindex")) === "0", "the chosen one")
    expect((await attribute("mp1-2026-03-01", "aria-label")) === "March 2026", "it says its year")
    expect((await attribute("mp1-2026-03-01", "data-selected")) === "", "and that it is chosen")
    expect(
      (await attribute("mp1-2026-08-01", "data-unavailable")) === "",
      "a month that cannot be chosen says so"
    )
    expect(
      (await attribute("mp1-input", "value")) === "2026-03-01" &&
        (await attribute("mp1-input", "name")) === "start",
      "its hidden input submits the month under the field's name"
    )
    await snapshot("two month pickers at rest")

    await press("mp1-label")
    expect((await focused()) === "mp1-2026-03-01", "a press on the label goes to the chosen month")
    await key("ArrowRight")
    expect((await focused()) === "mp1-2026-04-01", "the arrows go by a month")
    await key("ArrowDown")
    expect((await focused()) === "mp1-2026-07-01", "and by a row")
    await key("End")
    expect((await focused()) === "mp1-2026-09-01", "End goes to the row's last month")
    await key("Home")
    expect((await focused()) === "mp1-2026-07-01", "Home to its first")
    await key("ArrowRight")
    expect((await focused()) === "mp1-2026-08-01", "a month that cannot be chosen is reached")
    await key("Enter")
    expect((await text("mp1-output")) === "2026-03-01", "and is not chosen")
    await key("ArrowRight")
    await key("Enter")
    expect((await text("mp1-output")) === "2026-09-01", "Enter chooses the month focus is on")
    expect((await attribute("mp1-input", "value")) === "2026-09-01", "which the form gets")
    await snapshot("a month chosen by the keys")
    await key("PageDown")
    expect((await text("mp1-heading")) === "2027", "Page Down turns the year")
    expect(
      (await focused()) === "mp1-2027-05-01",
      "and goes no further than the last month that can be chosen"
    )
    expect((await attribute("mp1-next", "disabled")) === "", "with no year after it to show")
    expect(
      (await attribute("mp1-2027-06-01", "data-disabled")) === "",
      "the months after the last are out of reach"
    )
    await press("mp1-previous")
    await press("mp1-previous")
    expect((await text("mp1-heading")) === "2025", "its buttons turn the year")
    expect((await attribute("mp1-previous", "disabled")) === "", "and stop at the first")
    expect(
      (await attribute("mp1-2025-05-01", "data-disabled")) === "",
      "the months before the first are out of reach"
    )
    await press("mp1-next")
    await press("mp1-reset")
    expect((await text("mp1-output")) === "2026-03-01", "a form's reset puts its month back")
    expect((await attribute("mp1-2026-03-01", "data-selected")) === "", "which says so")
    await snapshot("a month picker its form reset")

    // A range of months, held by its caller: the months are kept, and focus with them.
    await id("mp2").evaluate((element) => element.scrollIntoView({ block: "center" }))
    expect((await id("mp2-grid").locator("tbody tr").count()) === 3, "three rows of four")
    expect(
      (await attribute("mp2-grid", "aria-multiselectable")) === "true",
      "a range is several months"
    )
    await press("mp2-2026-02-01")
    await id("mp2-2026-05-01").hover()
    await settled(page)
    expect(
      (await attribute("mp2-2026-04-01", "data-selected")) === "",
      "a range being chosen is drawn as far as the pointer"
    )
    await keepsItself(id("mp2-2026-05-01"), () => id("mp2-2026-05-01").click())
    await settled(page)
    expect(
      (await text("mp2-output")) === '{"start":"2026-02-01","end":"2026-05-01"}',
      `two presses choose a range (${await text("mp2-output")})`
    )
    expect(
      (await attribute("mp2-2026-02-01", "data-range-start")) === "" &&
        (await attribute("mp2-2026-05-01", "data-range-end")) === "" &&
        (await attribute("mp2-2026-03-01", "data-selected")) === "",
      "its ends and the months between say so"
    )
    await snapshot("a range of months chosen")
    await key("ArrowUp")
    expect((await focused()) === "mp2-2026-01-01", "the arrows go up a row of four")
    await key("ArrowUp")
    expect((await text("mp2-heading")) === "2025", "and into the year before")
    expect((await focused()) === "mp2-2025-09-01", "focus going with them")
    await snapshot("the year before, by the keys")
  },
  async years({ page, snapshot, id, attribute, focused }) {
    const key = async (name: string) => {
      await page.keyboard.press(name)
      await settled(page)
    }
    const press = async (testid: string) => {
      await id(testid).click()
      await settled(page)
    }
    const text = async (testid: string) => (await id(testid).textContent())?.trim()
    const stops = (testid: string) =>
      page.locator(`[data-testid="${testid}"] td button[tabindex="0"]`).count()
    await id("yp1").evaluate((element) => element.scrollIntoView({ block: "center" }))
    expect(
      (await text("yp1-heading")) === "2020 – 2031",
      `it names the page's years (${await text("yp1-heading")})`
    )
    expect((await attribute("yp1-grid", "role")) === "grid", "its years are a grid")
    expect(
      (await attribute("yp1-grid", "aria-labelledby")) === "yp1-heading",
      "named by the page's years"
    )
    expect((await attribute("yp1", "role")) === "group", "a group around its parts")
    expect(
      (await attribute("yp1", "aria-labelledby")) === (await attribute("yp1-label", "id")),
      "named by its field's label"
    )
    expect(
      (await attribute("yp1-label", "for")) === (await attribute("yp1", "id")),
      "which is for it"
    )
    expect((await id("yp1-grid").locator("tbody tr").count()) === 4, "four rows of three")
    expect((await stops("yp1")) === 1, "one year is the stop for Tab")
    expect((await attribute("yp1-2026-01-01", "tabindex")) === "0", "the chosen one")
    expect((await attribute("yp1-2026-01-01", "data-selected")) === "", "which says it is chosen")
    expect(
      (await attribute("yp1-2023-01-01", "data-unavailable")) === "",
      "a year that cannot be chosen says so"
    )
    expect(
      (await attribute("yp1-input", "value")) === "2026-01-01" &&
        (await attribute("yp1-input", "name")) === "born",
      "its hidden input submits the year under the field's name"
    )
    await snapshot("two year pickers at rest")

    await press("yp1-label")
    expect((await focused()) === "yp1-2026-01-01", "a press on the label goes to the chosen year")
    await key("ArrowRight")
    expect((await focused()) === "yp1-2027-01-01", "the arrows go by a year")
    await key("ArrowDown")
    expect((await focused()) === "yp1-2030-01-01", "and by a row")
    await key("End")
    expect((await focused()) === "yp1-2031-01-01", "End goes to the row's last year")
    await key("Home")
    expect((await focused()) === "yp1-2029-01-01", "Home to its first")
    await key("ArrowUp")
    await key("ArrowUp")
    expect((await focused()) === "yp1-2023-01-01", "a year that cannot be chosen is reached")
    await key("Enter")
    expect((await text("yp1-output")) === "2026-01-01", "and is not chosen")
    await key("ArrowRight")
    await key("Enter")
    expect((await text("yp1-output")) === "2024-01-01", "Enter chooses the year focus is on")
    expect((await attribute("yp1-input", "value")) === "2024-01-01", "which the form gets")
    await snapshot("a year chosen by the keys")
    await key("PageDown")
    expect((await text("yp1-heading")) === "2032 – 2043", "Page Down turns the page")
    expect((await focused()) === "yp1-2036-01-01", "and focus goes with it")
    expect((await attribute("yp1-next", "disabled")) === "", "with no page after it to show")
    expect(
      (await attribute("yp1-2041-01-01", "data-disabled")) === "",
      "the years after the last are out of reach"
    )
    await press("yp1-previous")
    await press("yp1-previous")
    expect((await text("yp1-heading")) === "2008 – 2019", "its buttons turn the page")
    expect((await attribute("yp1-previous", "disabled")) === "", "and stop at the first")
    expect(
      (await attribute("yp1-2017-01-01", "data-disabled")) === "",
      "the years before the first are out of reach"
    )
    await press("yp1-next")
    await press("yp1-reset")
    expect((await text("yp1-output")) === "2026-01-01", "a form's reset puts its year back")
    expect((await attribute("yp1-2026-01-01", "data-selected")) === "", "which says so")
    await snapshot("a year picker its form reset")

    // A range of years, held by its caller: the years are kept, and focus with them.
    await id("yp2").evaluate((element) => element.scrollIntoView({ block: "center" }))
    expect((await text("yp2-heading")) === "2020 – 2029", "a decade a page")
    expect((await id("yp2-grid").locator("tbody tr").count()) === 3, "in rows of four")
    expect(
      (await attribute("yp2-grid", "aria-multiselectable")) === "true",
      "a range is several years"
    )
    await press("yp2-2021-01-01")
    await id("yp2-2024-01-01").hover()
    await settled(page)
    expect(
      (await attribute("yp2-2023-01-01", "data-selected")) === "",
      "a range being chosen is drawn as far as the pointer"
    )
    await keepsItself(id("yp2-2024-01-01"), () => id("yp2-2024-01-01").click())
    await settled(page)
    expect(
      (await text("yp2-output")) === '{"start":"2021-01-01","end":"2024-01-01"}',
      `two presses choose a range (${await text("yp2-output")})`
    )
    expect(
      (await attribute("yp2-2021-01-01", "data-range-start")) === "" &&
        (await attribute("yp2-2024-01-01", "data-range-end")) === "" &&
        (await attribute("yp2-2022-01-01", "data-selected")) === "",
      "its ends and the years between say so"
    )
    await snapshot("a range of years chosen")
    await key("ArrowUp")
    expect((await focused()) === "yp2-2020-01-01", "the arrows go up a row of four")
    await key("ArrowUp")
    expect((await text("yp2-heading")) === "2010 – 2019", "and onto the page before")
    expect((await focused()) === "yp2-2016-01-01", "focus going with them")
    await snapshot("the page before, by the keys")
  },
}

/** The second page's scenarios: generated ids, and a popover open when the page is first drawn. */
const second: Record<string, (run: Run) => Promise<void>> = {
  async ids({ page, snapshot, id, present, attribute }) {
    await id("o-p-popup").waitFor()
    await snapshot("at rest")
    const named = (testid: string) => attribute(testid, "id")
    expect(await named("o-c-panel"), "an open panel has an id nobody gave it")
    expect(
      (await attribute("o-c-trigger", "aria-controls")) === (await named("o-c-panel")),
      "and its trigger names it"
    )
    expect(
      (await attribute("o-t-one", "aria-controls")) === (await named("o-t-panel-one")),
      "a tab names its panel"
    )
    expect(
      (await attribute("o-t-panel-one", "aria-labelledby")) === (await named("o-t-one")),
      "and the panel its tab"
    )
    expect(
      (await attribute("o-f-label", "for")) === (await named("o-f-control")),
      "a label names its control"
    )
    expect(
      (await attribute("o-f-control", "aria-describedby")) === (await named("o-f-description")),
      "and the control its description"
    )
    const ids = await page.evaluate(() =>
      [...document.querySelectorAll("[id]")].map((each) => each.id)
    )
    expect(new Set(ids).size === ids.length, `every id is its own: ${ids.join(" ")}`)
    await id("o-t-two").click()
    await snapshot("another tab")
    expect(
      (await attribute("o-t-two", "aria-controls")) === (await named("o-t-panel-two")),
      "a panel drawn later is named the same way"
    )

    // An accordion's items that were given no value: each has made its own.
    const first = await named("o-a-first-trigger")
    expect(
      first && first !== (await named("o-a-second-trigger")),
      "items with no value are told apart"
    )
    expect(!(await present("o-a-first-panel")), "and begin closed")
    await id("o-a-first-trigger").click()
    await snapshot("an item with a value of its own, open")
    expect(await present("o-a-first-panel"), "its trigger opens it")
    expect(!(await present("o-a-second-panel")), "and only it")
    expect(
      (await attribute("o-a-first-panel", "aria-labelledby")) === first,
      "its panel is named by its trigger"
    )
    await id("o-a-second-trigger").click()
    await snapshot("the other one open")
    expect(await present("o-a-second-panel"), "the other opens")
    expect(!(await present("o-a-first-panel")), "which closes the first: two values, not one")
  },

  async "open-popup"({ page, snapshot, id, present, attribute }) {
    await id("o-p-popup").waitFor()
    await snapshot("open when first drawn")
    expect((await attribute("o-p-trigger", "aria-expanded")) === "true", "the trigger says open")
    expect(
      (await attribute("o-p-trigger", "aria-controls")) === (await attribute("o-p-popup", "id")),
      "and names the popup"
    )
    expect((await attribute("o-p-popup", "data-side")) === "bottom", "it is placed")
    const gap = await page.evaluate(() => {
      const box = (testid: string) =>
        document.querySelector(`[data-testid="${testid}"]`)!.getBoundingClientRect()
      return Math.round(box("o-p-positioner").top - box("o-p-trigger").bottom)
    })
    expect(gap === 8, `below its trigger by its offset, got ${gap}`)
    await page.keyboard.press("Escape")
    await id("o-p-popup").waitFor({ state: "detached" })
    await snapshot("closed")
    expect((await attribute("o-p-trigger", "aria-expanded")) === "false", "Escape closes it")
    await id("o-p-trigger").click()
    await id("o-p-popup").waitFor()
    expect(await present("o-p-close"), "and a press opens it again")
  },

  // What only shows once the page is in a browser.
  async late({ page, snapshot, id, present, attribute }) {
    await id("o-p-popup").waitFor()
    // The popover that is open from the start lies over this section.
    await page.keyboard.press("Escape")
    await id("o-p-popup").waitFor({ state: "detached" })
    // A caller that opens the panel as the page mounts is heard, not dropped.
    await id("o-l-panel").waitFor({ timeout: 3000 })
    await snapshot("opened as the page mounted")
    expect((await attribute("o-l-trigger", "aria-expanded")) === "true", "the trigger says open")
    expect((await attribute("o-l-panel", "data-open")) === "", "and the panel")
    await id("o-l-trigger").click()
    await snapshot("closed by its trigger")
    expect(!(await present("o-l-panel")), "and a press closes it")

    // A `<fieldset disabled>` disables a box as it does a native control, and lets it go.
    expect((await attribute("o-s-box", "aria-disabled")) === "true", "disabled by its fieldset")
    expect((await attribute("o-s-box", "data-disabled")) === "", "and marked")
    expect((await attribute("o-s-box", "tabindex")) === "-1", "out of Tab's way")
    await id("o-s-box").click({ force: true })
    expect((await attribute("o-s-box", "aria-checked")) === "false", "a press does nothing")
    await id("o-s-unlock").click()
    await snapshot("fieldset enabled")
    expect((await attribute("o-s-box", "aria-disabled")) === null, "enabled with its fieldset")
    await id("o-s-box").click()
    await snapshot("box checked")
    expect((await attribute("o-s-box", "aria-checked")) === "true", "and a press checks it")
    await id("o-s-unlock").click()
    await snapshot("fieldset disabled again")
    expect((await attribute("o-s-box", "aria-disabled")) === "true", "and disabled again")
    expect((await attribute("o-s-box", "aria-checked")) === "true", "keeping its value")

    // A caller that holds an input's value and rewrites what is typed: every key lands, in
    // order, and the field follows the value.
    await id("o-h-control").click()
    await page.keyboard.type("kirana ui", { delay: 15 })
    await snapshot("typed into a held input")
    expect((await id("o-h-control").inputValue()) === "KIRANA UI", "the caller's value is shown")
    expect((await id("o-h-output").textContent()) === "KIRANA UI", "and the caller has it")
    expect((await attribute("o-h-control", "data-filled")) === "", "the field knows it is filled")
    expect((await attribute("o-h-control", "data-dirty")) === "", "and changed")
    for (let key = 0; key < 9; key++) await page.keyboard.press("Backspace")
    await snapshot("held input emptied")
    expect((await id("o-h-control").inputValue()) === "", "emptied key by key")
    expect((await attribute("o-h-control", "data-filled")) === null, "and no longer filled")
  },
}

const DECLARED = new Set<string>(["data-testid", "data-fixture", "data-kirana-portal"])
const VARIABLES = new Set<string>()
// States whose value is the caller's own: a row's place, the kind a toast was added as.
const FREE = ["data-index", "data-type", "data-trigger", "data-triggers"]
const VALUES: Record<string, string[]> = {}
for (const component of Object.values(vocabulary)) {
  for (const part of Object.values<PartDefinition>(component)) {
    for (const state of Object.values(part.states ?? {})) {
      DECLARED.add(state.attribute)
      // A state marked by being there is written empty; one with values takes only those.
      const allowed = (VALUES[state.attribute] ??= [])
      for (const each of state.values ?? [""]) if (!allowed.includes(each)) allowed.push(each)
    }
    for (const name of Object.keys(part.variables ?? {})) VARIABLES.add(name)
  }
}

/**
 * Elements whose part is known, each held to that part's own states. The page-wide check above
 * takes any state some part declares, so a part writing one its vocabulary gives only to
 * another (a Field's states, inside a Field) would pass it.
 */
const PARTS: Record<string, readonly [keyof typeof vocabulary, string]> = {
  "fc1-box": ["checkbox", "root"],
  "fc2-group": ["radioGroup", "root"],
  "fc3-slider": ["slider", "root"],
  "fc4-switch": ["switch", "root"],
  "fc5-trigger": ["select", "trigger"],
  "fc6-editable": ["editable", "root"],
  "fc7-time": ["timeField", "root"],
  "fc8-rating": ["rating", "root"],
  "fc8-1": ["rating", "item"],
  "fc8-2": ["rating", "item"],
  "fc9-tags": ["tagsInput", "root"],
  "fc9-list": ["tagsInput", "list"],
  "fc9-item": ["tagsInput", "item"],
  "fc9-text": ["tagsInput", "itemText"],
  "fc9-input": ["tagsInput", "input"],
  "fc10-upload": ["fileUpload", "root"],
  "fc10-trigger": ["fileUpload", "trigger"],
  "fc11-picker": ["colorPicker", "root"],
  "fc11-swatch": ["colorPicker", "swatch"],
  "fc11-text": ["colorPicker", "valueText"],
  "cg2-group": ["checkboxGroup", "root"],
  sg3: ["segmentedControl", "root"],
  "sg3-compact": ["segmentedControl", "item"],
  "sg3-mark": ["segmentedControl", "indicator"],
  sg1: ["segmentedControl", "root"],
  "sg1-board": ["segmentedControl", "item"],
  "sg2-mark": ["segmentedControl", "indicator"],
  mp1: ["monthPicker", "root"],
  "mp1-grid": ["monthPicker", "grid"],
  "mp1-2026-03-01": ["monthPicker", "month"],
  yp1: ["yearPicker", "root"],
  "yp1-grid": ["yearPicker", "grid"],
  "yp1-2026-01-01": ["yearPicker", "year"],
}
const PART_STATES = Object.fromEntries(
  Object.entries(PARTS).map(([testid, [component, part]]) => {
    const definition = (vocabulary[component] as Record<string, PartDefinition>)[part]
    if (!definition) throw new Error(`${testid}: ${component} has no part ${part}`)
    return [testid, Object.values(definition.states ?? {}).map((each) => each.attribute)]
  })
)

mkdirSync(OUT, { recursive: true })
let failed = 0

for (const engine of engines) {
  const browser = await ENGINES[engine].launch({
    // A page that draws no frames must behave the same: nothing here waits for one.
    args: engine === "chromium" ? ["--disable-gpu", "--disable-software-rasterizer"] : [],
  })
  const servers: Record<string, ReturnType<typeof serve>> = {}
  const snapshots: Record<string, Map<string, string>> = {}
  // What each server sent, before any script ran.
  const sent: Record<string, string> = {}
  console.log(`\n${engine}`)

  try {
    // One subject: an adapter's page, one way it is served. What it says is kept until its turn
    // to be printed, so the report reads in the same order however many are played at once.
    // An adapter that draws some of the page is given the rest of it as room: sections of the
    // heights the reference draws them at, so what is placed against the page (a popup under
    // its trigger) is placed where the reference places it.
    let heights: Promise<[string, number][]> | undefined
    const room = () =>
      (heights ??= (async () => {
        const reference = adapters[0]!
        const server = (servers[reference] ??= serve(reference))
        const context = await browser.newContext({ viewport: { width: 1000, height: 800 } })
        const page = await context.newPage()
        await page.goto(`http://localhost:${server.port}/`)
        await page.waitForSelector("main")
        const read = await page.evaluate(() =>
          [...document.querySelectorAll<HTMLElement>("main > section")].map(
            (each): [string, number] => [each.dataset.fixture!, each.offsetHeight]
          )
        )
        await context.close()
        return read
      })())
    const play = async (subject: (typeof subjects)[number], log: (line: string) => void) => {
      const { adapter, label, path } = subject
      const server = (servers[adapter] ??= serve(adapter))
      const recorded = new Map<string, string>()
      snapshots[label] = recorded
      if (subject.hydrated) {
        // With scripts off: the page as the server rendered it.
        const context = await browser.newContext({
          javaScriptEnabled: false,
          viewport: { width: 1000, height: 800 },
        })
        const page = await context.newPage()
        await page.goto(`http://localhost:${server.port}${path}`)
        sent[label] = withoutStyles(await page.evaluate(serialize))
        if (subject.second) {
          // An id the server wrote is the id the client makes: nothing is renamed by hydration.
          const ids = () =>
            [...document.querySelectorAll("main [data-testid]")].map(
              (each) => `${each.getAttribute("data-testid")}=${each.id}`
            )
          // But for what a caller draws only once the page has mounted.
          const late = (list: string[]) => list.filter((each) => !each.startsWith("o-l-panel="))
          const before = late(await page.evaluate(ids))
          const live = await browser.newContext({ viewport: { width: 1000, height: 800 } })
          const hydrated = await live.newPage()
          await hydrated.goto(`http://localhost:${server.port}${path}`)
          await hydrated.locator('[data-testid="o-p-popup"]').waitFor()
          const after = late(await hydrated.evaluate(ids))
          await live.close()
          if (before.join() !== after.join() || !before.some((each) => !each.endsWith("="))) {
            failed++
            log(`FAIL  ${label}  ids changed in hydration: ${before} -> ${after}`)
          }
        }
        // A length that is the value itself is in what the server sent, not measured later.
        const width = await page.evaluate(
          () => document.querySelector<HTMLElement>('[data-testid="pr1-fill"]')?.style.width
        )
        if (!subject.second && width !== "40%") {
          failed++
          log(`FAIL  ${label}  the server wrote the progress bar's width, got "${width}"`)
        }
        // So is the value's share, written on the root for every part to inherit.
        const shares = await page.evaluate(() =>
          ["pr1", "pr2", "m1"]
            .map((name) =>
              document
                .querySelector<HTMLElement>(`[data-testid="${name}"]`)
                ?.style.getPropertyValue(name === "m1" ? "--meter-value" : "--progress-value")
            )
            .join(" ")
        )
        if (!subject.second && shares !== "0.4  0.5") {
          failed++
          log(`FAIL  ${label}  the server wrote the bars' shares, got "${shares}"`)
        }
        const place = await page.evaluate(() =>
          document
            .querySelector<HTMLElement>('[data-testid="sl1-thumb"]')
            ?.style.getPropertyValue("inset-inline-start")
        )
        if (!subject.second && place !== "40%") {
          failed++
          log(`FAIL  ${label}  the server wrote the slider thumb's place, got "${place}"`)
        }
        // Thumbs that are given no index are placed by the order a server writes them in.
        const unnumbered = await page.evaluate(() =>
          ["low", "middle", "high"]
            .map((name) =>
              document
                .querySelector<HTMLElement>(`[data-testid="sl5-${name}"]`)
                ?.style.getPropertyValue("inset-inline-start")
            )
            .join(" ")
        )
        if (!subject.second && unnumbered !== "20% 50% 80%") {
          failed++
          log(`FAIL  ${label}  the server placed each thumb of a range, got "${unnumbered}"`)
        }
        // A toolbar and a toggle group are one stop for Tab in what the server sent, as at rest.
        for (const [ids, expected, said] of TAB_STOPS) {
          const written = await page.evaluate(
            (list) =>
              list
                .map((each) =>
                  document.querySelector(`[data-testid="${each}"]`)?.getAttribute("tabindex")
                )
                .join(" "),
            ids
          )
          if (!subject.second && written !== expected) {
            failed++
            log(`FAIL  ${label}  as the server sent it, ${said}: got "${written}"`)
          }
        }
        // And what a scroll area's scrollbars are placed against is said before any script.
        const against = await page.evaluate(
          () => document.querySelector<HTMLElement>('[data-testid="sa1"]')?.style.position
        )
        if (!subject.second && against !== "relative") {
          failed++
          log(`FAIL  ${label}  the server placed the scroll area's root, got "${against}"`)
        }
        // What a provider states is known on a server, which has no layout to read it from.
        const centred = await page.evaluate(() =>
          document
            .querySelector<HTMLElement>('[data-testid="ds1-thumb"]')
            ?.style.getPropertyValue("translate")
        )
        if (!subject.second && centred !== "50% -50%") {
          failed++
          log(`FAIL  ${label}  the server centred a right-to-left thumb, got "${centred}"`)
        }
        await context.close()
      }
      for (const [name, scenario] of Object.entries(subject.second ? second : scenarios)) {
        if (only && name !== only) continue
        if (subject.adapter === "web" && !WEB.includes(name)) continue
        const context = await browser.newContext({ viewport: { width: 1000, height: 800 } })
        const page = await context.newPage()
        if (slow > 1 && engine === "chromium") {
          const session = await context.newCDPSession(page)
          await session.send("Emulation.setCPUThrottlingRate", { rate: slow })
        }
        const errors: string[] = []
        page.on("pageerror", (error) => errors.push(error.message))
        page.on("console", (message) => {
          // Firefox's note on a popup that follows its anchor as the page scrolls: that is what
          // a positioned popup does, and nothing went wrong.
          if (message.text().includes("scroll-linked positioning effect")) return
          if (message.type() === "error" || message.type() === "warning")
            errors.push(message.text())
        })
        // What a browser reports to the window and not as an exception (a resize observer that
        // could not deliver within a frame): heard here whether or not the browser's tools say it.
        await page.addInitScript(() => {
          window.addEventListener("error", (event) => {
            if (!event.error) console.error(`window error: ${event.message}`)
          })
        })
        await page.goto(`http://localhost:${server.port}${path}`)
        await page.waitForSelector("main")
        if (adapter === "web" && adapters[0] !== "web") {
          await page.evaluate(
            (sections) => {
              const main = document.querySelector("main")!
              const own = (wanted: string) =>
                main.querySelector(`:scope > [data-fixture="${wanted}"]`)
              sections.forEach(([section, height], at) => {
                if (own(section)) return
                const spacer = document.createElement("section")
                spacer.dataset.fixture = section
                spacer.style.cssText = `box-sizing: border-box; height: ${height}px; display: block`
                const after = sections.slice(at + 1).find(([later]) => own(later))
                main.insertBefore(spacer, after ? own(after[0]) : null)
              })
            },
            await room()
          )
        }
        const id = (testid: string) => page.locator(`[data-testid="${testid}"]`)
        const run: Run = {
          page,
          id,
          present: async (testid) => (await id(testid).count()) > 0,
          attribute: (testid, attribute) => id(testid).getAttribute(attribute),
          focused: () =>
            page.evaluate(() => document.activeElement?.getAttribute("data-testid") ?? null),
          async snapshot(step) {
            await settled(page)
            recorded.set(`${name} / ${step}`, await page.evaluate(serialize))
            const undeclared = await page.evaluate(
              (declared) => [
                ...new Set(
                  [...document.querySelectorAll("main *, [data-kirana-portal] *")].flatMap(
                    (element) =>
                      [...element.attributes]
                        .map((each) => each.name)
                        .filter((each) => each.startsWith("data-") && !declared.includes(each))
                  )
                ),
              ],
              [...DECLARED]
            )
            expect(undeclared.length === 0, `not in the vocabulary: ${undeclared.join(", ")}`)
            const misplaced = await page.evaluate(
              (parts) =>
                Object.entries(parts).flatMap(([testid, states]) => {
                  const element = document.querySelector(`[data-testid="${testid}"]`)
                  if (!element) return []
                  return [...element.attributes]
                    .map((each) => each.name)
                    .filter(
                      (each) =>
                        each.startsWith("data-") && each !== "data-testid" && !states.includes(each)
                    )
                    .map((each) => `${testid} has ${each}`)
                }),
              PART_STATES
            )
            expect(misplaced.length === 0, `not in its part's vocabulary: ${misplaced.join(", ")}`)
            const unnamed = await page.evaluate(
              (variables) => [
                ...new Set(
                  [
                    ...document.querySelectorAll<HTMLElement>("main *, [data-kirana-portal] *"),
                  ].flatMap((element) =>
                    [...element.style].filter(
                      (each) => each.startsWith("--") && !variables.includes(each)
                    )
                  )
                ),
              ],
              [...VARIABLES]
            )
            expect(unnamed.length === 0, `variables not in the vocabulary: ${unnamed.join(", ")}`)
            // Faults met in other libraries, held out of every state of every component.
            const faults = await page.evaluate(
              ({ values, free }) => {
                const found: string[] = []
                const scope = [...document.querySelectorAll("main *, [data-kirana-portal] *")]
                const called = (element: Element) =>
                  element.getAttribute("data-testid") ?? element.tagName.toLowerCase()
                const ids = new Map<string, number>()
                for (const element of scope) {
                  if (element.id) ids.set(element.id, (ids.get(element.id) ?? 0) + 1)
                  for (const each of element.attributes) {
                    // `data-x="false"` matches `[data-x]`: a state that is off is absent.
                    const allowed = values[each.name]
                    // A thumb's `data-index` is a number: the one state that is neither.
                    if (allowed && !free.includes(each.name) && !allowed.includes(each.value))
                      found.push(`${called(element)} has ${each.name}="${each.value}"`)
                  }
                  // A reference names an element that is in the page.
                  for (const attribute of [
                    "aria-controls",
                    "aria-labelledby",
                    "aria-describedby",
                    "for",
                  ]) {
                    for (const named of (element.getAttribute(attribute) ?? "")
                      .split(" ")
                      .filter(Boolean)) {
                      if (!document.getElementById(named))
                        found.push(
                          `${called(element)} ${attribute} names "${named}", which is not in the page`
                        )
                    }
                  }
                }
                for (const [repeated, count] of ids)
                  if (count > 1) found.push(`${count} elements have the id "${repeated}"`)
                // Modality is `inert` on what is behind, never the page made unpressable.
                for (const root of [document.documentElement, document.body]) {
                  if (root.style.pointerEvents !== "")
                    found.push(
                      `${root.tagName.toLowerCase()} has pointer-events: ${root.style.pointerEvents}`
                    )
                }
                return [...new Set(found)]
              },
              { values: VALUES, free: FREE }
            )
            expect(faults.length === 0, faults.join("; "))
          },
        }
        try {
          await (TIMED.has(name) ? alone : together)(() => scenario(run))
          expect(errors.length === 0, `the page reported: ${errors.join(" | ")}`)
          log(`ok    ${label}  ${name}`)
        } catch (error) {
          failed++
          // The whole of it when one scenario was asked for: what was pressed, and why not.
          const whole = error instanceof Error ? error.message : String(error)
          const message = only ? whole : whole.split("\n")[0]
          log(`FAIL  ${label}  ${name}: ${message}`)
          // Where the page stood when it failed: a failure that comes one run in several is
          // read from this, since it cannot be replayed.
          const stood = await page
            .evaluate(() => ({
              focus:
                document.activeElement?.getAttribute("data-testid") ??
                document.activeElement?.tagName,
              focused: document.hasFocus(),
              shown: document.visibilityState,
            }))
            .catch(() => undefined)
          log(
            `      the page then: ${JSON.stringify(stood)}; it reported: ${errors.join(" | ") || "nothing"}`
          )
        }
        await context.close()
      }
      writeFileSync(
        join(OUT, `${engine}-${label}.txt`),
        [...recorded].map(([step, dom]) => `### ${step}\n${dom}\n`).join("\n")
      )
    }

    // Their place in what is compared is theirs before any is played.
    for (const subject of subjects) snapshots[subject.label] = new Map()
    const said = subjects.map(() => [] as string[])
    const done = subjects.map(() => false)
    let printed = 0
    let next = 0
    const worker = async () => {
      while (next < subjects.length) {
        const at = next++
        await play(subjects[at]!, (line) => void said[at]!.push(line))
        done[at] = true
        while (printed < subjects.length && done[printed]) {
          for (const line of said[printed]!) console.log(line)
          printed++
        }
      }
    }
    const jobs = Math.min(jobsFor(engine), subjects.length)
    await Promise.all(Array.from({ length: jobs }, worker))

    const firstDifference = (a: string, b: string, one: string, other: string) => {
      const left = a.split("\n")
      const right = b.split("\n")
      for (let line = 0; line < Math.max(left.length, right.length); line++) {
        if (left[line] === right[line]) continue
        console.log(`      ${one}: ${left[line]?.trim()}\n      ${other}: ${right[line]?.trim()}`)
        break
      }
    }
    // The same state, the same DOM, whatever rendered it: the first page's subjects against each
    // other, then the second page's.
    for (const group of [false, true]) {
      const labels = subjects.filter((each) => each.second === group).map((each) => each.label)
      const [reference, ...others] = labels
      if (!reference) continue
      const served = Object.entries(sent).filter(([label]) => labels.includes(label))
      // With one scenario asked for, the page at rest may not have been recorded.
      if (!group && snapshots[reference]!.has("collapsible / at rest")) {
        // A page rendered on a server is, before its scripts run, the page at rest: nothing but
        // the geometry the client measures is missing, and hydration finds nothing to correct.
        const rest = withoutStyles(snapshots[reference]!.get("collapsible / at rest") ?? "")
        for (const [label, dom] of served) {
          if (dom === rest) {
            console.log(`same  ${label} as its server sent it = ${reference} at rest`)
            continue
          }
          failed++
          console.log(`DIFF  ${label} as its server sent it, against ${reference} at rest`)
          firstDifference(rest, dom, reference, label)
        }
      } else {
        // The second page has a popup open, which no server draws (it is moved to the end of
        // the page by the browser): what the servers sent is compared with each other.
        const [first, ...rest] = served
        for (const [label, dom] of rest) {
          if (dom === first![1]) {
            console.log(`same  ${label} as its server sent it = ${first![0]} as its server sent it`)
            continue
          }
          failed++
          console.log(`DIFF  ${label} as its server sent it, against ${first![0]}'s`)
          firstDifference(first![1], dom, first![0], label)
        }
      }
      for (const adapter of others) {
        let different = 0
        // An adapter that covers some of the page is compared on those sections, in the
        // states its scenarios reach.
        const partial = adapter === "web"
        let compared = 0
        for (const [step, whole] of snapshots[reference]!) {
          const drawn = snapshots[adapter]!.get(step)
          if (partial && drawn === undefined) continue
          compared++
          const expected = partial ? sectionsOf(whole, WEB) : whole
          const actual = partial && drawn !== undefined ? sectionsOf(drawn, WEB) : drawn
          if (actual === expected) continue
          different++
          failed++
          console.log(`DIFF  ${adapter} against ${reference}  ${step}`)
          if (actual !== undefined) firstDifference(expected, actual, reference, adapter)
        }
        if (different === 0) {
          console.log(`same  ${adapter} = ${reference}  (${compared} states)`)
        }
      }
    }
  } finally {
    await browser.close()
    for (const server of Object.values(servers)) await server.stop(true)
  }
}

console.log(failed === 0 ? "\nconformance: passed" : `\nconformance: ${failed} failed`)
process.exit(failed === 0 ? 0 : 1)
