import {
  DestroyRef,
  Directive,
  ElementRef,
  TemplateRef,
  ViewContainerRef,
  booleanAttribute,
  inject,
  input,
  model,
  output,
} from "@angular/core"
import type { EmbeddedViewRef, OnInit, SimpleChanges } from "@angular/core"
import { effect } from "@kirana-ui/core"
import type { ChangeDetails } from "@kirana-ui/core"
import type {
  MonthPickerValueChangeReason,
  MonthPickerYearChangeReason,
} from "@kirana-ui/core/reasons"
import { createMonthPicker } from "@kirana-ui/core/month-picker"
import type { CalendarProps } from "@kirana-ui/core/calendar"
import type {
  MonthPicker,
  MonthPickerMode,
  MonthPickerMonth,
  MonthPickerValue,
  MonthPickerValueOf,
} from "@kirana-ui/core/month-picker"

import { KP_DIRECTION } from "./direction-token"
import { KP_FIELD } from "./field-token"
import { KpIds, drawing, hostPart, inputsSignal, onServer, ownText } from "./runtime"

@Directive({ selector: "[kpMonthPicker]", exportAs: "kpMonthPicker" })
export class KpMonthPicker<Mode extends MonthPickerMode = MonthPickerMode> implements OnInit {
  /**
   * A month, as its first day; with `mode="range"` a first and a last: `[(value)]`. Typed by
   * `mode`.
   */
  readonly value = model<MonthPickerValueOf<Mode> | undefined>(undefined)
  readonly defaultValue = input<NoInfer<MonthPickerValueOf<Mode>>>()
  /** One month (the default), or a first and a last (`"range"`). */
  readonly mode = input<Mode>()
  /**
   * Needed: a month once chosen stays chosen, and in a field none chosen is invalid. Without
   * it, a second press on the chosen month empties the value.
   */
  readonly required = input(false, { transform: booleanAttribute })
  /** The first day of the year shown (any day of it): `[(year)]`. */
  readonly year = model<string | undefined>(undefined)
  /** The year it starts on, when the caller does not hold `year`. Read once. */
  readonly defaultYear = input<string>()
  readonly defaultFocusedValue = input<string>()
  /** The language and region its names and numbers follow. */
  readonly locale = input<string>()
  /** The calendar its years are laid out in, when it is not the Gregorian one. */
  readonly calendarSystem = input<CalendarProps["calendarSystem"]>()
  readonly min = input<string>()
  readonly max = input<string>()
  readonly isMonthUnavailable = input<(month: string) => boolean>()
  readonly disabled = input(false, { transform: booleanAttribute })
  readonly readOnly = input(false, { transform: booleanAttribute })
  /** How many months a row holds: 3 by default. */
  readonly columns = input<number>()
  /** The name its hidden input (`kpMonthPickerInput`) submits the value under. */
  readonly name = input<string>()
  /** The id of the form it belongs to, when it is not inside it. */
  readonly form = input<string>()
  readonly kpId = input<string>()
  readonly valueChanged = output<{
    value: MonthPickerValueOf<Mode>
    details: ChangeDetails<MonthPickerValueChangeReason>
  }>()
  /** Another year is about to be shown: its first day, and `details.cancel()`. */
  readonly yearChanged = output<{
    year: string
    details: ChangeDetails<MonthPickerYearChangeReason>
  }>()

  controller!: MonthPicker
  private readonly around = inject(KP_DIRECTION, { optional: true })
  private readonly field = inject(KP_FIELD, { optional: true })
  private readonly generated = inject(KpIds).make()
  private readonly put = hostPart()
  private readonly props = inputsSignal(this, () => ({
    id: this.kpId() ?? this.generated,
    // The core holds either mode's value; the caller's is its mode's.
    value: this.value() as MonthPickerValue | undefined,
    defaultValue: this.defaultValue() as MonthPickerValue | undefined,
    mode: this.mode(),
    required: this.required(),
    year: this.year(),
    defaultYear: this.defaultYear(),
    defaultFocusedValue: this.defaultFocusedValue(),
    locale: this.locale(),
    calendarSystem: this.calendarSystem(),
    min: this.min(),
    max: this.max(),
    isMonthUnavailable: this.isMonthUnavailable(),
    disabled: this.disabled(),
    readOnly: this.readOnly(),
    columns: this.columns(),
    name: this.name(),
    form: this.form(),
    onValueChange: (
      given: MonthPickerValue,
      details: ChangeDetails<MonthPickerValueChangeReason>
    ) => {
      const value = given as MonthPickerValueOf<Mode>
      this.valueChanged.emit({ value, details })
      // Written back only to a caller who holds it.
      if (!details.canceled && this.value() !== undefined) {
        this.value.set(value)
        this.props.sync()
      }
    },
    onYearChange: (year: string, details: ChangeDetails<MonthPickerYearChangeReason>) => {
      this.yearChanged.emit({ year, details })
      if (!details.canceled && this.year() !== undefined) {
        this.year.set(year)
        this.props.sync()
      }
    },
  }))

  ngOnChanges(changes: SimpleChanges): void {
    this.props.bound(changes)
  }

  ngOnInit(): void {
    this.controller = createMonthPicker(this.props(), {
      field: this.field?.controller,
      direction: this.around?.direction,
    })
    this.put(this.controller.root)
  }
}

function part(name: "previous" | "next" | "grid" | "input") {
  const root = inject(KpMonthPicker)
  const put = hostPart()
  return () => put(root.controller[name])
}

/**
 * Names the year shown, unless the element has content of its own: then that is what it says,
 * and the live region reads it as the year changes.
 */
@Directive({ selector: "[kpMonthPickerHeading]" })
export class KpMonthPickerHeading implements OnInit {
  private readonly root = inject(KpMonthPicker)
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement
  private readonly destroy = inject(DestroyRef)
  private readonly put = hostPart()
  private readonly server = onServer()

  ngOnInit(): void {
    const controller = this.root.controller
    this.put(controller.heading)
    const text = ownText(this.element, this.server)
    if (!text) return
    const title = controller.title
    text.data = title.peek()
    if (this.server) return
    this.destroy.onDestroy(
      effect(() => {
        text.data = title.get()
      })
    )
  }
}

@Directive({ selector: "[kpMonthPickerPrevious]" })
export class KpMonthPickerPrevious implements OnInit {
  private readonly init = part("previous")

  ngOnInit(): void {
    this.init()
  }
}

@Directive({ selector: "[kpMonthPickerNext]" })
export class KpMonthPickerNext implements OnInit {
  private readonly init = part("next")

  ngOnInit(): void {
    this.init()
  }
}

@Directive({ selector: "[kpMonthPickerGrid]" })
export class KpMonthPickerGrid implements OnInit {
  private readonly init = part("grid")

  ngOnInit(): void {
    this.init()
  }
}

/** `<tr *kpMonthPickerRows="let row">`: once for each row of the year shown. */
@Directive({ selector: "[kpMonthPickerRows]" })
export class KpMonthPickerRows implements OnInit {
  private readonly root = inject(KpMonthPicker)
  private readonly template =
    inject<TemplateRef<{ $implicit: readonly MonthPickerMonth[] }>>(TemplateRef)
  private readonly container = inject(ViewContainerRef)
  private readonly destroy = inject(DestroyRef)
  private readonly server = onServer()
  private readonly views = new Map<
    string,
    EmbeddedViewRef<{ $implicit: readonly MonthPickerMonth[] }>
  >()

  ngOnInit(): void {
    // Kept by its first month: a row that stays keeps its elements, and focus with them.
    const draw = (rows: readonly (readonly MonthPickerMonth[])[]) => {
      const keys = new Set(rows.map((row) => row[0]!.month))
      for (const [key, view] of this.views) {
        if (keys.has(key)) continue
        view.destroy()
        this.views.delete(key)
      }
      rows.forEach((row, at) => {
        const key = row[0]!.month
        let view = this.views.get(key)
        if (!view) {
          view = this.container.createEmbeddedView(this.template, { $implicit: row }, at)
          this.views.set(key, view)
        } else {
          view.context.$implicit = row
          if (this.container.indexOf(view) !== at) this.container.move(view, at)
          view.markForCheck()
        }
        view.detectChanges()
      })
    }
    const rows = this.root.controller.rows
    if (this.server) return draw(rows.peek())
    this.destroy.onDestroy(
      effect(() => {
        const now = rows.get()
        drawing(() => draw(now))
      })
    )
  }

  static ngTemplateContextGuard(
    _directive: KpMonthPickerRows,
    _context: unknown
  ): _context is { $implicit: readonly MonthPickerMonth[] } {
    return true
  }
}

@Directive({ selector: "[kpMonthPickerCell]" })
export class KpMonthPickerCell implements OnInit {
  /** The month it holds, as its first day: as `*kpMonthPickerRows` gave it. A `kpMonthPickerMonth` inside takes it too. */
  readonly month = input.required<string>()
  private readonly root = inject(KpMonthPicker)
  private readonly put = hostPart()

  ngOnInit(): void {
    this.put(this.root.controller.cell(this.month()))
  }
}

@Directive({ selector: "[kpMonthPickerMonth]" })
export class KpMonthPickerMonth implements OnInit {
  /** The month it is the button of, as its first day. Left out, its `kpMonthPickerCell`'s. */
  readonly month = input<string>()
  private readonly root = inject(KpMonthPicker)
  private readonly cell = inject(KpMonthPickerCell, { optional: true })
  private readonly put = hostPart()

  ngOnInit(): void {
    const month = this.month() ?? this.cell?.month()
    if (month === undefined)
      throw new Error("kpMonthPickerMonth needs a [month] or a kpMonthPickerCell around it")
    this.put(this.root.controller.month(month))
  }
}

/** `<input kpMonthPickerInput>`: the hidden input the value is submitted by, with a `name`. */
@Directive({ selector: "input[kpMonthPickerInput]" })
export class KpMonthPickerInput implements OnInit {
  private readonly init = part("input")

  ngOnInit(): void {
    this.init()
  }
}
