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
  YearPickerPageChangeReason,
  YearPickerValueChangeReason,
} from "@kirana-ui/core/reasons"
import { createYearPicker } from "@kirana-ui/core/year-picker"
import type { CalendarProps } from "@kirana-ui/core/calendar"
import type {
  YearPicker,
  YearPickerMode,
  YearPickerYear,
  YearPickerValue,
  YearPickerValueOf,
} from "@kirana-ui/core/year-picker"

import { KP_DIRECTION } from "./direction-token"
import { KP_FIELD } from "./field-token"
import { KpIds, drawing, hostPart, inputsSignal, onServer, ownText } from "./runtime"

@Directive({ selector: "[kpYearPicker]", exportAs: "kpYearPicker" })
export class KpYearPicker<Mode extends YearPickerMode = YearPickerMode> implements OnInit {
  /**
   * A year, as its first day; with `mode="range"` a first and a last: `[(value)]`. Typed by
   * `mode`.
   */
  readonly value = model<YearPickerValueOf<Mode> | undefined>(undefined)
  readonly defaultValue = input<NoInfer<YearPickerValueOf<Mode>>>()
  /** One year (the default), or a first and a last (`"range"`). */
  readonly mode = input<Mode>()
  /**
   * Needed: a year once chosen stays chosen, and in a field none chosen is invalid. Without
   * it, a second press on the chosen year empties the value.
   */
  readonly required = input(false, { transform: booleanAttribute })
  /** How many years a page holds: 12 by default. */
  readonly yearsPerPage = input<number>()
  /** The first day of the page's first year (any day of it): `[(page)]`. */
  readonly page = model<string | undefined>(undefined)
  /** The page it starts on, when the caller does not hold `page`: any day of its first year. */
  readonly defaultPage = input<string>()
  readonly defaultFocusedValue = input<string>()
  /** The language and region its numbers follow. */
  readonly locale = input<string>()
  /** The calendar its years are counted in, when it is not the Gregorian one. */
  readonly calendarSystem = input<CalendarProps["calendarSystem"]>()
  readonly min = input<string>()
  readonly max = input<string>()
  readonly isYearUnavailable = input<(year: string) => boolean>()
  readonly disabled = input(false, { transform: booleanAttribute })
  readonly readOnly = input(false, { transform: booleanAttribute })
  /** How many years a row holds: 3 by default. */
  readonly columns = input<number>()
  /** The name its hidden input (`kpYearPickerInput`) submits the value under. */
  readonly name = input<string>()
  /** The id of the form it belongs to, when it is not inside it. */
  readonly form = input<string>()
  readonly kpId = input<string>()
  readonly valueChanged = output<{
    value: YearPickerValueOf<Mode>
    details: ChangeDetails<YearPickerValueChangeReason>
  }>()
  /** Another page is about to be shown: its first year's first day, and `details.cancel()`. */
  readonly pageChanged = output<{
    page: string
    details: ChangeDetails<YearPickerPageChangeReason>
  }>()

  controller!: YearPicker
  private readonly around = inject(KP_DIRECTION, { optional: true })
  private readonly field = inject(KP_FIELD, { optional: true })
  private readonly generated = inject(KpIds).make()
  private readonly put = hostPart()
  private readonly props = inputsSignal(this, () => ({
    id: this.kpId() ?? this.generated,
    // The core holds either mode's value; the caller's is its mode's.
    value: this.value() as YearPickerValue | undefined,
    defaultValue: this.defaultValue() as YearPickerValue | undefined,
    mode: this.mode(),
    required: this.required(),
    yearsPerPage: this.yearsPerPage(),
    page: this.page(),
    defaultPage: this.defaultPage(),
    defaultFocusedValue: this.defaultFocusedValue(),
    locale: this.locale(),
    calendarSystem: this.calendarSystem(),
    min: this.min(),
    max: this.max(),
    isYearUnavailable: this.isYearUnavailable(),
    disabled: this.disabled(),
    readOnly: this.readOnly(),
    columns: this.columns(),
    name: this.name(),
    form: this.form(),
    onValueChange: (
      given: YearPickerValue,
      details: ChangeDetails<YearPickerValueChangeReason>
    ) => {
      const value = given as YearPickerValueOf<Mode>
      this.valueChanged.emit({ value, details })
      // Written back only to a caller who holds it.
      if (!details.canceled && this.value() !== undefined) {
        this.value.set(value)
        this.props.sync()
      }
    },
    onPageChange: (page: string, details: ChangeDetails<YearPickerPageChangeReason>) => {
      this.pageChanged.emit({ page, details })
      if (!details.canceled && this.page() !== undefined) {
        this.page.set(page)
        this.props.sync()
      }
    },
  }))

  ngOnChanges(changes: SimpleChanges): void {
    this.props.bound(changes)
  }

  ngOnInit(): void {
    this.controller = createYearPicker(this.props(), {
      field: this.field?.controller,
      direction: this.around?.direction,
    })
    this.put(this.controller.root)
  }
}

function part(name: "previous" | "next" | "grid" | "input") {
  const root = inject(KpYearPicker)
  const put = hostPart()
  return () => put(root.controller[name])
}

/**
 * Names the years of the page shown, unless the element has content of its own: then that is what it says,
 * and the live region reads it as the page changes.
 */
@Directive({ selector: "[kpYearPickerHeading]" })
export class KpYearPickerHeading implements OnInit {
  private readonly root = inject(KpYearPicker)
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

@Directive({ selector: "[kpYearPickerPrevious]" })
export class KpYearPickerPrevious implements OnInit {
  private readonly init = part("previous")

  ngOnInit(): void {
    this.init()
  }
}

@Directive({ selector: "[kpYearPickerNext]" })
export class KpYearPickerNext implements OnInit {
  private readonly init = part("next")

  ngOnInit(): void {
    this.init()
  }
}

@Directive({ selector: "[kpYearPickerGrid]" })
export class KpYearPickerGrid implements OnInit {
  private readonly init = part("grid")

  ngOnInit(): void {
    this.init()
  }
}

/** `<tr *kpYearPickerRows="let row">`: once for each row of the page shown. */
@Directive({ selector: "[kpYearPickerRows]" })
export class KpYearPickerRows implements OnInit {
  private readonly root = inject(KpYearPicker)
  private readonly template =
    inject<TemplateRef<{ $implicit: readonly YearPickerYear[] }>>(TemplateRef)
  private readonly container = inject(ViewContainerRef)
  private readonly destroy = inject(DestroyRef)
  private readonly server = onServer()
  private readonly views = new Map<
    string,
    EmbeddedViewRef<{ $implicit: readonly YearPickerYear[] }>
  >()

  ngOnInit(): void {
    // Kept by its first year: a row that stays keeps its elements, and focus with them.
    const draw = (rows: readonly (readonly YearPickerYear[])[]) => {
      const keys = new Set(rows.map((row) => row[0]!.year))
      for (const [key, view] of this.views) {
        if (keys.has(key)) continue
        view.destroy()
        this.views.delete(key)
      }
      rows.forEach((row, at) => {
        const key = row[0]!.year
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
    _directive: KpYearPickerRows,
    _context: unknown
  ): _context is { $implicit: readonly YearPickerYear[] } {
    return true
  }
}

@Directive({ selector: "[kpYearPickerCell]" })
export class KpYearPickerCell implements OnInit {
  /** The year it holds, as its first day: as `*kpYearPickerRows` gave it. A `kpYearPickerYear` inside takes it too. */
  readonly year = input.required<string>()
  private readonly root = inject(KpYearPicker)
  private readonly put = hostPart()

  ngOnInit(): void {
    this.put(this.root.controller.cell(this.year()))
  }
}

@Directive({ selector: "[kpYearPickerYear]" })
export class KpYearPickerYear implements OnInit {
  /** The year it is the button of, as its first day. Left out, its `kpYearPickerCell`'s. */
  readonly year = input<string>()
  private readonly root = inject(KpYearPicker)
  private readonly cell = inject(KpYearPickerCell, { optional: true })
  private readonly put = hostPart()

  ngOnInit(): void {
    const year = this.year() ?? this.cell?.year()
    if (year === undefined)
      throw new Error("kpYearPickerYear needs a [year] or a kpYearPickerCell around it")
    this.put(this.root.controller.year(year))
  }
}

/** `<input kpYearPickerInput>`: the hidden input the value is submitted by, with a `name`. */
@Directive({ selector: "input[kpYearPickerInput]" })
export class KpYearPickerInput implements OnInit {
  private readonly init = part("input")

  ngOnInit(): void {
    this.init()
  }
}
