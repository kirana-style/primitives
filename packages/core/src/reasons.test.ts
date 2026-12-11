import { readFileSync } from "node:fs"
import { join, posix } from "node:path"

import { describe, expect, it } from "vite-plus/test"

import { details, isDismissal } from "./part.ts"
import type { ChangeDetails, ChangeNotice, PartDefinition } from "./part.ts"
import type { DialogOpenChangeReason, SliderValueCommittedReason } from "./reasons.ts"
import { reasonsVocabulary } from "./reasons.vocabulary.ts"
import { vocabulary } from "./vocabulary.ts"

const read = (file: string) => readFileSync(join(import.meta.dirname, file), "utf8")
const kebab = (name: string) => name.replace(/[A-Z]/g, (each) => `-${each.toLowerCase()}`)

/** Every callback in the vocabulary: its component, its part, its name and its reasons. */
const callbacks = Object.entries(vocabulary).flatMap(([component, parts]) =>
  Object.entries(parts as Record<string, PartDefinition>).flatMap(([part, definition]) =>
    Object.entries(definition.callbacks ?? {}).map(([name, each]) => ({
      component,
      part,
      name,
      reasons: each.reasons as readonly string[],
    }))
  )
)

const GROUPED: Record<string, string[]> = {
  checkboxGroup: ["checked.ts"],
  toggleGroup: ["toggle.ts"],
}

/**
 * The core's files a component is made in: its own, and every file of the core it imports a
 * value from, followed through those (a dialog's popup service, a hover card's hover service).
 */
function sourcesOf(component: string): string {
  const files = new Set<string>()
  const visit = (file: string) => {
    if (files.has(file)) return
    files.add(file)
    for (const [, from] of read(file).matchAll(
      /^import \{[^}]*\} from "(\.\.?\/[\w/.-]+\.ts)"/gm
    )) {
      const path = posix.join(posix.dirname(file), from!)
      if (!path.endsWith(".vocabulary.ts")) visit(path)
    }
  }
  visit(`${kebab(component)}.ts`)
  // A group's boxes and toggles are controllers of their own, which an adapter makes inside it.
  for (const each of GROUPED[component] ?? []) visit(each)
  return [...files].map(read).join("\n")
}

describe("the reasons a change callback is told", () => {
  it("are each one of the shared list, which has no reason no callback is told", () => {
    const told = new Set(callbacks.flatMap((each) => each.reasons))
    const known = Object.keys(reasonsVocabulary)
    expect(callbacks.length).toBeGreaterThan(70)
    expect([...told].filter((each) => !known.includes(each))).toEqual([])
    expect(known.filter((each) => !told.has(each))).toEqual([])
  })

  it("are given somewhere in the files the component is made in", () => {
    // Where a name built at the call (`delta === 1 ? "next" : "previous"`) or passed along
    // (`step(-1, "Previous page", "previous-press")`) is written, it is still a literal there.
    const missing = callbacks.flatMap(({ component, name, reasons }) => {
      const source = sourcesOf(component)
      return reasons
        .filter((reason) => !source.includes(`"${reason}"`))
        .map((reason) => `${component}'s ${name}: "${reason}"`)
    })
    expect(missing).toEqual([])
  })

  it("each have a type by name, read from the vocabulary", () => {
    const source = read("reasons.ts")
    const typed = [...source.matchAll(/Of<\s*"(\w+)",\s*"(\w+)",\s*"(\w+)"\s*>/g)].map(
      ([, component, part, name]) => `${component}.${part}.${name}`
    )
    const declared = callbacks.map((each) => `${each.component}.${each.part}.${each.name}`)
    // A context menu is a menu, with the menu's reasons.
    expect(typed.toSorted()).toEqual(
      declared.filter((each) => !each.startsWith("contextMenu.")).toSorted()
    )
  })

  it("are declared for every callback a component's props or options take", () => {
    // A callback told a change's details, in an exported `…Props` or `…Options` interface of the
    // component's own file: one left out of the vocabulary has untyped reasons and none in the docs.
    const missing = Object.entries(vocabulary).flatMap(([component, parts]) => {
      const named = new Set(
        Object.values(parts as Record<string, PartDefinition>).flatMap((each) =>
          Object.keys(each.callbacks ?? {})
        )
      )
      const interfaces = read(`${kebab(component)}.ts`).matchAll(
        /^export interface \w+(?:Props|Options)\b[^\n]*\{\n([\s\S]*?)^\}/gm
      )
      return [...interfaces].flatMap(([, body]) =>
        [...body!.matchAll(/^ {2}(on[A-Z]\w*)\??:([\s\S]*?)(?=^ {2}\S|(?![\s\S]))/gm)]
          .filter(([, , type]) => /Change(?:Details|Notice)/.test(type!))
          .filter(([, name]) => !named.has(name!))
          .map(([, name]) => `${component}.${name}`)
      )
    })
    expect(missing).toEqual([])
  })
})

describe("isDismissal", () => {
  it("is true for a person putting something away, and false for a choice", () => {
    for (const reason of ["escape-key", "outside-press", "focus-out", "swipe"])
      expect(isDismissal(reason)).toBe(true)
    for (const reason of ["close-press", "item-press", "trigger-press", "timeout", "custom"])
      expect(isDismissal(reason)).toBe(false)
  })

  it("narrows a reason to the dismissals", () => {
    const by: ChangeDetails<DialogOpenChangeReason> = details("escape-key")
    if (isDismissal(by.reason)) {
      const reason: "escape-key" | "outside-press" | "focus-out" | "swipe" = by.reason
      expect(reason).toBe("escape-key")
    } else expect.unreachable()
  })
})

describe("a change's details, typed by its reasons", () => {
  it("keep a handler written for any reason fitting a callback of some", () => {
    const heard: string[] = []
    // Written for `ChangeDetails` with no reasons named, as every handler was before.
    const handler = (_open: boolean, by: ChangeDetails) => void heard.push(by.reason)
    const onOpenChange: (open: boolean, by: ChangeDetails<DialogOpenChangeReason>) => void = handler
    const onValueCommitted: (
      value: number,
      by: ChangeNotice<SliderValueCommittedReason>
    ) => void = (_value, by) => handler(false, by)
    onOpenChange(false, details("outside-press"))
    onValueCommitted(1, details("commit"))
    expect(heard).toEqual(["outside-press", "commit"])
  })

  it("take a reason as written", () => {
    const by = details("escape-key")
    const reason: "escape-key" = by.reason
    expect(reason).toBe("escape-key")
    // @ts-expect-error a reason the callback is never told
    const wrong: ChangeDetails<DialogOpenChangeReason> = details("swipe")
    expect(wrong.reason).toBe("swipe")
  })
})
