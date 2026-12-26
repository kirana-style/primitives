import { bind, signal } from "../../packages/core/src/index.ts"
import { createMessageScroller } from "../../packages/core/src/message-scroller.ts"
import type {
  MessageScrollerButtonOptions,
  MessageScrollerItemOptions,
  MessageScrollerProps,
  MessageScrollerState,
} from "../../packages/core/src/message-scroller.ts"

/** The page's own elements, in the page already: drawn by whatever draws the page. */
export interface ConversationElements {
  root: HTMLElement
  viewport: HTMLElement
  /** Inside the viewport; the messages are its direct children. */
  content: HTMLElement
  button: HTMLElement
}

export function conversation(elements: ConversationElements, given: MessageScrollerProps) {
  // 1. The props, in a signal of the core's, and the controller made from it.
  const props = signal<MessageScrollerProps>(given)
  const scroller = createMessageScroller(props)

  // 2. What a part is told, in a signal of the core's too: its getter reads that.
  const button = signal<MessageScrollerButtonOptions>({ direction: "bottom" })

  // 3. Each part on its element, then the controller started. Each gives back its undo.
  const stops = [
    bind(elements.root, scroller.root),
    bind(elements.viewport, scroller.viewport),
    bind(elements.content, scroller.content),
    bind(
      elements.button,
      scroller.buttonPart(() => button.get())
    ),
    scroller.mount(),
  ]

  return {
    /** Puts a message at the end; it is bound once it is in the page. */
    add(element: HTMLElement, options: MessageScrollerItemOptions) {
      const told = signal(options)
      elements.content.append(element)
      const unbind = bind(
        element,
        scroller.item(() => told.get())
      )
      stops.push(unbind)
      return {
        /** Its `value` came, or it became an anchor. */
        update: (next: MessageScrollerItemOptions) => told.set(next),
        remove() {
          stops.splice(stops.indexOf(unbind), 1)
          unbind()
          element.remove()
        },
      }
    },
    /** A prop changed: a new object, never a field written on the old one. */
    update: (next: Partial<MessageScrollerProps>) => props.set({ ...props.peek(), ...next }),
    /** The button goes the other way. */
    point: (direction: MessageScrollerButtonOptions["direction"]) => button.set({ direction }),
    /** Where the reader is, copied into the page's own state: once now, then at each change. */
    follow(write: (state: MessageScrollerState) => void) {
      const copy = () => write(scroller.state.peek())
      copy()
      stops.push(scroller.state.subscribe(copy))
    },
    toItem: (value: string) => scroller.scrollToItem(value, { behavior: "instant" }),
    /** Everything undone, the last begun first. */
    dispose() {
      for (const stop of stops.splice(0).reverse()) stop()
    },
  }
}
