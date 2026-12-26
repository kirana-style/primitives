import {
  DestroyRef,
  Directive,
  ElementRef,
  booleanAttribute,
  inject,
  input,
  output,
} from "@angular/core"
import type { OnInit, SimpleChanges } from "@angular/core"
import { defined, effect } from "@kirana-ui/core"
import type { ChangeDetails, Orientation } from "@kirana-ui/core"
import type { SortableListMoveReason } from "@kirana-ui/core/reasons"
import { createSortableList } from "@kirana-ui/core/sortable-list"
import type {
  SortableList,
  SortableListItem,
  SortableListMessage,
  SortableListMove,
  SortableListProps,
} from "@kirana-ui/core/sortable-list"

import { KP_DIRECTION } from "./direction-token"
import { hostPart, inputsSignal, mounted, onServer, ownText } from "./runtime"

/**
 * On any element, or on `<ng-container>` to draw none: holds the list (`kpSortableListList`) and
 * the live region its steps are said in (`kpSortableListStatus`). The caller holds the order and
 * moves an item in it when `(moved)` says so.
 */
@Directive({ selector: "[kpSortableList]", exportAs: "kpSortableList" })
export class KpSortableList implements OnInit {
  /** Whether the items lie one under the other (the default) or side by side. */
  readonly orientation = input<Orientation>()
  /** No item can be picked up. */
  readonly disabled = input(false, { transform: booleanAttribute })
  /**
   * Whether an item is dragged by its `kpSortableListHandle` alone, which then takes the keys.
   * Without it the whole item is dragged, and is a stop for Tab.
   */
  readonly handle = input(false, { transform: booleanAttribute })
  /** The words said for each step; returning nothing keeps the English default. */
  readonly message = input<(message: SortableListMessage) => string | undefined>()
  /**
   * What a screen reader is told of the keys before an item is picked up, in the page's
   * language: the description of what takes them, the item or its handle. `""` for none.
   */
  readonly instructions = input<string>()
  /**
   * The name it writes for assistive technology, English by default, to be given in the page's
   * language: `handle`, an item's `Handle`, told what the item is called (`"Move <item>"`): its
   * `label`, else its `aria-label`, else its text, which is `""` on a server that was given no
   * `label`. An `aria-label` given to the handle itself wins. The words said as an item moves
   * are `message`'s, and what is told of the keys is `instructions`.
   */
  readonly labels = input<SortableListProps["labels"]>()
  /**
   * An item let go at another place: its value, and its places before and after, from 0.
   * `details.cancel()` refuses it, and the item goes back.
   */
  readonly moved = output<{
    move: SortableListMove
    details: ChangeDetails<SortableListMoveReason>
  }>()

  controller!: SortableList
  private readonly around = inject(KP_DIRECTION, { optional: true })
  private readonly props = inputsSignal(this, () => ({
    orientation: this.orientation(),
    disabled: this.disabled(),
    handle: this.handle(),
    message: this.message(),
    instructions: this.instructions(),
    labels: this.labels(),
    onMove: (move: SortableListMove, details: ChangeDetails<SortableListMoveReason>) =>
      this.moved.emit({ move, details }),
  }))
  private readonly mount = mounted()

  ngOnChanges(changes: SimpleChanges): void {
    this.props.bound(changes)
  }

  ngOnInit(): void {
    this.controller = createSortableList(this.props(), { direction: this.around?.direction })
    this.mount(this.controller)
  }
}

@Directive({ selector: "[kpSortableListList]" })
export class KpSortableListList implements OnInit {
  private readonly root = inject(KpSortableList)
  private readonly part = hostPart()

  ngOnInit(): void {
    this.part(this.root.controller.list)
  }
}

@Directive({ selector: "[kpSortableListItem]" })
export class KpSortableListItem implements OnInit {
  /** What the item is: handed back in `(moved)` and the messages. */
  readonly value = input<unknown>()
  /** It cannot be picked up. The others still move past it. */
  readonly disabled = input(false, { transform: booleanAttribute })
  /** What the messages and the handle's name call it, in place of its `aria-label` or its text. */
  readonly label = input<string>()

  item!: SortableListItem
  private readonly root = inject(KpSortableList)
  private readonly part = hostPart()
  private readonly options = inputsSignal(this, () => ({
    value: this.value(),
    disabled: this.disabled(),
    label: this.label(),
  }))

  ngOnChanges(changes: SimpleChanges): void {
    this.options.bound(changes)
  }

  ngOnInit(): void {
    const options = this.options()
    this.item = this.root.controller.item(() => defined(options.get()))
    this.part(this.item)
  }
}

@Directive({ selector: "[kpSortableListHandle]" })
export class KpSortableListHandle implements OnInit {
  private readonly owner = inject(KpSortableListItem)
  private readonly part = hostPart()

  ngOnInit(): void {
    this.part(this.owner.item.handle)
  }
}

/** The live region each step is said in: it shows the list's words, unless it has its own. */
@Directive({ selector: "[kpSortableListStatus]" })
export class KpSortableListStatus implements OnInit {
  private readonly root = inject(KpSortableList)
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement
  private readonly destroy = inject(DestroyRef)
  private readonly part = hostPart()
  private readonly server = onServer()

  ngOnInit(): void {
    this.part(this.root.controller.status)
    const text = ownText(this.element, this.server)
    if (!text) return
    this.destroy.onDestroy(
      effect(() => {
        text.data = this.root.controller.message.get()
      })
    )
  }
}
