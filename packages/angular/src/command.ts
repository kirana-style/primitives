import { Directive, booleanAttribute, inject, input, model, output } from "@angular/core"
import type { OnInit, SimpleChanges } from "@angular/core"
import { computed, untracked } from "@kirana-ui/core"
import type { ChangeDetails, ChangeNotice, ListCollection } from "@kirana-ui/core"
import type {
  CommandHighlightedValueChangeReason,
  CommandInputValueChangeReason,
  CommandItemSelectReason,
} from "@kirana-ui/core/reasons"
import { createCommand } from "@kirana-ui/core/command"
import type { Command, CommandGroup, CommandProps } from "@kirana-ui/core/command"

import { KpIds, hostPart, inputsSignal, mounted, optionalBoolean, presentWhile } from "./runtime"

@Directive({ selector: "[kpCommand]", exportAs: "kpCommand" })
export class KpCommand implements OnInit {
  readonly inputValue = model<string | undefined>(undefined)
  readonly defaultInputValue = input<string>()
  /** The highlighted item's value, the caller's while it binds it; `null` for none. */
  readonly highlightedValue = model<string | null | undefined>(undefined)
  /** The item highlighted from the start, when the caller does not hold it; `null` for none. */
  readonly defaultHighlightedValue = input<string | null>()
  /** Whether an item is shown for what was typed; `null` shows every item. */
  readonly filter = input<CommandProps["filter"]>()
  readonly loop = input(false, { transform: booleanAttribute })
  /** Whether the first item shown is highlighted from the start. Default: `true`. */
  readonly autoHighlight = input<boolean | undefined, unknown>(undefined, {
    transform: optionalBoolean,
  })
  readonly disabled = input(false, { transform: booleanAttribute })
  /** Every row, when only some are in the page: each item is then given its `index`. */
  readonly virtualized = input<ListCollection>()
  readonly kpId = input<string>()
  readonly inputValueChanged = output<{
    value: string
    details: ChangeDetails<CommandInputValueChangeReason>
  }>()
  /** The highlight moved: told `null` when no item is highlighted. */
  readonly highlightedValueChanged = output<{
    value: string | null
    details: ChangeDetails<CommandHighlightedValueChangeReason>
  }>()
  /** An item was chosen: heard after the item's own `itemSelected`. */
  readonly itemSelected = output<{
    value: string
    details: ChangeNotice<CommandItemSelectReason>
  }>()

  controller!: Command
  private readonly generated = inject(KpIds).make()
  private readonly props = inputsSignal(this, () => ({
    id: this.kpId() ?? this.generated,
    inputValue: this.inputValue(),
    defaultInputValue: this.defaultInputValue(),
    highlightedValue: this.highlightedValue(),
    defaultHighlightedValue: this.defaultHighlightedValue(),
    filter: this.filter(),
    loop: this.loop(),
    autoHighlight: this.autoHighlight(),
    disabled: this.disabled(),
    virtualized: this.virtualized(),
    onInputValueChange: (value: string, details: ChangeDetails<CommandInputValueChangeReason>) => {
      this.inputValueChanged.emit({ value, details })
      if (details.canceled) return
      this.inputValue.set(value)
      this.props.sync()
    },
    onHighlightedValueChange: (
      value: string | null,
      details: ChangeDetails<CommandHighlightedValueChangeReason>
    ) => {
      this.highlightedValueChanged.emit({ value, details })
      // Written back only to a caller who binds it: held by the directive, the highlight would
      // stop following what the list keeps by itself.
      if (details.canceled || !this.holdsHighlight) return
      this.highlightedValue.set(value)
      this.props.sync()
    },
    onSelect: (value: string, details: ChangeNotice<CommandItemSelectReason>) =>
      this.itemSelected.emit({ value, details }),
  }))
  private readonly part = hostPart()
  private readonly mount = mounted()
  private holdsHighlight = false

  ngOnChanges(changes: SimpleChanges): void {
    if ("highlightedValue" in changes) this.holdsHighlight = true
    this.props.bound(changes)
  }

  ngOnInit(): void {
    this.controller = createCommand(this.props())
    this.part(this.controller.root)
    this.mount(this.controller)
  }
}

function part(name: "input" | "list") {
  const root = inject(KpCommand)
  const put = hostPart()
  return () => put(root.controller[name])
}

@Directive({ selector: "[kpCommandInput]" })
export class KpCommandInput implements OnInit {
  private readonly init = part("input")

  ngOnInit(): void {
    this.init()
  }
}

@Directive({ selector: "[kpCommandList]" })
export class KpCommandList implements OnInit {
  private readonly init = part("list")

  ngOnInit(): void {
    this.init()
  }
}

/** `<div *kpCommandEmpty>`: in the page while no item is shown for what was typed. */
@Directive({ selector: "[kpCommandEmpty]" })
export class KpCommandEmpty implements OnInit {
  private readonly root = inject(KpCommand)
  private readonly present = presentWhile()

  ngOnInit(): void {
    this.present(this.root.controller.empty, this.root.controller.emptyPart)
  }
}

/** Items under a `kpCommandGroupHeading`. Hidden while none of them is shown. */
@Directive({ selector: "[kpCommandGroup]" })
export class KpCommandGroup implements OnInit {
  readonly kpId = input<string>()
  /** Stays while none of its items is shown for what is typed; they are still filtered. */
  readonly alwaysRender = input(false, { transform: booleanAttribute })
  group!: CommandGroup
  private readonly root = inject(KpCommand)
  private readonly generated = inject(KpIds).make()
  private readonly put = hostPart()
  private readonly options = inputsSignal(this, () => ({ alwaysRender: this.alwaysRender() }))

  ngOnChanges(changes: SimpleChanges): void {
    this.options.bound(changes)
  }

  ngOnInit(): void {
    const options = this.options()
    this.group = this.root.controller.group(
      this.kpId() ?? this.generated,
      () => options.get().alwaysRender
    )
    this.put(this.group.part)
  }
}

@Directive({ selector: "[kpCommandGroupHeading]" })
export class KpCommandGroupHeading implements OnInit {
  private readonly root = inject(KpCommand)
  private readonly within = inject(KpCommandGroup, { optional: true })
  private readonly put = hostPart()

  ngOnInit(): void {
    // With no group around it, a line of text and nothing more.
    this.put(this.within?.group.heading ?? this.root.controller.heading)
  }
}

@Directive({ selector: "[kpCommandItem]" })
export class KpCommandItem implements OnInit {
  /** What `itemSelected` is told; its `label`, or its text, when left out. */
  readonly value = input<string>()
  readonly disabled = input(false, { transform: booleanAttribute })
  /** What is filtered; the item's text when left out. */
  readonly label = input<string>()
  /** Other words the item answers to. */
  readonly keywords = input<readonly string[]>()
  /** Shown whatever is typed. It is not a match: the list is still empty while it alone is. */
  readonly alwaysRender = input(false, { transform: booleanAttribute })
  /** Its place among all the rows, in a virtualized list. */
  readonly index = input<number>()
  readonly kpId = input<string>()
  /** This item was chosen: told what the root's `itemSelected` is told, before it. */
  readonly itemSelected = output<{
    value: string
    details: ChangeNotice<CommandItemSelectReason>
  }>()
  private readonly root = inject(KpCommand)
  private readonly within = inject(KpCommandGroup, { optional: true })
  private readonly generated = inject(KpIds).make()
  private readonly put = hostPart()
  private readonly options = inputsSignal(this, () => ({
    value: this.value(),
    disabled: this.disabled(),
    label: this.label(),
    keywords: this.keywords(),
    alwaysRender: this.alwaysRender(),
    onSelect: (value: string, details: ChangeNotice<CommandItemSelectReason>) =>
      this.itemSelected.emit({ value, details }),
    index: this.index(),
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

/** A line between groups: gone while something is typed, unless `alwaysRender`. */
@Directive({ selector: "[kpCommandSeparator]" })
export class KpCommandSeparator implements OnInit {
  readonly alwaysRender = input(false, { transform: booleanAttribute })
  private readonly root = inject(KpCommand)
  private readonly put = hostPart()
  private readonly options = inputsSignal(this, () => ({ alwaysRender: this.alwaysRender() }))

  ngOnChanges(changes: SimpleChanges): void {
    this.options.bound(changes)
  }

  ngOnInit(): void {
    const options = this.options()
    this.put(this.root.controller.separator(() => options.get().alwaysRender))
  }
}
