import type {
  SegmentedControlItemOptions,
  SegmentedControlProps,
} from "@kirana-ui/core/segmented-control"

import type { Controlled, HeldInput, PartAttributes, StateFor } from "../types.ts"

/** `Value` is what an item's `value` is: read from `value`, `defaultValue` or `onValueChange`. */
export type RootProps<Value = unknown> = PartAttributes<
  "div",
  StateFor<"segmentedControl", "root">,
  Controlled<SegmentedControlProps<Value>>
>

/** One choice. With `child`, the snippet is also given `input`, the item's native input. */
export type ItemProps = PartAttributes<
  "span",
  StateFor<"segmentedControl", "item">,
  SegmentedControlItemOptions & { value: unknown },
  HeldInput
>

export type IndicatorProps = PartAttributes<"span", StateFor<"segmentedControl", "indicator">>
