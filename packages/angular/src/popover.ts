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
import type { PopoverOpenChangeReason } from "@kirana-ui/core/reasons"
import { createPopover } from "@kirana-ui/core/popover"
import type { Popover, PopoverActions } from "@kirana-ui/core/popover"

import {
  KpIds,
  KpPositioner,
  hostPart,
  inputsSignal,
  mounted,
  popupOf,
  presentWhile,
} from "./runtime"

/** `modal` as an attribute writes it: there or not, or `"trap-focus"`. */
const modalAttribute = (value: unknown): boolean | "trap-focus" =>
  value === "trap-focus" ? value : booleanAttribute(value)

@Directive({
  selector: "[kpPopover]",
  exportAs: "kpPopover",
  providers: [
    popupOf(
      () => KpPopover,
      (root) => root.controller.mounted
    ),
  ],
})
export class KpPopover implements OnInit {
  readonly open = model<boolean | undefined>(undefined)
  readonly defaultOpen = input(false, { transform: booleanAttribute })
  /**
   * What the page behind it may do while it is open. `false` (the default): everything.
   * `true`: nothing, the page is inert and does not scroll, and Tab stays inside the popover.
   * `"trap-focus"`: Tab stays inside the popover, and the page can still be pressed and
   * scrolled. A popover the pointer opened holds nothing until it is pressed. Read as it opens.
   */
  readonly modal = input<boolean | "trap-focus", unknown>(false, { transform: modalAttribute })
  /**
   * Where the popover puts its handle (`PopoverActions`): `current` holds it while the popover is
   * in the page, and is `null` once it is gone.
   */
  readonly actionsRef = input<{ current: PopoverActions | null }>()
  readonly kpId = input<string>()
  readonly openChanged = output<{
    open: boolean
    details: ChangeDetails<PopoverOpenChangeReason>
  }>()

  controller!: Popover
  private readonly generated = inject(KpIds).make()
  private readonly props = inputsSignal(this, () => ({
    id: this.kpId() ?? this.generated,
    open: this.open(),
    defaultOpen: this.defaultOpen(),
    modal: this.modal(),
    actionsRef: this.actionsRef(),
    onOpenChange: (open: boolean, details: ChangeDetails<PopoverOpenChangeReason>) => {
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
    this.controller = createPopover(this.props())
    this.mount(this.controller)
  }
}

@Directive({ selector: "[kpPopoverPortal]" })
export class KpPopoverPortal implements OnInit {
  private readonly root = inject(KpPopover)
  private readonly present = presentWhile({ portal: true })

  ngOnInit(): void {
    this.present(this.root.controller.mounted)
  }
}

@Directive({ selector: "[kpPopoverPositioner]" })
export class KpPopoverPositioner extends KpPositioner {
  private readonly root = inject(KpPopover)

  protected placed() {
    return this.root.controller
  }
}

function part(name: "backdrop" | "popup" | "arrow" | "title" | "description" | "close") {
  const root = inject(KpPopover)
  const put = hostPart()
  return () => put(root.controller[name])
}

@Directive({ selector: "[kpPopoverTrigger]" })
export class KpPopoverTrigger implements OnInit {
  /**
   * Whether the pointer resting on the trigger opens the popover too. A press and the keyboard
   * still open it. A press within half a second of the pointer opening it keeps it open, as
   * pressed open; a press later closes it. Default `false`.
   */
  readonly openOnHover = input(false, { transform: booleanAttribute })
  /** How long the pointer rests on the trigger before the popover opens, in milliseconds. Default 300. */
  readonly delay = input<number | undefined, unknown>(undefined, {
    transform: numberAttribute,
  })
  /** How long after the pointer leaves a popover it opened closes, in milliseconds. Default 0. */
  readonly closeDelay = input<number | undefined, unknown>(undefined, {
    transform: numberAttribute,
  })
  private readonly root = inject(KpPopover)
  private readonly put = hostPart()
  private readonly options = () =>
    defined({
      openOnHover: this.openOnHover(),
      delay: this.delay(),
      closeDelay: this.closeDelay(),
    })

  constructor() {
    effect(() => {
      const hovering = this.options()
      untracked(() => this.root.controller?.hovering.set(hovering))
    })
  }

  ngOnInit(): void {
    this.root.controller.hovering.set(untracked(this.options))
    this.put(this.root.controller.trigger)
  }
}

@Directive({ selector: "[kpPopoverBackdrop]" })
export class KpPopoverBackdrop implements OnInit {
  private readonly init = part("backdrop")

  ngOnInit(): void {
    this.init()
  }
}

@Directive({ selector: "[kpPopoverArrow]" })
export class KpPopoverArrow implements OnInit {
  private readonly init = part("arrow")

  ngOnInit(): void {
    this.init()
  }
}

@Directive({ selector: "[kpPopoverPopup]" })
export class KpPopoverPopup implements OnInit {
  private readonly init = part("popup")

  ngOnInit(): void {
    this.init()
  }
}

@Directive({ selector: "[kpPopoverTitle]" })
export class KpPopoverTitle implements OnInit {
  private readonly init = part("title")

  ngOnInit(): void {
    this.init()
  }
}

@Directive({ selector: "[kpPopoverDescription]" })
export class KpPopoverDescription implements OnInit {
  private readonly init = part("description")

  ngOnInit(): void {
    this.init()
  }
}

@Directive({ selector: "[kpPopoverClose]" })
export class KpPopoverClose implements OnInit {
  private readonly init = part("close")

  ngOnInit(): void {
    this.init()
  }
}
