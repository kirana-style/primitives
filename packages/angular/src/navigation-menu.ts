import { Directive, booleanAttribute, inject, input, model, output } from "@angular/core"
import type { OnInit, SimpleChanges } from "@angular/core"
import { computed, defined } from "@kirana-ui/core"
import type { ChangeDetails, Orientation, ReadonlySignal } from "@kirana-ui/core"
import type { NavigationMenuValueChangeReason } from "@kirana-ui/core/reasons"
import { createNavigationMenu } from "@kirana-ui/core/navigation-menu"
import type {
  NavigationMenu,
  NavigationMenuActions,
  NavigationMenuItem,
} from "@kirana-ui/core/navigation-menu"

import { KP_DIRECTION } from "./direction-token"
import {
  KpIds,
  KpPositioner,
  hostPart,
  inputsSignal,
  mounted,
  optionalBoolean,
  popupOf,
  presentWhile,
  remade,
} from "./runtime"

@Directive({
  selector: "[kpNavigationMenu]",
  exportAs: "kpNavigationMenu",
  providers: [
    popupOf(
      () => KpNavigationMenu,
      (root) => root.controller.mounted
    ),
  ],
})
export class KpNavigationMenu<Value = unknown> implements OnInit {
  readonly value = model<Value | null | undefined>(undefined)
  readonly defaultValue = input<NoInfer<Value> | null>(null)
  readonly delay = input<number>()
  readonly closeDelay = input<number>()
  readonly orientation = input<Orientation>()
  /**
   * Where the menu puts its handle (`NavigationMenuActions`): `current` holds it while the menu
   * is in the page, and is `null` once it is gone.
   */
  readonly actionsRef = input<{ current: NavigationMenuActions<NoInfer<Value>> | null }>()
  readonly kpId = input<string>()
  readonly valueChanged = output<{
    value: Value | null
    details: ChangeDetails<NavigationMenuValueChangeReason>
  }>()

  controller!: NavigationMenu<Value>
  private readonly around = inject(KP_DIRECTION, { optional: true })
  // Inside another's content, it is nested.
  private readonly outer = inject(KpNavigationMenu, { optional: true, skipSelf: true })
  private readonly generated = inject(KpIds).make()
  private readonly put = hostPart()
  private readonly mount = mounted()
  private readonly props = inputsSignal(this, () => ({
    id: this.kpId() ?? this.generated,
    value: this.value(),
    defaultValue: this.defaultValue(),
    delay: this.delay(),
    closeDelay: this.closeDelay(),
    orientation: this.orientation(),
    actionsRef: this.actionsRef(),
    onValueChange: (
      value: Value | null,
      details: ChangeDetails<NavigationMenuValueChangeReason>
    ) => {
      this.valueChanged.emit({ value, details })
      if (!details.canceled) {
        this.value.set(value)
        this.props.sync()
      }
    },
  }))

  ngOnChanges(changes: SimpleChanges): void {
    this.props.bound(changes)
  }

  ngOnInit(): void {
    this.controller = createNavigationMenu(this.props(), {
      direction: this.around?.direction,
      parent: this.outer?.controller,
    })
    this.put(this.controller.root)
    this.mount(this.controller)
  }
}

function part(name: "list" | "popup" | "viewport" | "arrow" | "backdrop") {
  const root = inject(KpNavigationMenu)
  const put = hostPart()
  return () => put(root.controller[name])
}

@Directive({ selector: "[kpNavigationMenuList]" })
export class KpNavigationMenuList implements OnInit {
  private readonly init = part("list")

  ngOnInit(): void {
    this.init()
  }
}

/** On an item's `<li>`. `value` tells it from the others; an item that is given none makes its own. */
@Directive({
  selector: "[kpNavigationMenuItem]",
  // What `*kpPopupContent` inside it follows: its content, drawn in the viewport while shown,
  // of the item as it is now.
  providers: [
    popupOf(
      () => KpNavigationMenuItem,
      (root) => computed(() => root.current.get().mounted.get())
    ),
  ],
})
export class KpNavigationMenuItem implements OnInit {
  readonly value = input<unknown>()
  readonly root = inject(KpNavigationMenu)
  private readonly generated = inject(KpIds).make()
  private readonly mount = mounted()
  /** The item as it is now: made again for another value, which its parts follow. */
  readonly current = remade(this.value, (value) =>
    this.root.controller.item(value === undefined ? this.generated : value)
  )

  /** The item as it is now. */
  get item(): NavigationMenuItem {
    return this.current.peek()
  }

  ngOnInit(): void {
    this.mount(this.current)
  }
}

function useItem(): ReadonlySignal<NavigationMenuItem> {
  return inject(KpNavigationMenuItem).current
}

@Directive({ selector: "[kpNavigationMenuTrigger]" })
export class KpNavigationMenuTrigger implements OnInit {
  /** The trigger cannot be pressed, and the pointer resting on it shows nothing. */
  readonly disabled = input(false, { transform: booleanAttribute })
  private readonly item = useItem()
  private readonly put = hostPart()
  private readonly options = inputsSignal(this, () => ({ disabled: this.disabled() }))

  ngOnChanges(changes: SimpleChanges): void {
    this.options.bound(changes)
  }

  ngOnInit(): void {
    const options = this.options()
    const { item } = this
    this.put(computed(() => item.get().triggerPart(() => options.get())))
  }
}

@Directive({ selector: "[kpNavigationMenuIcon]" })
export class KpNavigationMenuIcon implements OnInit {
  private readonly item = useItem()
  private readonly put = hostPart()

  ngOnInit(): void {
    const { item } = this
    this.put(computed(() => item.get().icon))
  }
}

/**
 * `<div *kpNavigationMenuContent>`: an item's content, drawn in `kpNavigationMenuViewport`
 * while it is shown.
 */
@Directive({ selector: "[kpNavigationMenuContent]" })
export class KpNavigationMenuContent implements OnInit {
  private readonly item = useItem()
  private readonly root = inject(KpNavigationMenu)
  private readonly present = presentWhile({
    into: () => this.root.controller.viewportElement.peek(),
  })

  ngOnInit(): void {
    const { item } = this
    const viewport = this.root.controller.viewportElement
    this.present(
      () => item.get().mounted.get() && viewport.get() !== undefined,
      computed(() => item.get().content)
    )
  }
}

@Directive({ selector: "[kpNavigationMenuLink]" })
export class KpNavigationMenuLink implements OnInit {
  /** The link is the page the reader is on. */
  readonly active = input(false, { transform: booleanAttribute })
  /** Whether following it closes the menu. Default: it does. */
  readonly closeOnSelect = input<boolean | undefined, unknown>(undefined, {
    transform: optionalBoolean,
  })
  /** @deprecated Use `[closeOnSelect]`, which wins when both are given. */
  readonly closeOnClick = input<boolean | undefined, unknown>(undefined, {
    transform: optionalBoolean,
  })
  private readonly root = inject(KpNavigationMenu)
  private readonly put = hostPart()
  private readonly options = inputsSignal(this, () => ({
    active: this.active(),
    closeOnSelect: this.closeOnSelect(),
    closeOnClick: this.closeOnClick(),
  }))

  ngOnChanges(changes: SimpleChanges): void {
    this.options.bound(changes)
  }

  ngOnInit(): void {
    const options = this.options()
    this.put(this.root.controller.link(() => defined(options.get())))
  }
}

@Directive({ selector: "[kpNavigationMenuPortal]" })
export class KpNavigationMenuPortal implements OnInit {
  private readonly root = inject(KpNavigationMenu)
  private readonly present = presentWhile({ portal: true })

  ngOnInit(): void {
    this.present(this.root.controller.mounted)
  }
}

@Directive({ selector: "[kpNavigationMenuPositioner]" })
export class KpNavigationMenuPositioner extends KpPositioner {
  private readonly root = inject(KpNavigationMenu)

  protected placed() {
    return this.root.controller
  }
}

@Directive({ selector: "[kpNavigationMenuPopup]" })
export class KpNavigationMenuPopup implements OnInit {
  private readonly init = part("popup")

  ngOnInit(): void {
    this.init()
  }
}

@Directive({ selector: "[kpNavigationMenuViewport]" })
export class KpNavigationMenuViewport implements OnInit {
  private readonly init = part("viewport")

  ngOnInit(): void {
    this.init()
  }
}

@Directive({ selector: "[kpNavigationMenuArrow]" })
export class KpNavigationMenuArrow implements OnInit {
  private readonly init = part("arrow")

  ngOnInit(): void {
    this.init()
  }
}

@Directive({ selector: "[kpNavigationMenuBackdrop]" })
export class KpNavigationMenuBackdrop implements OnInit {
  private readonly init = part("backdrop")

  ngOnInit(): void {
    this.init()
  }
}
