// The pages of `values.test.ts`: each root whose value can be an object, its value held as a
// caller holds it, written with `h` as a template would be (`v-model:value` is the prop and its
// `onUpdate:value`).
import type { ListCollection } from "@kirana-ui/core"
import { computed, h, reactive, ref, shallowRef } from "vue"
import type { Component, Ref, VNode } from "vue"

import { Accordion } from "../src/accordion.ts"
import { Combobox } from "../src/combobox.ts"
import { DataGrid } from "../src/data-grid.ts"
import { Listbox } from "../src/listbox.ts"
import { Menu } from "../src/menu.ts"
import { NavigationMenu } from "../src/navigation-menu.ts"
import { RadioGroup } from "../src/radio-group.ts"
import { SegmentedControl } from "../src/segmented-control.ts"
import { Select } from "../src/select.ts"
import { Tabs } from "../src/tabs.ts"
import { ToggleGroup } from "../src/toggle-group.ts"
import { Toggle } from "../src/toggle.ts"
import { Tree } from "../src/tree.ts"

/** A row of a list whose values are objects, as a caller's data gives them. */
export interface Row {
  value: string
  label: string
}

export const ROWS: readonly Row[] = [
  { value: "a", label: "Alpha" },
  { value: "b", label: "Beta" },
  { value: "c", label: "Gamma" },
]

/**
 * How a page holds a root's value: not at all (`own`, the root holds it), in a `ref` (`ref`,
 * which keeps a reactive proxy of what it is told), or in a `shallowRef` (`shallow`, which keeps
 * what it is told).
 */
export type Hold = "own" | "ref" | "shallow"

/** What each page is given. */
export interface Given {
  /** The rows drawn: the caller's own objects, or a reactive list of them (Vue's proxies). */
  rows: readonly Row[]
  hold: Hold
  /** With `multiple`, the chosen rows are held in `value`, or in the older `values` (`several`). */
  multiple?: boolean
  several?: boolean
  /** Each value the root told. */
  told(value: unknown): void
  /** Each value a virtualized list's `indexOf` was asked for. */
  asked(value: unknown): void
  /** Each list of open branches a tree told. */
  opened(value: unknown): void
  /** A navigation menu's `actionsRef`. */
  actions?: { current: unknown }
}

/** A page: what it draws, and what its caller holds the value in (a tree's open branches too). */
export interface Page {
  render(): VNode
  held: Ref<unknown> | undefined
  open?: Ref<unknown> | undefined
}

/** A part drawn with its props and its slot, or its default slot's content. */
const el = (part: unknown, props: Record<string, unknown> | null = null, children?: unknown) =>
  h(part as Component, props, children as never)

/** What a caller holds the value in. */
function holder(hold: Hold, start: unknown): Ref<unknown> | undefined {
  if (hold === "ref") return ref(start)
  if (hold === "shallow") return shallowRef(start)
  return undefined
}

/** `v-model:<name>` on what is held, or nothing. */
const model = (name: string, held: Ref<unknown> | undefined) =>
  held
    ? { [name]: held.value, [`onUpdate:${name}`]: (next: unknown) => void (held.value = next) }
    : {}

/** Every row is drawn; the collection is what is looked at: what its `indexOf` is asked for. */
const collection = (given: Given): ListCollection => ({
  count: given.rows.length,
  label: (index) => given.rows[index]!.label,
  indexOf: (value) => (given.asked(value), given.rows.indexOf(value as Row)),
  scrollToIndex: () => {},
})

const label = (row: Row) => row.label

export function combobox(given: Given): Page {
  const several = Boolean(given.several)
  const held = holder(given.hold, given.multiple ? [] : null)
  // The highlight, held the same way.
  const lit = holder(given.hold, null)
  const virtualized = collection(given)
  const chips = () =>
    el(Combobox.Chips, null, () =>
      el(Combobox.Value, null, {
        default: ({ values }: { values: readonly Row[] }) =>
          values.map((row) =>
            el(Combobox.Chip, { key: row.value, value: row }, () => [
              row.label,
              el(Combobox.ChipRemove, { "data-testid": `remove-${row.value}` }, () => "×"),
            ])
          ),
      })
    )
  return {
    held,
    render: () =>
      el(
        Combobox.Root,
        {
          multiple: given.multiple,
          virtualized,
          itemToStringLabel: label,
          [several ? "onValuesChange" : "onValueChange"]: given.told,
          ...model(several ? "values" : "value", held),
          ...model("highlightedValue", lit),
        },
        () => [
          given.multiple ? chips() : null,
          el(Combobox.Input, { "aria-label": "Row" }),
          el(Combobox.Trigger, { "data-testid": "trigger" }, () => "Open"),
          el(Combobox.Portal, null, () =>
            el(Combobox.Positioner, null, () =>
              el(Combobox.Popup, { "aria-label": "Rows" }, () =>
                given.rows.map((row, index) =>
                  el(
                    Combobox.Item,
                    { key: row.value, value: row, index, "data-testid": row.value },
                    () => row.label
                  )
                )
              )
            )
          ),
        ]
      ),
  }
}

export function select(given: Given): Page {
  const several = Boolean(given.several)
  const held = holder(given.hold, given.multiple ? [] : null)
  const virtualized = collection(given)
  return {
    held,
    render: () =>
      el(
        Select.Root,
        {
          multiple: given.multiple,
          virtualized,
          itemToStringLabel: label,
          [several ? "onValuesChange" : "onValueChange"]: given.told,
          ...model(several ? "values" : "value", held),
        },
        () => [
          el(Select.Trigger, { "data-testid": "trigger" }, () =>
            el(Select.Value, { placeholder: "Pick" })
          ),
          el(Select.Portal, null, () =>
            el(Select.Positioner, null, () =>
              el(Select.Popup, null, () =>
                given.rows.map((row, index) =>
                  el(
                    Select.Item,
                    { key: row.value, value: row, index, "data-testid": row.value },
                    () => el(Select.ItemText, null, () => row.label)
                  )
                )
              )
            )
          ),
        ]
      ),
  }
}

export function listbox(given: Given): Page {
  const held = holder(given.hold, [])
  const virtualized = collection(given)
  return {
    held,
    render: () =>
      el("div", null, [
        el(
          Listbox.Root,
          {
            "aria-label": "Rows",
            virtualized,
            onValueChange: given.told,
            ...model("value", held),
          },
          () =>
            given.rows.map((row, index) =>
              el(
                Listbox.Item,
                { key: row.value, value: row, index, "data-testid": row.value },
                () => row.label
              )
            )
        ),
        el("button", { type: "button", "data-testid": "away" }, "Away"),
      ]),
  }
}

export function radioGroup(given: Given): Page {
  const held = holder(given.hold, null)
  return {
    held,
    render: () =>
      el(
        RadioGroup.Root,
        { "aria-label": "Rows", onValueChange: given.told, ...model("value", held) },
        () =>
          given.rows.map((row) =>
            el(
              RadioGroup.Item,
              { key: row.value, value: row, "data-testid": row.value },
              () => row.label
            )
          )
      ),
  }
}

export function segmentedControl(given: Given): Page {
  const held = holder(given.hold, null)
  return {
    held,
    render: () =>
      el(
        SegmentedControl.Root,
        { "aria-label": "Rows", onValueChange: given.told, ...model("value", held) },
        () =>
          given.rows.map((row) =>
            el(
              SegmentedControl.Item,
              { key: row.value, value: row, "data-testid": row.value },
              () => row.label
            )
          )
      ),
  }
}

export function tabs(given: Given): Page {
  const held = holder(given.hold, null)
  return {
    held,
    render: () =>
      el(Tabs.Root, { onValueChange: given.told, ...model("value", held) }, () => [
        el(Tabs.List, { "aria-label": "Rows" }, () =>
          given.rows.map((row) =>
            el(Tabs.Tab, { key: row.value, value: row, "data-testid": row.value }, () => row.label)
          )
        ),
        ...given.rows.map((row) => el(Tabs.Panel, { key: row.value, value: row }, () => row.label)),
      ]),
  }
}

export function accordion(given: Given): Page {
  const held = holder(given.hold, [])
  return {
    held,
    render: () =>
      el(Accordion.Root, { onValueChange: given.told, ...model("value", held) }, () =>
        given.rows.map((row) =>
          el(Accordion.Item, { key: row.value, value: row }, () => [
            el(Accordion.Header, null, () =>
              el(Accordion.Trigger, { "data-testid": row.value }, () => row.label)
            ),
            el(Accordion.Panel, null, () => row.label),
          ])
        )
      ),
  }
}

export function toggleGroup(given: Given): Page {
  const held = holder(given.hold, [])
  return {
    held,
    render: () =>
      el(
        ToggleGroup,
        { "aria-label": "Rows", onValueChange: given.told, ...model("value", held) },
        () =>
          given.rows.map((row) =>
            el(Toggle, { key: row.value, value: row, "data-testid": row.value }, () => row.label)
          )
      ),
  }
}

export function menuRadioGroup(given: Given): Page {
  const held = holder(given.hold, null)
  return {
    held,
    render: () =>
      el(Menu.Root, null, () => [
        el(Menu.Trigger, { "data-testid": "trigger" }, () => "Rows"),
        el(Menu.Portal, null, () =>
          el(Menu.Positioner, null, () =>
            el(Menu.Popup, null, () =>
              el(Menu.RadioGroup, { onValueChange: given.told, ...model("value", held) }, () =>
                given.rows.map((row) =>
                  el(
                    Menu.RadioItem,
                    { key: row.value, value: row, "data-testid": row.value },
                    () => row.label
                  )
                )
              )
            )
          )
        ),
      ]),
  }
}

export function navigationMenu(given: Given): Page {
  const held = holder(given.hold, null)
  return {
    held,
    render: () =>
      el(
        NavigationMenu.Root,
        {
          "aria-label": "Rows",
          actionsRef: given.actions,
          onValueChange: given.told,
          ...model("value", held),
        },
        () => [
          // In a row: the popup opens below the triggers, over none of them.
          el(NavigationMenu.List, { style: "display: flex; gap: 8px; list-style: none" }, () =>
            given.rows.map((row) =>
              el(NavigationMenu.Item, { key: row.value, value: row }, () => [
                el(NavigationMenu.Trigger, { "data-testid": row.value }, () => row.label),
                el(NavigationMenu.Content, null, () =>
                  el(NavigationMenu.Link, { href: `#${row.value}` }, () => row.label)
                ),
              ])
            )
          ),
          el(NavigationMenu.Portal, null, () =>
            el(NavigationMenu.Positioner, null, () =>
              el(NavigationMenu.Popup, null, () => el(NavigationMenu.Viewport))
            )
          ),
        ]
      ),
  }
}

/** Each row is a branch with one leaf: a press on it chooses it and opens it. */
export function tree(given: Given): Page {
  const held = holder(given.hold, [])
  const open = holder(given.hold, [])
  return {
    held,
    open,
    render: () =>
      el(
        Tree.Root,
        {
          "aria-label": "Rows",
          onSelectedChange: given.told,
          onExpandedChange: given.opened,
          ...model("selectedValue", held),
          ...model("expandedValue", open),
        },
        () =>
          given.rows.map((row) =>
            el(
              Tree.Item,
              { key: row.value, value: row, branch: true, "data-testid": row.value },
              () => [
                el(Tree.ItemRow, { "data-testid": `${row.value}-row` }, () =>
                  el(Tree.ItemText, null, () => row.label)
                ),
                el(Tree.Group, null, () =>
                  el(Tree.Item, { value: `${row.value}-leaf` }, () =>
                    el(Tree.ItemRow, null, () => el(Tree.ItemText, null, () => `${row.label} leaf`))
                  )
                ),
              ]
            )
          )
      ),
  }
}

export function dataGrid(given: Given): Page {
  const held = holder(given.hold, [])
  return {
    held,
    render: () =>
      el(
        DataGrid.Root,
        {
          "aria-label": "Rows",
          selectionMode: "single",
          onSelectedChange: given.told,
          ...model("selectedValue", held),
        },
        () => [
          el(DataGrid.Header, null, () =>
            el(DataGrid.Row, null, () => el(DataGrid.ColumnHeader, null, () => "Name"))
          ),
          el(DataGrid.Body, null, () =>
            given.rows.map((row) =>
              el(DataGrid.Row, { key: row.value, value: row, "data-testid": row.value }, () =>
                el(DataGrid.Cell, { "data-testid": `${row.value}-cell` }, () => row.label)
              )
            )
          ),
        ]
      ),
  }
}

/** A city: an object that names itself by no field a list reads. */
export interface City {
  code: string
  name: string
}

/** The cities, in a reactive list: each read from it is Vue's proxy of the city. */
export const CITIES = reactive<City[]>([
  { code: "a", name: "Alpha" },
  { code: "b", name: "Beta" },
  { code: "c", name: "Gamma" },
])

/** The cities as `items`, made from the reactive list: each value in them is Vue's proxy. */
const cityItems = computed(() => CITIES.map((city) => ({ value: city, label: city.name })))

/**
 * A combobox drawn from its `items`, which alone name its values, held in a `ref` that holds
 * Beta, read from the reactive list, from the start.
 */
export function comboboxOfItems(): Page {
  const held = ref<unknown>(CITIES[1])
  return {
    held,
    render: () =>
      el(Combobox.Root, { items: cityItems.value, ...model("value", held) }, () => [
        el(Combobox.Input, { "aria-label": "City", "data-testid": "input" }),
        el(Combobox.Trigger, { "data-testid": "trigger" }, () => "Open"),
        el(Combobox.Portal, null, () =>
          el(Combobox.Positioner, null, () =>
            el(Combobox.Popup, { "aria-label": "Cities" }, () =>
              el(Combobox.Collection, null, {
                default: ({ entry }: { entry: { value: City; label: string } }) =>
                  el(
                    Combobox.Item,
                    { value: entry.value, "data-testid": entry.value.code },
                    () => entry.label
                  ),
              })
            )
          )
        ),
      ]),
  }
}

/** A select whose `items` alone name its values, held as the combobox's is. */
export function selectOfItems(): Page {
  const held = ref<unknown>(CITIES[1])
  return {
    held,
    render: () =>
      el(Select.Root, { items: cityItems.value, ...model("value", held) }, () => [
        el(Select.Trigger, { "data-testid": "trigger" }, () =>
          el(Select.Value, { placeholder: "Pick", "data-testid": "shown" })
        ),
        el(Select.Portal, null, () =>
          el(Select.Positioner, null, () =>
            el(Select.Popup, null, () =>
              CITIES.map((city) =>
                el(Select.Item, { key: city.code, value: city, "data-testid": city.code }, () =>
                  el(Select.ItemText, null, () => city.name)
                )
              )
            )
          )
        ),
      ]),
  }
}
