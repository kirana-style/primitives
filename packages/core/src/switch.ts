import { createChecked } from "./checked.ts"
import type { CheckedProps } from "./checked.ts"
import type { Field } from "./field.ts"
import type { ChangeDetails, Part } from "./part.ts"
import type { SwitchCheckedChangeReason } from "./reasons.ts"
import { computed } from "./reactivity.ts"
import type { ReadonlySignal } from "./reactivity.ts"

/** A switch's props are a checkbox's, its callback named for it. */
export type SwitchProps = Omit<CheckedProps, "onCheckedChange"> & {
  /** Heard as it is about to be turned on or off: `details.cancel()` keeps it as it was. */
  onCheckedChange?:
    | ((checked: boolean, details: ChangeDetails<SwitchCheckedChangeReason>) => void)
    | undefined
}

export interface Switch {
  readonly checked: ReadonlySignal<boolean>
  setChecked(checked: boolean, details: ChangeDetails): void
  mount(): () => void
  readonly root: Part
  readonly input: Part
  readonly thumb: Part
}

/**
 * A setting that is on or off (`role="switch"`): a track and the thumb that moves along it. It
 * holds a native checkbox, hidden, which a form submits and a label reaches.
 */
export function createSwitch(
  props: ReadonlySignal<SwitchProps>,
  around: { field?: Field | undefined } = {}
): Switch {
  const made = createChecked(props, "switch", undefined, around.field)
  return {
    checked: made.checked,
    setChecked: made.setChecked,
    mount: () => () => {},
    root: made.root,
    input: made.input,
    thumb: { props: computed(() => made.state()), attach: () => () => {} },
  }
}
