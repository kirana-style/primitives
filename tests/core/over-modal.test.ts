// What stays usable over a modal popup: a live region, wherever the page keeps it, and an element
// the page marks. A press there closes nothing under it.
import { describe, expect, it, onTestFinished } from "vite-plus/test"
import { userEvent } from "vite-plus/test/browser"

import { bind } from "../../packages/core/src/bind.ts"
import { createDialog } from "../../packages/core/src/dialog.ts"
import type { DialogProps } from "../../packages/core/src/dialog.ts"
import { details } from "../../packages/core/src/part.ts"
import { signal } from "../../packages/core/src/reactivity.ts"
import { isolate } from "../../packages/core/src/services/isolate.ts"
import { find, focused, mount, style } from "./page.ts"

/** Whether an element can be used: nothing around it, nor itself, is inert. */
const live = (root: HTMLElement, id: string) => !find(root, id).closest("[inert]")
const drawn = () => new Promise((resolve) => setTimeout(resolve, 0))

/** An app and, beside it, the end of the body where its popup is drawn. */
const page = (app: string) =>
  mount(
    `<div id="app">${app}</div><div id="portal"><div id="layer"><button>In</button></div></div>`
  )

const APP = `
  <header id="header">Header</header>
  <main id="main">
    <p id="text">Text</p>
    <div id="holder">
      <button id="beside">Beside</button>
      <section id="toaster" aria-live="polite"><button id="toast">Undo</button></section>
    </div>
  </main>`

function hold(root: HTMLElement, id = "layer") {
  const release = isolate(find(root, id))
  onTestFinished(release)
  return release
}

describe("a live region, while the page around a layer is inert", () => {
  it("stays live inside the app, and what is beside it at every level is inert", () => {
    const root = page(APP)
    const release = hold(root)
    expect(live(root, "toast")).toBe(true)
    for (const id of ["header", "text", "beside"]) expect(live(root, id), id).toBe(false)
    release()
    expect(root.querySelectorAll("[inert]").length).toBe(0)
  })

  for (const [what, region] of Object.entries({
    "a status": `<div id="it" role="status"></div>`,
    "an alert": `<div id="it" role="alert"></div>`,
    "an output": `<output id="it"></output>`,
    "an assertive region": `<div id="it" aria-live="assertive"></div>`,
    "what the page marks": `<div id="it" data-over-modal></div>`,
  })) {
    it(`is ${what}`, () => {
      const root = page(`<p id="text">Text</p><div>${region}</div>`)
      hold(root)
      expect(live(root, "it")).toBe(true)
      expect(live(root, "text")).toBe(false)
    })
  }

  it("is not one that says nothing, nor a conversation, which is the page's own content", () => {
    const root = page(`
      <output id="off" aria-live="off"></output>
      <div id="log" role="log"><a href="#a">A message's link</a></div>`)
    hold(root)
    expect(live(root, "off")).toBe(false)
    expect(live(root, "log")).toBe(false)
  })

  it("is found as it comes, and what comes beside it is inert as the page is", async () => {
    // A toaster whose region is drawn with its first toast, and a page that ends its loading.
    const root = page(`<div id="toaster"></div><p id="loading">Loading</p>`)
    const release = hold(root)
    expect(live(root, "toaster")).toBe(false)
    find(root, "toaster").innerHTML =
      `<div><div id="toast" role="status"></div></div><i id="i"></i>`
    await drawn()
    expect(live(root, "toast")).toBe(true)
    expect(live(root, "i")).toBe(false)
    find(root, "loading").replaceWith(Object.assign(document.createElement("p"), { id: "loaded" }))
    await drawn()
    expect(live(root, "loaded")).toBe(false)
    expect(live(root, "toast")).toBe(true)
    release()
    expect(root.querySelectorAll("[inert]").length).toBe(0)
  })

  it("does not wake what the page itself made inert", () => {
    const root = page(`<div id="own" inert>${APP}</div>`)
    const release = hold(root)
    expect(live(root, "toast")).toBe(false)
    release()
    expect(find(root, "own").hasAttribute("inert")).toBe(true)
  })

  it("stays live over two layers, whichever closes first", () => {
    const root = mount(`<div id="app">${APP}</div>
      <div id="first"><button id="one">One</button></div>
      <div id="second"><button id="two">Two</button></div>`)
    const first = isolate(find(root, "first"))
    const second = isolate(find(root, "second"))
    expect(live(root, "toast")).toBe(true)
    expect(live(root, "one")).toBe(false)
    first()
    expect(live(root, "toast")).toBe(true)
    expect(live(root, "beside")).toBe(false)
    second()
    expect(root.querySelectorAll("[inert]").length).toBe(0)
  })

  it("coming while a layer inside the app is over another, leaves that layer live", async () => {
    const root = mount(`
      <div id="app"><p id="text">Text</p><div id="toaster"></div><div id="inner"><i>Inner</i></div></div>
      <div id="outer"><i>Outer</i></div>`)
    const outer = isolate(find(root, "outer"))
    const inner = isolate(find(root, "inner"))
    find(root, "toaster").innerHTML = `<div id="toast" role="status"></div>`
    await drawn()
    expect(live(root, "toast")).toBe(true)
    expect(live(root, "inner")).toBe(true)
    expect(live(root, "outer")).toBe(false)
    expect(live(root, "text")).toBe(false)
    inner()
    expect(live(root, "outer")).toBe(true)
    expect(live(root, "inner")).toBe(false)
    expect(live(root, "toast")).toBe(true)
    outer()
    expect(root.querySelectorAll("[inert]").length).toBe(0)
  })
})

describe("a toast over an open modal dialog", () => {
  function open(given: Partial<DialogProps> = {}) {
    style(`
      .backdrop { position: fixed; inset: 0; background: #0005; }
      .popup { position: fixed; inset: 100px auto auto 100px; width: 200px; background: white; }
      #toaster { position: fixed; inset: auto 0 0 auto; z-index: 10; background: white; }`)
    const root = mount(`
      <div id="app">
        <button id="page">Page</button>
        <section id="toaster" aria-live="polite" tabindex="-1">
          <p id="words">Saved</p><button id="undo">Undo</button>
        </section>
      </div>
      <div id="backdrop" class="backdrop"></div>
      <div id="popup" class="popup"><button id="in">In</button></div>`)
    const why: string[] = []
    const made = createDialog(
      signal<DialogProps>({
        id: "d",
        defaultOpen: true,
        onOpenChange: (_, by) => void why.push(by.reason),
        ...given,
      })
    )
    onTestFinished(made.mount())
    onTestFinished(bind(find(root, "backdrop"), made.backdrop))
    onTestFinished(bind(find(root, "popup"), made.popup))
    onTestFinished(() => made.setOpen(false, details("test")))
    // The popup part gives its element an id of its own.
    return { root, made, why }
  }

  it("takes a press on its button and on its words, and the dialog stays open", async () => {
    const { root, made, why } = open()
    let undone = 0
    find(root, "undo").addEventListener("click", () => undone++)
    await userEvent.click(find(root, "undo"))
    await userEvent.click(find(root, "words"))
    expect(undone).toBe(1)
    expect(why).toEqual([])
    expect(made.open.peek()).toBe(true)
    // Escape and the backdrop close it as before.
    await userEvent.keyboard("{Escape}")
    expect(why).toEqual(["escape-key"])
  })

  it("closes for a press on its backdrop still", async () => {
    const { root, why } = open()
    await userEvent.click(find(root, "backdrop"), { position: { x: 5, y: 5 } })
    expect(why).toEqual(["outside-press"])
  })

  it("lets focus into the toast and back into the dialog, and never to the page", async () => {
    const { root } = open()
    await drawn()
    find(root, "undo").focus()
    expect(focused()).toBe("undo")
    find(root, "page").focus()
    expect(focused()).toBe("undo")
    find(root, "in").focus()
    expect(focused()).toBe("in")
  })
})
