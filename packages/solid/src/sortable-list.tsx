import { defined, within } from "@kirana-ui/core"
import type { ChangeDetails, StateOf } from "@kirana-ui/core"
import type { SortableListMoveReason } from "@kirana-ui/core/reasons"
import { createSortableList } from "@kirana-ui/core/sortable-list"
import type {
  SortableList as Controller,
  SortableListItem,
  SortableListMove,
  SortableListProps,
} from "@kirana-ui/core/sortable-list"
import type { Vocabulary } from "@kirana-ui/core/vocabulary"
import { createContext, useContext } from "solid-js"
import type { JSX } from "@solidjs/web"

import { DirectionContext } from "./direction-context.ts"
import { Part, controller, fromSignal, split, toSignal } from "./runtime.tsx"
import type { PartComponentProps } from "./runtime.tsx"

type Parts = Vocabulary["sortableList"]

const Context = createContext<Controller | null>(null)
const ItemContext = createContext<SortableListItem | null>(null)

function useSortableList(): Controller {
  const made = useContext(Context)
  if (!made) throw new Error("A SortableList part must be inside <SortableList.Root>")
  return made
}

export type RootProps = SortableListProps & { children?: JSX.Element }

/** Holds the list and what is said of it; it draws no element. */
function Root(props: RootProps): JSX.Element {
  const direction = useContext(DirectionContext) ?? undefined
  const made = controller(within(createSortableList, { direction }), () => ({
    orientation: props.orientation,
    disabled: props.disabled,
    handle: props.handle,
    message: props.message,
    instructions: props.instructions,
    labels: props.labels,
    onMove: (move: SortableListMove, details: ChangeDetails<SortableListMoveReason>) =>
      props.onMove?.(move, details),
  }))
  return <Context value={made}>{props.children}</Context>
}

export type ListProps = PartComponentProps<"div", StateOf<Parts["list"]>>

const List = (props: ListProps) => <Part of={useSortableList().list} tag="div" {...props} />

export type ItemProps = PartComponentProps<
  "div",
  StateOf<Parts["item"]>,
  {
    /** What the item is: handed back in `onMove` and the messages. */
    value?: unknown
    /** It cannot be picked up. The others still move past it. */
    disabled?: boolean | undefined
    /** What the messages and the handle's name call it, in place of its `aria-label` or its text. */
    label?: string | undefined
  }
>

function Item(props: ItemProps): JSX.Element {
  const [local, rest] = split(props, ["value", "disabled", "label"])
  const options = toSignal(() => ({
    value: local.value,
    disabled: local.disabled,
    label: local.label,
  }))
  const item = useSortableList().item(() => defined(options.get()))
  return (
    <ItemContext value={item}>
      <Part of={item} tag="div" {...rest} />
    </ItemContext>
  )
}

export type HandleProps = PartComponentProps<"button", StateOf<Parts["handle"]>>

function Handle(props: HandleProps): JSX.Element {
  const item = useContext(ItemContext)
  if (!item) throw new Error("<SortableList.Handle> must be inside <SortableList.Item>")
  return <Part of={item.handle} tag="button" {...props} />
}

export type StatusProps = PartComponentProps<"div", StateOf<Parts["status"]>>

/** The live region each step is said in: its text is the list's. */
function Status(props: StatusProps): JSX.Element {
  const made = useSortableList()
  const text = fromSignal(made.message)
  return (
    <Part of={made.status} tag="div" {...props}>
      {text()}
    </Part>
  )
}

export const SortableList = { Root, List, Item, Handle, Status }
