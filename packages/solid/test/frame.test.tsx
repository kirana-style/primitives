// A controlled part in a browser, with Solid's development build and its account of why each
// computation ran: when the caller changes a prop, the part's attributes are drawn once, from
// the core's state with that prop, and the caller's own effect finds the page drawn so.
import { createEffect, createSignal, flush } from "solid-js"
import type { Accessor } from "solid-js"
import { attribution } from "solid-js/attribution"
import { render } from "@solidjs/web"
import type { JSX } from "@solidjs/web"
import { describe, expect, it, onTestFinished } from "vite-plus/test"

import { Accordion } from "../src/accordion.tsx"
import { Avatar } from "../src/avatar.tsx"
import { Carousel } from "../src/carousel.tsx"
import { Dialog } from "../src/dialog.tsx"
import { Tabs } from "../src/tabs.tsx"
import { TagsInput } from "../src/tags-input.tsx"

/** Solid's warnings while the test runs, with its attribution on (what reports a tear). */
function warnings(): string[] {
  const seen: string[] = []
  const warn = console.warn
  console.warn = (...args: unknown[]) => {
    seen.push(args.map(String).join(" "))
  }
  const stop = attribution.enable()
  onTestFinished(() => {
    stop()
    console.warn = warn
  })
  return seen
}

const tick = () => new Promise((resolve) => setTimeout(resolve, 0))

interface Case<T> {
  /** The values the caller gives, the first at the start. */
  values: [T, ...T[]]
  /** The page, drawn with the caller's signal. */
  draw: (value: Accessor<T>) => JSX.Element
  /** What the page says of the value, read from the part's attributes and the caller's. */
  shown: (host: HTMLElement) => string
  /** What it should say for a value. */
  expected: (value: T) => string
}

/**
 * Draws the case, has the caller change the value once for each of the rest, and says what
 * the page showed: right after Solid's flush, in the caller's own effect on the value (which
 * Solid runs once the page is drawn), and every warning Solid gave.
 */
async function play<T>(test: Case<T>) {
  const seen = warnings()
  const host = document.createElement("div")
  document.body.append(host)
  // Boxed: Solid takes a function given to a signal as a computation.
  const [box, setBox] = createSignal({ value: test.values[0] })
  const value = () => box().value
  const inEffect: string[] = []
  const dispose = render(() => {
    createEffect(value, (next) => {
      inEffect.push(`${test.expected(next)} -> ${test.shown(host)}`)
    })
    return test.draw(value)
  }, host)
  onTestFinished(() => {
    dispose()
    host.remove()
  })
  await tick()
  inEffect.length = 0
  const afterFlush: string[] = []
  for (const next of test.values.slice(1) as T[]) {
    setBox({ value: next })
    flush()
    afterFlush.push(`${test.expected(next)} -> ${test.shown(host)}`)
    await tick()
  }
  const right = test.values
    .slice(1)
    .map((each) => `${test.expected(each)} -> ${test.expected(each)}`)
  return { seen, inEffect, afterFlush, right }
}

async function holds<T>(test: Case<T>) {
  const { seen, inEffect, afterFlush, right } = await play(test)
  expect(afterFlush).toEqual(right)
  expect(inEffect).toEqual(right)
  expect(seen.filter((each) => each.includes("EFFECT_RELAY_TEAR"))).toEqual([])
}

describe("a controlled part draws its new value in the flush that changed it", () => {
  it("tags input, with a caller's attribute that reads the same value", async () => {
    const max = 3
    await holds<string[]>({
      values: [["a"], ["a", "b"], ["a", "b", "c"], []],
      draw: (value) => (
        <TagsInput.Root value={value()} max={max}>
          <TagsInput.List>
            <TagsInput.Items>
              {(entry) => (
                <TagsInput.Item entry={entry}>
                  <TagsInput.ItemText />
                </TagsInput.Item>
              )}
            </TagsInput.Items>
            <TagsInput.Input
              aria-label="Tags"
              placeholder={value().length < max ? "Add a tag" : "Full"}
            />
          </TagsInput.List>
        </TagsInput.Root>
      ),
      // The tags and the root's `data-empty` are the core's; the placeholder is the caller's.
      shown: (host) => {
        const input = host.querySelector("input[aria-label=Tags]") as HTMLInputElement
        const root = host.firstElementChild as HTMLElement
        const tags = [...host.querySelectorAll("span > span")]
          .map((each) => each.textContent)
          .join(",")
        return `${input.placeholder} [${tags}]${root.hasAttribute("data-empty") ? " empty" : ""}`
      },
      expected: (value) =>
        `${value.length < max ? "Add a tag" : "Full"} [${value.join(",")}]${value.length ? "" : " empty"}`,
    })
  })

  it("tabs, with a caller's attribute that reads the same value", async () => {
    await holds<string>({
      values: ["a", "b", "a", "b"],
      draw: (value) => (
        <Tabs.Root value={value()}>
          <Tabs.List>
            <Tabs.Tab value="a" title={`showing ${value()}`}>
              A
            </Tabs.Tab>
            <Tabs.Tab value="b" title={`showing ${value()}`}>
              B
            </Tabs.Tab>
          </Tabs.List>
        </Tabs.Root>
      ),
      shown: (host) => {
        const b = host.querySelectorAll("[role=tab]")[1] as HTMLElement
        return `${b.title} ${b.getAttribute("aria-selected")}`
      },
      expected: (value) => `showing ${value} ${value === "b"}`,
    })
  })

  it("accordion, with a caller's attribute that reads the same value", async () => {
    await holds<string[]>({
      values: [[], ["one"], [], ["one"]],
      draw: (value) => (
        <Accordion.Root value={value()}>
          <Accordion.Item value="one">
            <Accordion.Header>
              <Accordion.Trigger title={value().length ? "close" : "open"}>One</Accordion.Trigger>
            </Accordion.Header>
            <Accordion.Panel>Text</Accordion.Panel>
          </Accordion.Item>
        </Accordion.Root>
      ),
      shown: (host) => {
        const trigger = host.querySelector("button") as HTMLElement
        return `${trigger.title} ${trigger.getAttribute("aria-expanded")}`
      },
      expected: (value) => (value.length ? "close true" : "open false"),
    })
  })

  it("dialog, with a caller's attribute that reads the same value", async () => {
    await holds<boolean>({
      values: [false, true, false, true],
      draw: (open) => (
        <Dialog.Root open={open()}>
          <Dialog.Trigger title={open() ? "showing" : "hidden"}>Open</Dialog.Trigger>
          <Dialog.Portal>
            <Dialog.Popup>
              <Dialog.Title>Title</Dialog.Title>
            </Dialog.Popup>
          </Dialog.Portal>
        </Dialog.Root>
      ),
      shown: (host) => {
        const trigger = host.querySelector("button") as HTMLElement
        return `${trigger.title} ${trigger.hasAttribute("data-popup-open")}`
      },
      expected: (open) => `${open ? "showing" : "hidden"} ${open}`,
    })
  })

  it("carousel, playing by itself with its index held by the caller", async () => {
    const seen = warnings()
    const host = document.createElement("div")
    document.body.append(host)
    const [index, setIndex] = createSignal(0)
    const inEffect: string[] = []
    const current = () => host.querySelector("[data-current]")?.textContent
    const dispose = render(() => {
      createEffect(index, (next) => {
        inEffect.push(`${next + 1} -> ${current()}`)
      })
      return (
        <Carousel.Root
          aria-label="Pictures"
          style={{ width: "300px" }}
          index={index()}
          onIndexChange={(next: number) => setIndex(next)}
          autoplay={30}
        >
          <Carousel.Viewport style={{ display: "flex", "overflow-x": "auto" }}>
            <Carousel.Item index={0} style={{ flex: "0 0 100%", height: "40px" }}>
              1
            </Carousel.Item>
            <Carousel.Item index={1} style={{ flex: "0 0 100%", height: "40px" }}>
              2
            </Carousel.Item>
            <Carousel.Item index={2} style={{ flex: "0 0 100%", height: "40px" }}>
              3
            </Carousel.Item>
          </Carousel.Viewport>
          <Carousel.Previous title={`before ${index() + 1}`}>Previous</Carousel.Previous>
          <Carousel.Next>Next</Carousel.Next>
        </Carousel.Root>
      )
    }, host)
    onTestFinished(() => {
      dispose()
      host.remove()
    })
    await new Promise((resolve) => setTimeout(resolve, 400))
    const after = inEffect.slice(1)
    expect(after.length).toBeGreaterThan(1)
    expect(after).toEqual(after.map((each) => `${each.split(" ")[0]} -> ${each.split(" ")[0]}`))
    expect(seen.filter((each) => each.includes("EFFECT_RELAY_TEAR"))).toEqual([])
  })
})

describe("what the core does with a prop it is handed", () => {
  const GIF = "data:image/gif;base64,R0lGODlhAQABAIAAAP///wAAACH5BAEAAAAALAAAAAABAAEAAAICRAEAOw=="

  // The core hears a prop inside Solid's flush, and may tell the caller at once: an avatar
  // says it is loading as its `src` changes. A handler that writes the caller's own state
  // there is not refused.
  it("lets the caller's handler write its own state", async () => {
    const errors: string[] = []
    const error = console.error
    console.error = (...args: unknown[]) => {
      errors.push(args.map(String).join(" "))
    }
    onTestFinished(() => {
      console.error = error
    })
    const host = document.createElement("div")
    document.body.append(host)
    const [src, setSrc] = createSignal<string | undefined>(undefined)
    const [status, setStatus] = createSignal("none")
    const told: string[] = []
    const dispose = render(
      () => (
        <Avatar.Root>
          <Avatar.Image
            src={src()}
            alt=""
            onLoadingStatusChange={(next) => {
              told.push(next)
              setStatus(next)
            }}
          />
          <Avatar.Fallback>{status()}</Avatar.Fallback>
        </Avatar.Root>
      ),
      host
    )
    onTestFinished(() => {
      dispose()
      host.remove()
    })
    await tick()
    setSrc(GIF)
    flush()
    await new Promise((resolve) => setTimeout(resolve, 100))
    expect({ errors, told, status: status() }).toEqual({
      errors: [],
      told: ["loading", "loaded"],
      status: "loaded",
    })
  })
})
