import { createDialog } from "./dialog.ts"
import type { DirectionAround } from "./direction.ts"
import type { Dialog, DialogProps } from "./dialog.ts"
import type { ChangeDetails } from "./part.ts"
import type { ReadonlySignal } from "./reactivity.ts"
import type { AlertDialogOpenChangeReason } from "./reasons.ts"

export type AlertDialogProps = Omit<
  DialogProps,
  "disablePointerDismissal" | "closeOnOutsidePress" | "dismissible" | "modal" | "onOpenChange"
> & {
  /** Heard as it is about to open or close: `details.cancel()` keeps it as it was. */
  onOpenChange?:
    | ((open: boolean, details: ChangeDetails<AlertDialogOpenChangeReason>) => void)
    | undefined
}
export type AlertDialog = Dialog

/**
 * A dialog that interrupts to ask for an answer (`role="alertdialog"`): always modal, and a press
 * outside it does not close it. Its parts are a dialog's.
 */
export const createAlertDialog = (
  props: ReadonlySignal<AlertDialogProps>,
  around: DirectionAround = {}
): AlertDialog =>
  // A press outside an alert dialog closes nothing, so its callback is never told one.
  createDialog(props as ReadonlySignal<DialogProps>, around, { alert: true })
