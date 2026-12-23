import { Directive, booleanAttribute, inject, input, model, output } from "@angular/core"
import type { OnInit, SimpleChanges } from "@angular/core"
import { computed, defined } from "@kirana-ui/core"
import type { ChangeDetails, Orientation } from "@kirana-ui/core"
import type { SegmentedControlValueChangeReason } from "@kirana-ui/core/reasons"
import { createSegmentedControl } from "@kirana-ui/core/segmented-control"
import type { SegmentedControl } from "@kirana-ui/core/segmented-control"

import { KP_DIRECTION } from "./direction-token"
import { KP_FIELD } from "./field-token"
import {
  KpIds,
  hostPart,
  innerPart,
  inputsSignal,
  mounted,
  optionalBoolean,
  remade,
} from "./runtime"

@Directive({ selector: "[kpSegmentedControl]", exportAs: "kpSegmentedControl" })
export class KpSegmentedControl<Value = unknown> implements OnInit {
  readonly value = model<Value | null | undefined>(undefined)
  readonly defaultValue = input<NoInfer<Value> | null>(null)
  readonly disabled = input(false, { transform: booleanAttribute })
  readonly readOnly = input(false, { transform: booleanAttribute })
  readonly required = input(false, { transform: booleanAttribute })
  readonly name = input<string>()
  /** The id of the form the control belongs to, when it is not inside it. */
  readonly form = input<string>()
  /** Whether the items are laid out across (the default) or down. */
  readonly orientation = input<Orientation>()
  /** Whether the arrows go round from the last item to the first. Default: they do. */
  readonly loopFocus = input<boolean | undefined, unknown>(undefined, {
    transform: optionalBoolean,
  })
  readonly kpId = input<string>()
  /** The change with why it happened; `details.cancel()` keeps the value. */
  readonly valueChanged = output<{
    value: Value | null
    details: ChangeDetails<SegmentedControlValueChangeReason>
  }>()

  controller!: SegmentedControl<Value>
  private readonly around = inject(KP_DIRECTION, { optional: true })
  private readonly field = inject(KP_FIELD, { optional: true })
  private readonly generated = inject(KpIds).make()
  private readonly props = inputsSignal(this, () => ({
    id: this.kpId() ?? this.generated,
    value: this.value(),
    defaultValue: this.defaultValue(),
    disabled: this.disabled(),
    readOnly: this.readOnly(),
    required: this.required(),
    name: this.name(),
    form: this.form(),
    orientation: this.orientation(),
    loopFocus: this.loopFocus(),
    onValueChange: (
      value: Value | null,
      details: ChangeDetails<SegmentedControlValueChangeReason>
    ) => {
      this.valueChanged.emit({ value, details })
      if (!details.canceled) {
        this.value.set(value)
        this.props.sync()
      }
    },
  }))
  private readonly part = hostPart()
  private readonly mount = mounted()

  ngOnChanges(changes: SimpleChanges): void {
    this.props.bound(changes)
  }

  ngOnInit(): void {
    this.controller = createSegmentedControl(this.props(), {
      field: this.field?.controller,
      direction: this.around?.direction,
    })
    this.part(this.controller.root)
    this.mount(this.controller)
  }
}

/** On an item's element. It draws the hidden native radio inside it, which a form and a label reach. */
@Directive({ selector: "[kpSegmentedControlItem]" })
export class KpSegmentedControlItem implements OnInit {
  readonly value = input.required<unknown>()
  readonly disabled = input(false, { transform: booleanAttribute })
  /** The id of the item's native radio, unique in the page: a `<label for>` names it. */
  readonly kpId = input<string>()
  private readonly control = inject(KpSegmentedControl)
  private readonly part = hostPart()
  private readonly inner = innerPart("input")
  private readonly options = inputsSignal(this, () => ({
    disabled: this.disabled(),
    id: this.kpId(),
  }))

  ngOnChanges(changes: SimpleChanges): void {
    this.options.bound(changes)
  }

  // Made again for another value: a page that keeps its items by place gives one another.
  private readonly made = remade(this.value, (value) => {
    const options = this.options()
    const read = () => defined(options.get())
    return {
      item: this.control.controller.item(value, read),
      input: this.control.controller.itemInput(value, read),
    }
  })

  ngOnInit(): void {
    const { made } = this
    this.part(computed(() => made.get().item))
    this.inner(computed(() => made.get().input))
  }
}

/** The mark behind the chosen item, inside the root: it carries that item's place and size. */
@Directive({ selector: "[kpSegmentedControlIndicator]" })
export class KpSegmentedControlIndicator implements OnInit {
  private readonly control = inject(KpSegmentedControl)
  private readonly part = hostPart()

  ngOnInit(): void {
    this.part(this.control.controller.indicator)
  }
}
