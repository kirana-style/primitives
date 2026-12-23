import { Directive, inject } from "@angular/core"
import type { OnInit } from "@angular/core"

import { KP_POPUP, presence } from "./runtime"

/**
 * `<div *kpPopupContent>`: what the popup around it makes anew each time it opens. Its
 * template is drawn as the popup's content comes into the page, and destroyed, with everything
 * in it, once the popup has closed and its exit has ended: a long list's virtualizer, which
 * starts at the top of each new list, a form that opens empty, a component that loads what it
 * shows. For what a design system's content component is given through `<ng-content />`:
 * Angular makes that once, where it is written, and only moves it into the popup as it opens.
 * What is written inside a portal's own template (`<ng-template kpSelectPortal>`) is drawn on
 * each opening already. Its popup is the nearest root around it of a select, a combobox or an
 * autocomplete, a menu, a context menu or a submenu, a popover, a dialog, an alert dialog or a
 * drawer, a tooltip, a hover card, a navigation menu's item, a tour, a trigger menu or a date
 * picker. A server draws none, as it draws no portal.
 */
@Directive({ selector: "[kpPopupContent]" })
export class KpPopupContent implements OnInit {
  private readonly popup = inject(KP_POPUP, { optional: true })
  private readonly present = presence({ inPage: true })

  ngOnInit(): void {
    if (!this.popup) {
      throw new Error(
        "Kirana Primitives: `*kpPopupContent` is written outside a popup's root (`kpSelect`, `kpCombobox`, `kpMenu`, `kpPopover`, `kpDialog` …)"
      )
    }
    // The root has made its controller: its directive's `ngOnInit` ran before this one.
    this.present(this.popup())
  }
}
