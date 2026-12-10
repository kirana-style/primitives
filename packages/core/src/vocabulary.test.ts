import { describe, expect, it } from "vite-plus/test"

import { createAvatar } from "./avatar.ts"
import { createCheckbox } from "./checkbox.ts"
import { createCheckboxGroup } from "./checkbox-group.ts"
import { createColorPicker } from "./color-picker.ts"
import { createCombobox } from "./combobox.ts"
import { createField } from "./field.ts"
import { createFileUpload } from "./file-upload.ts"
import { createLabel } from "./label.ts"
import { createMenu } from "./menu.ts"
import { createMonthPicker } from "./month-picker.ts"
import type { Part, PartDefinition } from "./part.ts"
import { createRating } from "./rating.ts"
import { signal } from "./reactivity.ts"
import { createSegmentedControl } from "./segmented-control.ts"
import type { ReadonlySignal } from "./reactivity.ts"
import { createSelect } from "./select.ts"
import { createSortableList } from "./sortable-list.ts"
import { createTagsInput } from "./tags-input.ts"
import { vocabulary } from "./vocabulary.ts"
import { createYearPicker } from "./year-picker.ts"

type Component = keyof typeof vocabulary

/**
 * The attributes a part's props name, written or not yet: a state that is off is a key whose
 * value is `undefined`, so the keys say what the part can write without driving it there.
 */
function named(part: Part): string[] {
  return Object.keys(part.props.get()).filter((name) => name.startsWith("data-"))
}

/** What a part names that its own entry in the vocabulary does not. */
function unnamed(component: Component, name: string, part: Part): string[] {
  const definition = (vocabulary[component] as Record<string, PartDefinition>)[name]
  if (!definition) return [`${component} has no part ${name}`]
  const declared = Object.values(definition.states ?? {}).map((each) => each.attribute)
  return named(part)
    .filter((each) => !declared.includes(each))
    .map((each) => `${component}.${name} writes ${each}`)
}

/** Props for any maker: each is read, never written, here. */
const props = (given: object = {}) => signal(given) as unknown as ReadonlySignal<never>
const field = () => createField(props({ id: "f", name: "n" }))

describe("each part's vocabulary", () => {
  it("names the field's states on every part of a control inside a Field", () => {
    const rating = createRating(props({ defaultValue: 2 }), { field: field() })
    const tags = createTagsInput(props({ defaultValue: ["a"] }), { field: field() })
    const files = createFileUpload(props(), { field: field() })
    const color = createColorPicker(props({ defaultValue: "#336699" }), { field: field() })
    const group = createCheckboxGroup(props(), { field: field() })
    const label = createLabel({ field: field() })
    const segmented = createSegmentedControl(props({ defaultValue: "a" }), { field: field() })
    const months = createMonthPicker(props({ id: "mp", defaultValue: "2026-03-01" }), {
      field: field(),
    })
    const years = createYearPicker(props({ id: "yp", defaultValue: "2026-01-01" }), {
      field: field(),
    })
    const parts: [Component, string, Part][] = [
      ["rating", "root", rating.root],
      ["rating", "item", rating.item(1)],
      ["tagsInput", "root", tags.root],
      ["tagsInput", "list", tags.list],
      ["tagsInput", "item", tags.item("a")],
      ["tagsInput", "itemText", tags.itemText("a")],
      ["tagsInput", "itemInput", tags.itemInput("a")],
      ["tagsInput", "itemRemove", tags.itemRemove("a")],
      ["tagsInput", "input", tags.input],
      ["tagsInput", "clear", tags.clear],
      ["fileUpload", "root", files.root],
      ["fileUpload", "dropzone", files.dropzone],
      ["fileUpload", "trigger", files.trigger],
      ["fileUpload", "list", files.list],
      ["fileUpload", "item", files.item("a")],
      ["fileUpload", "itemName", files.itemName("a")],
      ["fileUpload", "itemSize", files.itemSize("a")],
      ["fileUpload", "itemRemove", files.itemRemove("a")],
      ["fileUpload", "clear", files.clear],
      ["colorPicker", "root", color.root],
      ["colorPicker", "area", color.area],
      ["colorPicker", "areaThumb", color.areaThumb],
      ["colorPicker", "channelSlider", color.channelSlider("hue")],
      ["colorPicker", "channelSliderTrack", color.channelSliderTrack("hue")],
      ["colorPicker", "channelSliderThumb", color.channelSliderThumb("alpha")],
      ["colorPicker", "channelInput", color.channelInput("hex")],
      ["colorPicker", "swatch", color.swatch],
      ["colorPicker", "swatchTrigger", color.swatchTrigger("#ff0000")],
      ["colorPicker", "eyeDropperTrigger", color.eyeDropperTrigger],
      ["colorPicker", "valueText", color.valueText],
      ["colorPicker", "formatTrigger", color.formatTrigger],
      ["checkboxGroup", "root", group.root],
      ["yearPicker", "root", years.root],
      ["yearPicker", "heading", years.heading],
      ["yearPicker", "previous", years.previous],
      ["yearPicker", "next", years.next],
      ["yearPicker", "grid", years.grid],
      ["yearPicker", "cell", years.cell("2026-01-01")],
      ["yearPicker", "year", years.year("2026-01-01")],
      ["yearPicker", "input", years.input],
      ["label", "label", label.label],
      ["segmentedControl", "root", segmented.root],
      ["segmentedControl", "item", segmented.item("a")],
      ["segmentedControl", "indicator", segmented.indicator],
      ["monthPicker", "root", months.root],
      ["monthPicker", "heading", months.heading],
      ["monthPicker", "previous", months.previous],
      ["monthPicker", "next", months.next],
      ["monthPicker", "grid", months.grid],
      ["monthPicker", "cell", months.cell("2026-03-01")],
      ["monthPicker", "month", months.month("2026-03-01")],
      ["monthPicker", "input", months.input],
    ]
    expect(parts.flatMap((each) => unnamed(...each))).toEqual([])
  })

  it("names the two frames of an entrance and an exit on a part that comes and goes", () => {
    const menu = createMenu(props())
    const box = menu.checkboxItem(props())
    const radios = menu.radioGroup(props())
    const select = createSelect(props())
    const combobox = createCombobox(props())
    const parts: [Component, string, Part][] = [
      ["avatar", "image", createAvatar(props()).image],
      ["menu", "checkboxItemIndicator", box.indicator],
      ["menu", "radioItemIndicator", radios.indicator("a")],
      ["select", "itemIndicator", select.itemIndicator("a")],
      ["combobox", "itemIndicator", combobox.itemIndicator("a")],
    ]
    expect(parts.flatMap((each) => unnamed(...each))).toEqual([])
  })

  it("names what a box writes on its mark as well as on itself", () => {
    const box = createCheckbox(props({ parent: true }), { field: field() })
    expect([
      ...unnamed("checkbox", "root", box.root),
      ...unnamed("checkbox", "indicator", box.indicator),
    ]).toEqual([])
  })

  it("names the sheet's drag on the positioner of a list that can open as one", () => {
    const parts: [Component, string, Part][] = [
      ["select", "positioner", createSelect(props()).positioner],
      ["combobox", "positioner", createCombobox(props()).positioner],
    ]
    expect(parts.flatMap((each) => unnamed(...each))).toEqual([])
  })

  it("names what a sortable list writes on its list, its items and their handles", () => {
    const sortable = createSortableList(props())
    const item = sortable.item(() => ({ value: "a" }))
    const parts: [Component, string, Part][] = [
      ["sortableList", "list", sortable.list],
      ["sortableList", "item", item],
      ["sortableList", "handle", item.handle],
      ["sortableList", "status", sortable.status],
    ]
    expect(parts.flatMap((each) => unnamed(...each))).toEqual([])
  })
})
