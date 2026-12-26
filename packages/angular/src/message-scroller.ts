import {
  DestroyRef,
  Directive,
  booleanAttribute,
  computed,
  inject,
  input,
  output,
  signal as angularSignal,
  untracked,
} from "@angular/core"
import type { OnInit, SimpleChanges } from "@angular/core"
import { effect } from "@kirana-ui/core"
import type { ChangeNotice, StateOf } from "@kirana-ui/core"
import type {
  MessageScrollerAtBottomChangeReason,
  MessageScrollerAtTopChangeReason,
  MessageScrollerCurrentItemChangeReason,
  MessageScrollerItemsInViewChangeReason,
} from "@kirana-ui/core/reasons"
import { createMessageScroller } from "@kirana-ui/core/message-scroller"
import type {
  MessageScroller,
  MessageScrollerActions,
  MessageScrollerBehavior,
  MessageScrollerDirection,
  MessageScrollerInitial,
  MessageScrollerProps,
  MessageScrollerState,
} from "@kirana-ui/core/message-scroller"
import type { Vocabulary } from "@kirana-ui/core/vocabulary"

import {
  KpIds,
  hostPart,
  inputsSignal,
  onServer,
  optionalBoolean,
  optionalNumber,
  statePart,
} from "./runtime"

type Parts = Vocabulary["messageScroller"]

/**
 * On the element that holds the conversation and its buttons. `state()` is where it is
 * (`atTop`, `atBottom`, `hasOverflowY`) and where the reader is (`currentItem`, `itemsInView`),
 * for the template (`#chat="kpMessageScroller"`), and `[actionsRef]` is given what moves it:
 * `scrollToItem(value, options)`, `scrollToTop(options)`, `scrollToBottom(options)` (the
 * `controller` has them too).
 */
@Directive({ selector: "[kpMessageScroller]", exportAs: "kpMessageScroller" })
export class KpMessageScroller implements OnInit {
  /**
   * Where it begins: at the newest message (the default), at the first, or at the last item
   * marked as an anchor (`last-anchor`).
   */
  readonly initial = input<MessageScrollerInitial>()
  readonly threshold = input<number | undefined, unknown>(undefined, { transform: optionalNumber })
  /** Whether what is written is followed while the newest message is in view. Default: true. */
  readonly follow = input<boolean | undefined, unknown>(undefined, { transform: optionalBoolean })
  /** The space kept above an item it brings to the top, in pixels. Default: 0. */
  readonly scrollMargin = input<number | undefined, unknown>(undefined, {
    transform: optionalNumber,
  })
  /** How much of the item before an anchored turn stays in view above it, in pixels. Default: 64. */
  readonly peek = input<number | undefined, unknown>(undefined, { transform: optionalNumber })
  /** Whether the reader's place is kept when items are put above. Default: true. */
  readonly keepPlace = input<boolean | undefined, unknown>(undefined, {
    transform: optionalBoolean,
  })
  /**
   * The words it writes for assistive technology, English by default, each to be given in the
   * page's language: `viewport`, the region that scrolls (`"Messages"`). An `aria-label` given
   * to the viewport itself wins.
   */
  readonly labels = input<MessageScrollerProps["labels"]>()
  /**
   * An object of the caller's whose `current` is set to the scroller's actions (`scrollToItem`,
   * `scrollToTop`, `scrollToBottom`) while its viewport is in the page, and to `null` after.
   */
  readonly actionsRef = input<{ current: MessageScrollerActions | null }>()
  readonly kpId = input<string>()
  /** It came to the end, or left it. */
  readonly atBottomChanged = output<{
    atBottom: boolean
    details: ChangeNotice<MessageScrollerAtBottomChangeReason>
  }>()
  /** It came to the first message, or left it. */
  readonly atTopChanged = output<{
    atTop: boolean
    details: ChangeNotice<MessageScrollerAtTopChangeReason>
  }>()
  /** The reader came into another turn: its `value`, or `null` above the first. */
  readonly currentItemChanged = output<{
    value: string | null
    details: ChangeNotice<MessageScrollerCurrentItemChangeReason>
  }>()
  /** The items in view changed: their `value`s, top to bottom. */
  readonly itemsInViewChanged = output<{
    values: readonly string[]
    details: ChangeNotice<MessageScrollerItemsInViewChangeReason>
  }>()

  controller!: MessageScroller
  private readonly generated = inject(KpIds).make()
  private readonly destroy = inject(DestroyRef)
  private readonly server = onServer()
  private readonly put = statePart<StateOf<Parts["root"]>>()
  private readonly own = angularSignal<MessageScrollerState>(
    { currentItem: null, itemsInView: [] },
    {
      equal: (a, b) =>
        a.currentItem === b.currentItem &&
        a.itemsInView.length === b.itemsInView.length &&
        a.itemsInView.every((value, at) => value === b.itemsInView[at]),
    }
  )
  /**
   * Where it is, as the root's `data-*` attributes say it (`state().atBottom`), and where the
   * reader is (`state().currentItem`, `state().itemsInView`).
   */
  readonly state = computed(() => ({ ...this.put.state(), ...this.own() }))
  private readonly props = inputsSignal(this, () => ({
    id: this.kpId() ?? this.generated,
    initial: this.initial(),
    threshold: this.threshold(),
    follow: this.follow(),
    scrollMargin: this.scrollMargin(),
    peek: this.peek(),
    keepPlace: this.keepPlace(),
    labels: this.labels(),
    actionsRef: this.actionsRef(),
    onAtBottomChange: (
      atBottom: boolean,
      details: ChangeNotice<MessageScrollerAtBottomChangeReason>
    ) => this.atBottomChanged.emit({ atBottom, details }),
    onAtTopChange: (atTop: boolean, details: ChangeNotice<MessageScrollerAtTopChangeReason>) =>
      this.atTopChanged.emit({ atTop, details }),
    onCurrentItemChange: (
      value: string | null,
      details: ChangeNotice<MessageScrollerCurrentItemChangeReason>
    ) => this.currentItemChanged.emit({ value, details }),
    onItemsInViewChange: (
      values: readonly string[],
      details: ChangeNotice<MessageScrollerItemsInViewChangeReason>
    ) => this.itemsInViewChanged.emit({ values, details }),
  }))

  ngOnChanges(changes: SimpleChanges): void {
    this.props.bound(changes)
  }

  ngOnInit(): void {
    this.controller = createMessageScroller(this.props())
    this.put(this.controller.root)
    const { state } = this.controller
    if (this.server) this.own.set(state.peek())
    else
      this.destroy.onDestroy(
        effect(() => {
          const next = state.get()
          untracked(() => this.own.set(next))
        })
      )
  }
}

function part(name: "viewport" | "content") {
  const root = inject(KpMessageScroller)
  const put = hostPart()
  return () => put(root.controller[name])
}

@Directive({ selector: "[kpMessageScrollerViewport]" })
export class KpMessageScrollerViewport implements OnInit {
  private readonly init = part("viewport")

  ngOnInit(): void {
    this.init()
  }
}

@Directive({ selector: "[kpMessageScrollerContent]" })
export class KpMessageScrollerContent implements OnInit {
  private readonly init = part("content")

  ngOnInit(): void {
    this.init()
  }
}

/** On a message, or any row of the conversation, as a direct child of the content. */
@Directive({ selector: "[kpMessageScrollerItem]" })
export class KpMessageScrollerItem implements OnInit {
  /** What names this message for `scrollToItem`: its id, which may come after the message is drawn. */
  readonly value = input<string>()
  /**
   * Whether this item begins a turn: added at the end, it is brought to the top of the view and
   * held there while the reply is written under it.
   */
  readonly anchor = input(false, { transform: booleanAttribute })
  private readonly root = inject(KpMessageScroller)
  private readonly put = hostPart()
  private readonly options = inputsSignal(this, () => ({
    value: this.value(),
    anchor: this.anchor(),
  }))

  ngOnChanges(changes: SimpleChanges): void {
    this.options.bound(changes)
  }

  ngOnInit(): void {
    const options = this.options()
    this.put(this.root.controller.item(() => options.get()))
  }
}

@Directive({ selector: "[kpMessageScrollerButton]" })
export class KpMessageScrollerButton implements OnInit {
  /** The end it goes to: the newest message (the default) or the first (`top`). A caller may switch it. */
  readonly direction = input<MessageScrollerDirection>()
  /**
   * How it gets there: as the design's `scroll-behavior` says (`auto`, the default), at once
   * (`instant`) or gliding (`smooth`).
   */
  readonly behavior = input<MessageScrollerBehavior>()
  private readonly root = inject(KpMessageScroller)
  private readonly put = hostPart()
  private readonly options = inputsSignal(this, () => ({
    direction: this.direction(),
    behavior: this.behavior(),
  }))

  ngOnChanges(changes: SimpleChanges): void {
    this.options.bound(changes)
  }

  ngOnInit(): void {
    const options = this.options()
    this.put(this.root.controller.buttonPart(() => options.get()))
  }
}
