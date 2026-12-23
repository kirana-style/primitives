import {
  Directive,
  booleanAttribute,
  effect,
  inject,
  input,
  model,
  numberAttribute,
  output,
  untracked,
} from "@angular/core"
import type { OnInit, SimpleChanges } from "@angular/core"
import { defined } from "@kirana-ui/core"
import type { ChangeDetails } from "@kirana-ui/core"
import type { TooltipOpenChangeReason } from "@kirana-ui/core/reasons"
import { createTooltip } from "@kirana-ui/core/tooltip"
import type { HoverPopup, HoverPopupActions } from "@kirana-ui/core/tooltip"

import {
  KpIds,
  KpPositioner,
  hostPart,
  inputsSignal,
  mounted,
  popupOf,
  presentWhile,
} from "./runtime"

/** On any element, or on `<ng-container>` to draw none. */
@Directive({
  selector: "[kpTooltip]",
  exportAs: "kpTooltip",
  providers: [
    popupOf(
      () => KpTooltip,
      (root) => root.controller.mounted
    ),
  ],
})
export class KpTooltip implements OnInit {
  readonly open = model<boolean | undefined>(undefined)
  readonly defaultOpen = input(false, { transform: booleanAttribute })
  readonly delay = input<number | undefined, unknown>(undefined, { transform: numberAttribute })
  readonly closeDelay = input<number | undefined, unknown>(undefined, {
    transform: numberAttribute,
  })
  readonly disabled = input(false, { transform: booleanAttribute })
  /**
   * Where the tooltip puts its handle (`HoverPopupActions`): `current` holds it while the
   * tooltip is in the page, and is `null` once it is gone.
   */
  readonly actionsRef = input<{ current: HoverPopupActions | null }>()
  readonly kpId = input<string>()
  /** The change with why it happened; `details.cancel()` keeps the value. */
  readonly openChanged = output<{
    open: boolean
    details: ChangeDetails<TooltipOpenChangeReason>
  }>()

  controller!: HoverPopup
  private readonly generated = inject(KpIds).make()
  private readonly props = inputsSignal(this, () => ({
    id: this.kpId() ?? this.generated,
    open: this.open(),
    defaultOpen: this.defaultOpen(),
    delay: this.delay(),
    closeDelay: this.closeDelay(),
    disabled: this.disabled(),
    actionsRef: this.actionsRef(),
    onOpenChange: (open: boolean, details: ChangeDetails<TooltipOpenChangeReason>) => {
      this.openChanged.emit({ open, details })
      if (!details.canceled) {
        this.open.set(open)
        this.props.sync()
      }
    },
  }))
  private readonly mount = mounted()

  ngOnChanges(changes: SimpleChanges): void {
    this.props.bound(changes)
  }

  ngOnInit(): void {
    this.controller = createTooltip(this.props())
    this.mount(this.controller)
  }
}

@Directive({ selector: "[kpTooltipPortal]" })
export class KpTooltipPortal implements OnInit {
  private readonly root = inject(KpTooltip)
  private readonly present = presentWhile({ portal: true })

  ngOnInit(): void {
    this.present(this.root.controller.mounted)
  }
}

@Directive({ selector: "[kpTooltipPositioner]" })
export class KpTooltipPositioner extends KpPositioner {
  private readonly root = inject(KpTooltip)

  protected placed() {
    return this.root.controller
  }
}

function part(name: "popup" | "arrow") {
  const root = inject(KpTooltip)
  const put = hostPart()
  return () => put(root.controller[name])
}

@Directive({ selector: "[kpTooltipTrigger]" })
export class KpTooltipTrigger implements OnInit {
  /**
   * How long the pointer rests on this trigger before the tooltip opens, in milliseconds: its
   * own wait, which comes before the root's.
   */
  readonly delay = input<number | undefined, unknown>(undefined, {
    transform: numberAttribute,
  })
  /**
   * How long after the pointer leaves this trigger the tooltip closes, in milliseconds: its own
   * wait, which comes before the root's.
   */
  readonly closeDelay = input<number | undefined, unknown>(undefined, {
    transform: numberAttribute,
  })
  private readonly root = inject(KpTooltip)
  private readonly put = hostPart()

  constructor() {
    effect(() => {
      const timing = defined({ delay: this.delay(), closeDelay: this.closeDelay() })
      untracked(() => this.root.controller?.timing.set(timing))
    })
  }

  ngOnInit(): void {
    this.root.controller.timing.set(defined({ delay: this.delay(), closeDelay: this.closeDelay() }))
    this.put(this.root.controller.trigger)
  }
}

@Directive({ selector: "[kpTooltipPopup]" })
export class KpTooltipPopup implements OnInit {
  private readonly init = part("popup")

  ngOnInit(): void {
    this.init()
  }
}

@Directive({ selector: "[kpTooltipArrow]" })
export class KpTooltipArrow implements OnInit {
  private readonly init = part("arrow")

  ngOnInit(): void {
    this.init()
  }
}
