import {
  Directive,
  booleanAttribute,
  forwardRef,
  inject,
  input,
  isDevMode,
  model,
  output,
} from "@angular/core"
import type { OnInit, SimpleChanges } from "@angular/core"
import type { ChangeDetails } from "@kirana-ui/core"
import type {
  AlertDialogOpenChangeReason,
  DialogOpenChangeReason,
  DrawerOpenChangeReason,
  DrawerSnapPointChangeReason,
} from "@kirana-ui/core/reasons"
import { createAlertDialog } from "@kirana-ui/core/alert-dialog"
import { createDialog } from "@kirana-ui/core/dialog"
import { createDrawer } from "@kirana-ui/core/drawer"
import type { DrawerSide, DrawerSnapPoint } from "@kirana-ui/core/drawer"
import type { Dialog, DialogActions } from "@kirana-ui/core/dialog"

import { KP_DIRECTION } from "./direction-token"
import {
  KpIds,
  hostPart,
  inputsSignal,
  mounted,
  optionalBoolean,
  popupOf,
  presentWhile,
} from "./runtime"

/** What only a drawer reads: on a dialog these inputs do nothing. */
const DRAWER_ONLY = ["swipeDirection", "snapPoints", "snapPoint", "defaultSnapPoint"] as const

/**
 * Says, in development, that a dialog was given a drawer's inputs: one directive is the root of
 * both, so Angular's compiler takes them on either, and a drawer whose `kpDrawer` was forgotten
 * is a plain dialog.
 */
function sayDrawerOnly(given: { [name in (typeof DRAWER_ONLY)[number]]?: unknown }): void {
  const idle = DRAWER_ONLY.filter((name) => given[name] !== undefined)
  if (idle.length === 0) return
  console.warn(
    `Kirana Primitives: ${idle.map((name) => `\`${name}\``).join(", ")} given to a dialog that is not a drawer, where nothing reads it. For a drawer write \`kpDrawer\` in place of \`kpDialog\`, or give it from the directive that hosts it: \`hostInputs(KpDialog, { kpDrawer: () => true })\`.`
  )
}

/**
 * On any element, or on `<ng-container>` to draw none. `kpDrawer` in place of `kpDialog` is a
 * dialog that comes from an edge and is dragged back to it (`swipeDirection`): its parts are a
 * dialog's (`kpDialogPopup` …). A design system's directive that hosts `KpDialog` makes it a
 * drawer with `hostInputs(KpDialog, { kpDrawer: () => true })`. A drawer's inputs on a dialog
 * do nothing, and the console says so in development. An alert dialog has a root of its own,
 * `kpAlertDialog`.
 */
@Directive({
  selector: "[kpDialog],[kpDrawer]",
  exportAs: "kpDialog",
  providers: [
    popupOf(
      () => KpDialog,
      (root) => root.controller.mounted
    ),
  ],
})
export class KpDialog implements OnInit {
  /**
   * Whether it is a drawer: set by the `kpDrawer` attribute, and given by a directive that
   * hosts it (`hostInputs(KpDialog, { kpDrawer: () => true })`), which has no attribute of its
   * own to write. Read once, as it is made.
   */
  readonly kpDrawer = input(false, { transform: booleanAttribute })
  readonly open = model<boolean | undefined>(undefined)
  readonly defaultOpen = input(false, { transform: booleanAttribute })
  /** Blocks the page behind it and traps focus. Default `true`. */
  readonly modal = input<boolean | undefined, unknown>(undefined, { transform: optionalBoolean })
  /**
   * Keeps it open when the pointer presses outside it. Default `false`. Escape always closes
   * it: a caller who must keep it open cancels the change whose `details.reason` is
   * `"escape-key"`.
   */
  readonly disablePointerDismissal = input<boolean | undefined, unknown>(undefined, {
    transform: optionalBoolean,
  })
  /**
   * Whether a press outside closes it. Default `true`.
   * @deprecated Use `[disablePointerDismissal]`, the other way round, which wins
   * when both are given.
   */
  readonly closeOnOutsidePress = input<boolean | undefined, unknown>(undefined, {
    transform: optionalBoolean,
  })
  /**
   * Whether a press outside closes it. Default `true`.
   * @deprecated Use `[disablePointerDismissal]`, the other way round, which wins
   * over this and over `[closeOnOutsidePress]`.
   */
  readonly dismissible = input<boolean | undefined, unknown>(undefined, {
    transform: optionalBoolean,
  })
  /** With `kpDrawer`: the way it is dragged to close it. Default: `"down"`. */
  readonly swipeDirection = input<DrawerSide>()
  /**
   * With `kpDrawer`: places it rests at, each how much of itself shows: a share (`0.4`, or
   * `"40%"`) or a length (`"148px"`, `"20rem"`). Without any, it is whole.
   */
  readonly snapPoints = input<readonly DrawerSnapPoint[]>()
  /** With `kpDrawer`: which of them it rests at, `[(snapPoint)]`. */
  readonly snapPoint = model<DrawerSnapPoint | undefined>(undefined)
  /** With `kpDrawer`: where it opens. Default: the smallest. */
  readonly defaultSnapPoint = input<DrawerSnapPoint>()
  /**
   * With `kpDrawer`: heard as it is about to rest at another snap point; `details.cancel()` keeps
   * it where it was.
   */
  readonly snapPointChanged = output<{
    snapPoint: DrawerSnapPoint
    details: ChangeDetails<DrawerSnapPointChangeReason>
  }>()
  /**
   * Where the dialog puts its handle (`DialogActions`): `current` holds it while the dialog is
   * in the page, and is `null` once it is gone.
   */
  readonly actionsRef = input<{ current: DialogActions | null }>()
  readonly kpId = input<string>()
  /** With `kpDrawer`, a drag that closes it is told too (`"swipe"`). */
  readonly openChanged = output<{
    open: boolean
    details: ChangeDetails<DialogOpenChangeReason | DrawerOpenChangeReason>
  }>()

  controller!: Dialog
  private readonly around = inject(KP_DIRECTION, { optional: true })
  private readonly generated = inject(KpIds).make()
  private readonly props = inputsSignal(this, () => ({
    id: this.kpId() ?? this.generated,
    kpDrawer: this.kpDrawer(),
    actionsRef: this.actionsRef(),
    open: this.open(),
    defaultOpen: this.defaultOpen(),
    modal: this.modal(),
    disablePointerDismissal: this.disablePointerDismissal(),
    closeOnOutsidePress: this.closeOnOutsidePress(),
    dismissible: this.dismissible(),
    swipeDirection: this.swipeDirection(),
    snapPoints: this.snapPoints(),
    snapPoint: this.snapPoint(),
    defaultSnapPoint: this.defaultSnapPoint(),
    onSnapPointChange: (
      snapPoint: DrawerSnapPoint,
      details: ChangeDetails<DrawerSnapPointChangeReason>
    ) => {
      this.snapPointChanged.emit({ snapPoint, details })
      // Written back only to a caller who holds it.
      if (!details.canceled && this.snapPoint() !== undefined) {
        this.snapPoint.set(snapPoint)
        this.props.sync()
      }
    },
    onOpenChange: (
      open: boolean,
      details: ChangeDetails<DialogOpenChangeReason | DrawerOpenChangeReason>
    ) => {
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
    const around = { direction: this.around?.direction }
    const props = this.props()
    if (isDevMode() && !props.peek().kpDrawer) sayDrawerOnly(props.peek())
    this.controller = props.peek().kpDrawer
      ? createDrawer(props, around)
      : createDialog(props, around)
    this.mount(this.controller)
  }
}

/**
 * `kpAlertDialog`, on any element or on `<ng-container>`: a dialog that asks for an answer.
 * It is always modal and a press outside it never closes it, so it takes neither `[modal]`
 * nor `[disablePointerDismissal]`. Its parts are a dialog's (`kpDialogTrigger`, `kpDialogPopup` …), which
 * find it as their root.
 */
@Directive({
  selector: "[kpAlertDialog]",
  exportAs: "kpDialog",
  providers: [
    { provide: KpDialog, useExisting: forwardRef(() => KpAlertDialog) },
    popupOf(
      () => KpAlertDialog,
      (root) => root.controller.mounted
    ),
  ],
})
export class KpAlertDialog implements OnInit {
  readonly open = model<boolean | undefined>(undefined)
  readonly defaultOpen = input(false, { transform: booleanAttribute })
  /**
   * Where the dialog puts its handle (`DialogActions`): `current` holds it while the dialog is
   * in the page, and is `null` once it is gone.
   */
  readonly actionsRef = input<{ current: DialogActions | null }>()
  readonly kpId = input<string>()
  readonly openChanged = output<{
    open: boolean
    details: ChangeDetails<AlertDialogOpenChangeReason>
  }>()

  controller!: Dialog
  private readonly around = inject(KP_DIRECTION, { optional: true })
  private readonly generated = inject(KpIds).make()
  private readonly props = inputsSignal(this, () => ({
    id: this.kpId() ?? this.generated,
    actionsRef: this.actionsRef(),
    open: this.open(),
    defaultOpen: this.defaultOpen(),
    onOpenChange: (open: boolean, details: ChangeDetails<AlertDialogOpenChangeReason>) => {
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
    this.controller = createAlertDialog(this.props(), { direction: this.around?.direction })
    this.mount(this.controller)
  }
}

/** `<ng-template kpDialogPortal>` or `*kpDialogPortal`: its content at the end of the page while open. */
@Directive({ selector: "[kpDialogPortal]" })
export class KpDialogPortal implements OnInit {
  private readonly root = inject(KpDialog)
  private readonly present = presentWhile({ portal: true })

  ngOnInit(): void {
    this.present(this.root.controller.mounted)
  }
}

function part(name: "backdrop" | "viewport" | "popup" | "title" | "description") {
  const root = inject(KpDialog)
  const put = hostPart()
  return () => put(root.controller[name])
}

/** A trigger or a close button, with its own `[disabled]`. */
@Directive()
abstract class DialogButton implements OnInit {
  readonly disabled = input(false, { transform: booleanAttribute })
  protected abstract readonly which: "triggerPart" | "closePart"
  private readonly root = inject(KpDialog)
  private readonly put = hostPart()
  private readonly options = inputsSignal(this, () => ({ disabled: this.disabled() }))

  ngOnChanges(changes: SimpleChanges): void {
    this.options.bound(changes)
  }

  ngOnInit(): void {
    const options = this.options()
    this.put(this.root.controller[this.which](() => options.get()))
  }
}

@Directive({ selector: "[kpDialogTrigger]" })
export class KpDialogTrigger extends DialogButton {
  protected readonly which = "triggerPart"
}

@Directive({ selector: "[kpDialogBackdrop]" })
export class KpDialogBackdrop implements OnInit {
  private readonly init = part("backdrop")

  ngOnInit(): void {
    this.init()
  }
}

/**
 * What a long dialog scrolls in, around its popup: it may be left out. A dialog's and an alert
 * dialog's; a drawer lies at an edge of the page and has none.
 */
@Directive({ selector: "[kpDialogViewport]" })
export class KpDialogViewport implements OnInit {
  private readonly init = part("viewport")

  ngOnInit(): void {
    this.init()
  }
}

@Directive({ selector: "[kpDialogPopup]" })
export class KpDialogPopup implements OnInit {
  private readonly init = part("popup")

  ngOnInit(): void {
    this.init()
  }
}

@Directive({ selector: "[kpDialogTitle]" })
export class KpDialogTitle implements OnInit {
  private readonly init = part("title")

  ngOnInit(): void {
    this.init()
  }
}

@Directive({ selector: "[kpDialogDescription]" })
export class KpDialogDescription implements OnInit {
  private readonly init = part("description")

  ngOnInit(): void {
    this.init()
  }
}

@Directive({ selector: "[kpDialogClose]" })
export class KpDialogClose extends DialogButton {
  protected readonly which = "closePart"
}
