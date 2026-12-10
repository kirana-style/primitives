import { Directive, booleanAttribute, inject, input, model, output } from "@angular/core"
import type { OnInit, SimpleChanges } from "@angular/core"
import type { ChangeDetails } from "@kirana-ui/core"
import type { SwitchCheckedChangeReason } from "@kirana-ui/core/reasons"
import { createSwitch } from "@kirana-ui/core/switch"
import type { Switch } from "@kirana-ui/core/switch"

import { KP_FIELD } from "./field-token"
import { KpIds, hostPart, innerPart, inputsSignal, mounted } from "./runtime"

/** On the box's element. It draws the hidden native input inside it, which a form and a label reach. */
@Directive({ selector: "[kpSwitch]", exportAs: "kpSwitch" })
export class KpSwitch implements OnInit {
  readonly checked = model<boolean | undefined>(undefined)
  readonly defaultChecked = input(false, { transform: booleanAttribute })
  readonly disabled = input(false, { transform: booleanAttribute })
  readonly readOnly = input(false, { transform: booleanAttribute })
  readonly required = input(false, { transform: booleanAttribute })
  readonly name = input<string>()
  /** The id of the form the control belongs to, when it is not inside it. */
  readonly form = input<string>()
  readonly value = input<string>()
  /** The id of the switch's hidden native checkbox, not of the switch: a `<label for>` names it. Inside a `Field`, that input takes the field's id instead. */
  readonly kpId = input<string>()
  /** The change with why it happened; `details.cancel()` keeps the value. */
  readonly checkedChanged = output<{
    checked: boolean
    details: ChangeDetails<SwitchCheckedChangeReason>
  }>()

  controller!: Switch
  private readonly field = inject(KP_FIELD, { optional: true })
  private readonly generated = inject(KpIds).make()
  private readonly props = inputsSignal(this, () => ({
    id: this.kpId() ?? this.generated,
    checked: this.checked(),
    defaultChecked: this.defaultChecked(),
    disabled: this.disabled(),
    readOnly: this.readOnly(),
    required: this.required(),
    name: this.name(),
    form: this.form(),
    value: this.value(),
    onCheckedChange: (checked: boolean, details: ChangeDetails<SwitchCheckedChangeReason>) => {
      this.checkedChanged.emit({ checked, details })
      if (!details.canceled) {
        this.checked.set(checked)
        this.props.sync()
      }
    },
  }))
  private readonly part = hostPart()
  private readonly inner = innerPart("input")
  private readonly mount = mounted()

  ngOnChanges(changes: SimpleChanges): void {
    this.props.bound(changes)
  }

  ngOnInit(): void {
    this.controller = createSwitch(this.props(), { field: this.field?.controller })
    this.part(this.controller.root)
    this.inner(this.controller.input)
    this.mount(this.controller)
  }
}

@Directive({ selector: "[kpSwitchThumb]" })
export class KpSwitchThumb implements OnInit {
  private readonly root = inject(KpSwitch)
  private readonly part = hostPart()

  ngOnInit(): void {
    this.part(this.root.controller.thumb)
  }
}
