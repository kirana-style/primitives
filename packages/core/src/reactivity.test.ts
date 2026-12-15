import { describe, expect, it } from "vite-plus/test"

import { bindable } from "./bindable.ts"
import { details } from "./part.ts"
import { batch, computed, effect, keyed, signal, untracked } from "./reactivity.ts"

describe("signals", () => {
  it("runs an effect at once and on each change", () => {
    const count = signal(0)
    const seen: number[] = []
    const stop = effect(() => void seen.push(count.get()))
    count.set(1)
    count.set(1)
    count.set(2)
    stop()
    count.set(3)
    expect(seen).toEqual([0, 1, 2])
  })

  it("does not re-run what reads a computed whose value did not change", () => {
    const count = signal(1)
    const parity = computed(() => count.get() % 2)
    let runs = 0
    effect(() => {
      parity.get()
      runs++
    })
    count.set(3)
    count.set(5)
    expect(runs).toBe(1)
    count.set(6)
    expect(runs).toBe(2)
  })

  it("is glitch-free across a diamond", () => {
    const a = signal(1)
    const b = computed(() => a.get() * 2)
    const c = computed(() => a.get() * 3)
    const seen: number[] = []
    effect(() => void seen.push(b.get() + c.get()))
    a.set(2)
    expect(seen).toEqual([5, 10])
  })

  it("batches writes into one notification", () => {
    const a = signal(1)
    const b = signal(1)
    let runs = 0
    effect(() => {
      a.get()
      b.get()
      runs++
    })
    batch(() => {
      a.set(2)
      b.set(2)
    })
    expect(runs).toBe(2)
  })

  it("drops a source an effect no longer reads", () => {
    const which = signal(true)
    const a = signal("a")
    const b = signal("b")
    const seen: string[] = []
    effect(() => void seen.push(which.get() ? a.get() : b.get()))
    which.set(false)
    a.set("a2")
    b.set("b2")
    expect(seen).toEqual(["a", "b", "b2"])
  })

  it("runs an effect's cleanup before its next run and on dispose", () => {
    const count = signal(0)
    const log: string[] = []
    const stop = effect(() => {
      const now = count.get()
      return () => void log.push(`clean ${now}`)
    })
    count.set(1)
    stop()
    expect(log).toEqual(["clean 0", "clean 1"])
  })

  it("lets an effect write a signal another effect reads", () => {
    const source = signal(1)
    const mirror = signal(0)
    const seen: number[] = []
    effect(() => mirror.set(source.get() * 10))
    effect(() => void seen.push(mirror.get()))
    source.set(2)
    expect(seen).toEqual([10, 20])
  })

  it("does not track untracked reads, and subscribe skips the first value", () => {
    const a = signal(1)
    let runs = 0
    effect(() => {
      untracked(() => a.get())
      runs++
    })
    let heard = 0
    const stop = a.subscribe(() => heard++)
    a.set(2)
    stop()
    a.set(3)
    expect(runs).toBe(1)
    expect(heard).toBe(1)
  })

  it("wakes only the two keys a keyed signal moves between", () => {
    const current = signal("a")
    const rows = keyed(current)
    const runs = { a: 0, b: 0, c: 0 }
    for (const key of ["a", "b", "c"] as const) {
      const is = rows.is(key)
      effect(() => {
        is.get()
        runs[key]++
      })
    }
    current.set("b")
    expect(runs).toEqual({ a: 2, b: 2, c: 1 })
    expect(rows.is("b").peek()).toBe(true)
  })
})

describe("a computed no effect reads", () => {
  /** How many are told of a signal's changes. */
  const told = (source: unknown) =>
    (source as { observers: unknown[] | null }).observers?.length ?? 0

  it("is let go by what it read, once the last effect that read it is gone", () => {
    const list = signal(0)
    const own = computed(() => list.get() + 1)
    const row = computed(() => ({ own: own.get(), list: list.get() }))
    row.peek()
    expect(told(list)).toBe(0)
    const stops = [effect(() => void row.get()), effect(() => void row.get())]
    expect([told(list), told(own), told(row)]).toEqual([2, 1, 2])
    stops[0]!()
    expect([told(list), told(own), told(row)]).toEqual([2, 1, 1])
    stops[1]!()
    expect([told(list), told(own), told(row)]).toEqual([0, 0, 0])
  })

  it("is the same object at each read until something it read has changed", () => {
    const count = signal(1)
    const other = signal(0)
    const parity = computed(() => count.get() % 2)
    let runs = 0
    const part = computed(() => {
      runs++
      return { parity: parity.get() }
    })
    const first = part.peek()
    expect(part.peek()).toBe(first)
    other.set(1)
    count.set(3)
    expect(part.peek()).toBe(first)
    expect(runs).toBe(1)
    // As a framework draws a part: read, then watched, then read again.
    const stop = part.subscribe(() => {})
    expect(part.peek()).toBe(first)
    stop()
    expect(part.peek()).toBe(first)
    expect(runs).toBe(1)
    count.set(4)
    expect(part.peek()).toEqual({ parity: 0 })
    expect(runs).toBe(2)
  })

  it("is right after what was written while no effect read it, and while one does", () => {
    const count = signal(1)
    const double = computed(() => count.get() * 2)
    const seen: number[] = []
    const watch = () => effect(() => void seen.push(double.get()))
    watch()()
    count.set(2)
    const stop = watch()
    count.set(3)
    stop()
    count.set(4)
    expect(double.peek()).toBe(8)
    expect(seen).toEqual([2, 4, 6])
  })

  it("tells an effect that wrote something else in the run that first read it", () => {
    const source = signal(1)
    const double = computed(() => source.get() * 2)
    const mirror = signal(0)
    effect(() => mirror.set(double.get()))
    source.set(2)
    source.set(3)
    expect(mirror.peek()).toBe(6)
  })

  it("never compares its first value with one it has not had", () => {
    const source = signal({ at: 1 })
    const given: unknown[] = []
    const copy = computed(
      () => ({ ...source.get() }),
      (a, b) => {
        given.push(a, b)
        return a.at === b.at
      }
    )
    copy.peek()
    expect(given).toEqual([])
    source.set({ at: 1 })
    copy.peek()
    expect(given).toEqual([{ at: 1 }, { at: 1 }])
  })

  it("is let go by an effect that disposes of itself as it runs", () => {
    const source = signal(0)
    const copy = computed(() => source.get())
    let runs = 0
    const stop: () => void = effect(() => {
      runs++
      if (copy.get() === 1) stop()
    })
    source.set(1)
    source.set(2)
    expect(runs).toBe(2)
    expect([told(source), told(copy)]).toEqual([0, 0])
  })

  it("says what a plain reading of the same graph does, whatever comes and goes", () => {
    let seed = 1
    const random = () => (seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff) / 0x7fffffff
    const int = (below: number) => Math.floor(random() * below)
    for (let round = 0; round < 300; round++) {
      const values = Array.from({ length: 2 + int(4) }, () => int(4))
      const signals = values.map((each) => signal(each))
      const nodes: { get(): number; peek(): number }[] = [...signals]
      const rules: { gate: number; odd: number[]; even: number[]; by: number }[] = []
      for (let at = 0; at < 8; at++) {
        const some = () => Array.from({ length: 1 + int(3) }, () => int(nodes.length))
        const rule = { gate: int(nodes.length), odd: some(), even: some(), by: 2 + int(4) }
        rules.push(rule)
        nodes.push(
          computed(() => {
            const from = nodes[rule.gate]!.get() % 2 ? rule.odd : rule.even
            return from.reduce((sum, each) => sum + nodes[each]!.get(), 0) % rule.by
          })
        )
      }
      const plain = () => {
        const all = [...values]
        for (const { gate, odd, even, by } of rules)
          all.push((all[gate]! % 2 ? odd : even).reduce((sum, each) => sum + all[each]!, 0) % by)
        return all
      }
      const watched: { at: number; value: number; runs: number; stop: () => void }[] = []
      for (let step = 0; step < 30; step++) {
        const what = random()
        if (what < 0.25) {
          const each = { at: int(nodes.length), value: -1, runs: 0, stop: () => {} }
          each.stop = effect(() => {
            each.value = nodes[each.at]!.get()
            each.runs++
          })
          watched.push(each)
        } else if (what < 0.45 && watched.length > 0) {
          watched.splice(int(watched.length), 1)[0]!.stop()
        } else {
          const before = plain()
          const runs = watched.map((each) => each.runs)
          const at = int(values.length)
          values[at] = int(4)
          signals[at]!.set(values[at])
          const now = plain()
          watched.forEach((each, index) => {
            expect(each.value).toBe(now[each.at])
            // Run once for a value that changed, and not for one that did not.
            expect(each.runs - runs[index]!).toBe(before[each.at] === now[each.at] ? 0 : 1)
          })
        }
        const read = int(nodes.length)
        expect(nodes[read]!.peek()).toBe(plain()[read])
      }
      for (const each of watched) each.stop()
      expect(nodes.map(told).every((each) => each === 0)).toBe(true)
    }
  })
})

describe("bindable", () => {
  it("is its own value until the caller gives one, and reads its default once", () => {
    const props = signal<{ value?: boolean; fallback: boolean }>({ fallback: true })
    const heard: boolean[] = []
    const open = bindable({
      value: () => props.get().value,
      defaultValue: props.peek().fallback,
      onChange: (next) => void heard.push(next),
    })
    expect(open.peek()).toBe(true)
    props.set({ fallback: false })
    expect(open.peek()).toBe(true)
    open.set(false, details("test"))
    expect(open.peek()).toBe(false)
    props.set({ value: true, fallback: false })
    expect(open.peek()).toBe(true)
    open.set(false, details("test"))
    expect(open.peek()).toBe(true)
    expect(heard).toEqual([false, false])
  })

  it("keeps its value when the change is cancelled", () => {
    const open = bindable({
      value: () => undefined,
      defaultValue: false,
      onChange: (_next, by) => by.cancel(),
    })
    open.set(true, details("test"))
    expect(open.peek()).toBe(false)
  })
})
