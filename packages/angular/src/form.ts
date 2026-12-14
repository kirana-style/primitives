import { Directive, ElementRef, inject, input, output } from "@angular/core"
import type { OnInit, SimpleChanges } from "@angular/core"
import type { ChangeNotice } from "@kirana-ui/core"
import type { FormSubmitReason } from "@kirana-ui/core/reasons"
import { createForm } from "@kirana-ui/core/form"
import type {
  Form,
  FormActions,
  FormErrors,
  FormValues,
  ValidationMode,
} from "@kirana-ui/core/form"

import { hostPart, inputsSignal, mounted } from "./runtime"

/**
 * On a `<form>`: its fields say what is wrong, and `(formSubmit)` gives the values once all are
 * valid. As with Angular's own forms, the page is left only when the form has an `action`.
 */
@Directive({ selector: "form[kpForm]", exportAs: "kpForm" })
export class KpForm implements OnInit {
  readonly errors = input<FormErrors>()
  readonly validationMode = input<ValidationMode>()
  /**
   * Where the form puts its handle (`FormActions`): `current` holds it while the form is in the
   * page, and is `null` once it is gone.
   */
  readonly actionsRef = input<{ current: FormActions | null }>()
  /**
   * Every field is valid: the values come as an object, and the page is not left. A form with an
   * `action` emits nothing here and submits as a form does.
   */
  readonly formSubmit = output<{ values: FormValues; details: ChangeNotice<FormSubmitReason> }>()
  /** A field's value changed while it showed one of `errors`: what is left of them. */
  readonly clearErrors = output<FormErrors>()

  controller!: Form
  private readonly element = inject<ElementRef<HTMLFormElement>>(ElementRef).nativeElement
  private readonly props = inputsSignal(this, () => ({
    errors: this.errors(),
    validationMode: this.validationMode(),
    actionsRef: this.actionsRef(),
    onFormSubmit: this.element.hasAttribute("action")
      ? undefined
      : (values: FormValues, details: ChangeNotice<FormSubmitReason>) =>
          this.formSubmit.emit({ values, details }),
    onClearErrors: (errors: FormErrors) => this.clearErrors.emit(errors),
  }))
  private readonly part = hostPart()
  private readonly mount = mounted()

  ngOnChanges(changes: SimpleChanges): void {
    this.props.bound(changes)
  }

  ngOnInit(): void {
    this.controller = createForm(this.props())
    this.part(this.controller.root)
    this.mount(this.controller)
  }
}
