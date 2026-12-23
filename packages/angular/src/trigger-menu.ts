import { Directive, booleanAttribute, inject, input, model, output } from "@angular/core"
import type { OnInit, SimpleChanges } from "@angular/core"
import { computed, untracked } from "@kirana-ui/core"
import { createTriggerMenu } from "@kirana-ui/core/trigger-menu"
import type {
  TriggerMenuItemSelectReason,
  TriggerMenuOpenChangeReason,
  TriggerMenuQueryChangeReason,
  TriggerMenuSelectReason,
} from "@kirana-ui/core/reasons"
import type {
  TriggerMenu,
  TriggerMenuChangeDetails,
  TriggerMenuChangeNotice,
  TriggerMenuGroup,
  TriggerMenuProps,
} from "@kirana-ui/core/trigger-menu"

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
} from "./runtime"

/**
 * `<ng-container kpTriggerMenu [triggers]="['@', '/']">`: the popup a text field opens when a
 * trigger is typed in it. It draws no element of its own. `[(open)]` is whether it shows.
 */
@Directive({
  selector: "[kpTriggerMenu]",
  exportAs: "kpTriggerMenu",
  providers: [
    popupOf(
      () => KpTriggerMenu,
      (root) => root.controller.mounted
    ),
  ],
})
export class KpTriggerMenu implements OnInit {
  /** The texts that open the menu as they are typed. Default `["@"]`. */
  readonly triggers = input<readonly string[]>()
  readonly open = model<boolean | undefined>(undefined)
  /** The text a chosen item puts in place of its trigger and what was typed after it. */
  readonly insertText = input<TriggerMenuProps["insertText"]>()
  /** Whether an item is shown for what was typed after the trigger; `null` shows every item. */
  readonly filter = input<TriggerMenuProps["filter"]>()
  /** Whether a step past an end of the list goes round to the other. Default `true`. */
  readonly loop = input<boolean | undefined, unknown>(undefined, { transform: optionalBoolean })
  /** Whether the first item shown is highlighted as the menu opens. Default `true`. */
  readonly autoHighlight = input<boolean | undefined, unknown>(undefined, {
    transform: optionalBoolean,
  })
  readonly kpId = input<string>()
  /** As it is about to open or close; `details.cancel()` keeps it as it was. */
  readonly openChanged = output<{
    open: boolean
    details: TriggerMenuChangeDetails<TriggerMenuOpenChangeReason>
  }>()
  /** The text after the trigger changed. */
  readonly queryChanged = output<{
    query: string
    details: TriggerMenuChangeNotice<TriggerMenuQueryChangeReason>
  }>()
  /** An item was chosen: heard after the item's own `itemSelected`. */
  readonly itemSelected = output<{
    value: string
    details: TriggerMenuChangeDetails<TriggerMenuSelectReason>
  }>()

  controller!: TriggerMenu
  private readonly around = inject(KP_DIRECTION, { optional: true })
  private readonly generated = inject(KpIds).make()
  private readonly props = inputsSignal(this, () => ({
    id: this.kpId() ?? this.generated,
    triggers: this.triggers(),
    open: this.open(),
    insertText: this.insertText(),
    filter: this.filter(),
    loop: this.loop(),
    autoHighlight: this.autoHighlight(),
    onOpenChange: (
      open: boolean,
      details: TriggerMenuChangeDetails<TriggerMenuOpenChangeReason>
    ) => {
      this.openChanged.emit({ open, details })
      if (details.canceled) return
      this.open.set(open)
      this.props.sync()
    },
    onQueryChange: (
      query: string,
      details: TriggerMenuChangeNotice<TriggerMenuQueryChangeReason>
    ) => this.queryChanged.emit({ query, details }),
    onSelect: (value: string, details: TriggerMenuChangeDetails<TriggerMenuSelectReason>) =>
      this.itemSelected.emit({ value, details }),
  }))
  private readonly mount = mounted()

  ngOnChanges(changes: SimpleChanges): void {
    this.props.bound(changes)
  }

  ngOnInit(): void {
    this.controller = createTriggerMenu(this.props(), { direction: this.around?.direction })
    this.mount(this.controller)
  }
}

function part(name: "input" | "textarea" | "popup") {
  const root = inject(KpTriggerMenu)
  const put = hostPart()
  return () => put(root.controller[name])
}

/** `<input kpTriggerMenuInput>`: a trigger typed in it opens the menu. Its text is its own. */
@Directive({ selector: "input[kpTriggerMenuInput]" })
export class KpTriggerMenuInput implements OnInit {
  private readonly init = part("input")

  ngOnInit(): void {
    this.init()
  }
}

/** `<textarea kpTriggerMenuTextarea>`: a trigger typed in it opens the menu. Its text is its own. */
@Directive({ selector: "textarea[kpTriggerMenuTextarea]" })
export class KpTriggerMenuTextarea implements OnInit {
  private readonly init = part("textarea")

  ngOnInit(): void {
    this.init()
  }
}

/** `<ng-container *kpTriggerMenuPortal>`: what it holds is drawn at the end of `<body>` while open. */
@Directive({ selector: "[kpTriggerMenuPortal]" })
export class KpTriggerMenuPortal implements OnInit {
  private readonly root = inject(KpTriggerMenu)
  private readonly present = presentWhile({ portal: true })

  ngOnInit(): void {
    this.present(this.root.controller.mounted)
  }
}

@Directive({ selector: "[kpTriggerMenuPositioner]" })
export class KpTriggerMenuPositioner extends KpPositioner {
  private readonly root = inject(KpTriggerMenu)

  protected placed() {
    return this.root.controller
  }
}

@Directive({ selector: "[kpTriggerMenuPopup]" })
export class KpTriggerMenuPopup implements OnInit {
  private readonly init = part("popup")

  ngOnInit(): void {
    this.init()
  }
}

/** `<div *kpTriggerMenuEmpty>`: in the page while no item is shown for what was typed. */
@Directive({ selector: "[kpTriggerMenuEmpty]" })
export class KpTriggerMenuEmpty implements OnInit {
  private readonly root = inject(KpTriggerMenu)
  private readonly present = presentWhile()

  ngOnInit(): void {
    this.present(this.root.controller.empty, this.root.controller.emptyPart)
  }
}

/** Items that belong together, named by their `kpTriggerMenuGroupLabel`. */
@Directive({ selector: "[kpTriggerMenuGroup]" })
export class KpTriggerMenuGroup implements OnInit {
  readonly kpId = input<string>()
  /** The trigger its items answer: they are hidden while another was typed. */
  readonly trigger = input<string>()
  group!: TriggerMenuGroup
  private readonly root = inject(KpTriggerMenu)
  private readonly generated = inject(KpIds).make()
  private readonly put = hostPart()
  private readonly options = inputsSignal(this, () => ({ trigger: this.trigger() }))

  ngOnChanges(changes: SimpleChanges): void {
    this.options.bound(changes)
  }

  ngOnInit(): void {
    const options = this.options()
    this.group = this.root.controller.group(
      this.kpId() ?? this.generated,
      () => options.get().trigger
    )
    this.put(this.group.part)
  }
}

/** Names the group it is in. With no group around it, it is plain text. */
@Directive({ selector: "[kpTriggerMenuGroupLabel]" })
export class KpTriggerMenuGroupLabel implements OnInit {
  private readonly root = inject(KpTriggerMenu)
  private readonly around = inject(KpTriggerMenuGroup, { optional: true })
  private readonly put = hostPart()

  ngOnInit(): void {
    this.put(this.around?.group.label ?? this.root.controller.groupLabel)
  }
}

@Directive({ selector: "[kpTriggerMenuItem]" })
export class KpTriggerMenuItem implements OnInit {
  /** What `itemSelected` is told; its `label`, or its text, when left out. */
  readonly value = input<string>()
  readonly disabled = input(false, { transform: booleanAttribute })
  /** What is filtered, and what is written for it; the item's text when left out. */
  readonly label = input<string>()
  /** Other words the item answers to. */
  readonly keywords = input<readonly string[]>()
  /** The trigger it answers: its group's, or every trigger, when left out. */
  readonly trigger = input<string>()
  readonly kpId = input<string>()
  /** This item was chosen: told what the root's `itemSelected` is told, before it. */
  readonly itemSelected = output<{
    value: string
    details: TriggerMenuChangeDetails<TriggerMenuItemSelectReason>
  }>()
  private readonly root = inject(KpTriggerMenu)
  private readonly within = inject(KpTriggerMenuGroup, { optional: true })
  private readonly generated = inject(KpIds).make()
  private readonly put = hostPart()
  private readonly options = inputsSignal(this, () => ({
    value: this.value(),
    disabled: this.disabled(),
    label: this.label(),
    keywords: this.keywords(),
    trigger: this.trigger(),
    onSelect: (value: string, details: TriggerMenuChangeDetails<TriggerMenuItemSelectReason>) =>
      this.itemSelected.emit({ value, details }),
    id: this.kpId() ?? this.generated,
  }))

  ngOnChanges(changes: SimpleChanges): void {
    this.options.bound(changes)
  }

  ngOnInit(): void {
    const options = this.options()
    // Its value as its options have it, since a host may give it (`hostInputs`).
    const value = computed(() => options.get().value)
    // Made again for another value: a page that keeps its items by place gives one another.
    this.put(
      computed(() => {
        const now = value.get()
        return untracked(() =>
          this.root.controller.item(now, () => options.get(), this.within?.group)
        )
      })
    )
  }
}
