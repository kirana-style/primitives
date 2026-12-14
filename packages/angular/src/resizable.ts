import { Directive, booleanAttribute, inject, input, numberAttribute, output } from "@angular/core"
import type { OnInit, SimpleChanges } from "@angular/core"
import { defined } from "@kirana-ui/core"
import type { ChangeDetails, ChangeNotice, Orientation } from "@kirana-ui/core"
import type {
  ResizableLayoutChangeReason,
  ResizablePanelResizeReason,
  ResizableSizesChangeReason,
} from "@kirana-ui/core/reasons"
import { createResizable } from "@kirana-ui/core/resizable"
import type {
  Resizable,
  ResizableActions,
  ResizableLayout,
  ResizableSize,
} from "@kirana-ui/core/resizable"

import { KP_DIRECTION } from "./direction-token"
import { KpIds, hostPart, inputsSignal } from "./runtime"

/** A size from a template: a number, or a string with a unit; `"25"` is the number 25. */
const sizeAttribute = (value: unknown): ResizableSize | undefined => {
  if (value === undefined || value === null || value === "") return undefined
  if (typeof value === "number") return value
  const text = String(value).trim()
  return /^-?\d*\.?\d+$/.test(text) ? Number(text) : (text as ResizableSize)
}

/**
 * `<div kpResizableGroup #group="kpResizableGroup">`. Its actions are a caller's through
 * `[actionsRef]` (`{ current: null }`, then `actions.current?.collapse(id)`), or the
 * `controller` itself: `group.controller.collapse(id)`.
 */
@Directive({ selector: "[kpResizableGroup]", exportAs: "kpResizableGroup" })
export class KpResizableGroup implements OnInit {
  readonly orientation = input<Orientation>()
  /**
   * The panels' sizes to begin with, by each panel's `kpId` (what `(layoutChanged)` was told,
   * kept and given back). It wins over a panel's own `defaultSize`. Read once; a panel added
   * later that it names begins at its size too.
   */
  readonly defaultLayout = input<Readonly<Record<string, ResizableSize>>>()
  /**
   * An object whose `current` is given the group's actions (`collapse`, `expand`, `resize`,
   * `isCollapsed`, `getLayout`, `setLayout`, with `state()` and `subscribe(listener)`) while the
   * group is in the page, and `null` after.
   */
  readonly actionsRef = input<{ current: ResizableActions | null }>()
  readonly keyboardStep = input<number | undefined, unknown>(undefined, {
    transform: numberAttribute,
  })
  readonly disabled = input(false, { transform: booleanAttribute })
  readonly kpId = input<string>()
  /**
   * Each panel's share as the panels are about to be resized, with why; `details.cancel()` keeps
   * them as they were.
   */
  readonly sizesChanged = output<{
    sizes: number[]
    details: ChangeDetails<ResizableSizesChangeReason>
  }>()
  /**
   * Each share by its panel's `kpId`, after `(sizesChanged)`, as the panels are about to be
   * resized, with why; `details.cancel()` keeps them as they were.
   */
  readonly layoutChanged = output<{
    layout: ResizableLayout
    details: ChangeDetails<ResizableLayoutChangeReason>
  }>()

  controller!: Resizable
  private readonly around = inject(KP_DIRECTION, { optional: true })
  private readonly generated = inject(KpIds).make()
  private readonly put = hostPart()
  private readonly props = inputsSignal(this, () => ({
    id: this.kpId() ?? this.generated,
    orientation: this.orientation(),
    defaultLayout: this.defaultLayout(),
    actionsRef: this.actionsRef(),
    keyboardStep: this.keyboardStep(),
    disabled: this.disabled(),
    onSizesChange: (sizes: number[], details: ChangeDetails<ResizableSizesChangeReason>) =>
      this.sizesChanged.emit({ sizes, details }),
    onLayoutChange: (
      layout: ResizableLayout,
      details: ChangeDetails<ResizableLayoutChangeReason>
    ) => this.layoutChanged.emit({ layout, details }),
  }))

  ngOnChanges(changes: SimpleChanges): void {
    this.props.bound(changes)
  }

  ngOnInit(): void {
    this.controller = createResizable(this.props(), { direction: this.around?.direction })
    this.put(this.controller.group)
  }
}

@Directive({ selector: "[kpResizablePanel]" })
export class KpResizablePanel implements OnInit {
  /** What the group's layout, its `layoutChanged` and its actions know it by; its element's `id` too. */
  readonly kpId = input<string>()
  readonly defaultSize = input<ResizableSize | undefined, unknown>(undefined, {
    transform: sizeAttribute,
  })
  readonly minSize = input<ResizableSize | undefined, unknown>(undefined, {
    transform: sizeAttribute,
  })
  readonly maxSize = input<ResizableSize | undefined, unknown>(undefined, {
    transform: sizeAttribute,
  })
  readonly collapsible = input(false, { transform: booleanAttribute })
  readonly collapsedSize = input<ResizableSize | undefined, unknown>(undefined, {
    transform: sizeAttribute,
  })
  /** Its share once it has changed, in hundredths of the group, with why. */
  readonly resized = output<{ size: number; details: ChangeNotice<ResizablePanelResizeReason> }>()
  private readonly root = inject(KpResizableGroup)
  private readonly put = hostPart()
  private readonly options = inputsSignal(this, () => ({
    id: this.kpId(),
    defaultSize: this.defaultSize(),
    minSize: this.minSize(),
    maxSize: this.maxSize(),
    collapsible: this.collapsible(),
    collapsedSize: this.collapsedSize(),
    onResize: (size: number, details: ChangeNotice<ResizablePanelResizeReason>) =>
      this.resized.emit({ size, details }),
  }))

  ngOnChanges(changes: SimpleChanges): void {
    this.options.bound(changes)
  }

  ngOnInit(): void {
    const options = this.options()
    this.put(this.root.controller.panel(() => defined(options.get())))
  }
}

@Directive({ selector: "[kpResizableHandle]" })
export class KpResizableHandle implements OnInit {
  readonly disabled = input(false, { transform: booleanAttribute })
  private readonly root = inject(KpResizableGroup)
  private readonly put = hostPart()
  private readonly options = inputsSignal(this, () => ({ disabled: this.disabled() }))

  ngOnChanges(changes: SimpleChanges): void {
    this.options.bound(changes)
  }

  ngOnInit(): void {
    const options = this.options()
    this.put(this.root.controller.handle(() => defined(options.get())))
  }
}
