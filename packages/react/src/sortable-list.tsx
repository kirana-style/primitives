import { defined, within } from "@kirana-ui/core"
import type { StateOf } from "@kirana-ui/core"
import { createSortableList } from "@kirana-ui/core/sortable-list"
import type {
  SortableList as Controller,
  SortableListItem,
  SortableListProps,
} from "@kirana-ui/core/sortable-list"
import type { Vocabulary } from "@kirana-ui/core/vocabulary"
import { createContext, useContext, useMemo } from "react"
import type { ReactElement, ReactNode } from "react"

import { DirectionContext } from "./direction-context.ts"
import { parts, useController, useOptions, usePart, useSignal } from "./runtime.tsx"
import type { PartComponentProps } from "./runtime.tsx"

type Parts = Vocabulary["sortableList"]

const Context = createContext<Controller | null>(null)
const ItemContext = createContext<SortableListItem | null>(null)

function useSortableList(part: string): Controller {
  const controller = useContext(Context)
  if (!controller) throw new Error(`<SortableList.${part}> must be inside <SortableList.Root>`)
  return controller
}

export type RootProps = SortableListProps & { children?: ReactNode }

/** Holds the list and what is said of it; it draws no element. */
function Root({
  orientation,
  disabled,
  handle,
  onMove,
  message,
  instructions,
  labels,
  children,
}: RootProps): ReactElement {
  const direction = useContext(DirectionContext) ?? undefined
  const controller = useController<SortableListProps, Controller>(
    within(createSortableList, { direction }),
    { orientation, disabled, handle, onMove, message, instructions, labels }
  )
  return <Context.Provider value={controller}>{children}</Context.Provider>
}

export type ListProps = PartComponentProps<"div", StateOf<Parts["list"]>>

const List = (props: ListProps) => usePart(useSortableList("List").list, "div", props)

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

function Item({ value, disabled, label, ...props }: ItemProps): ReactElement {
  const controller = useSortableList("Item")
  const options = useOptions({ value, disabled, label })
  const item = useMemo(() => controller.item(() => defined(options.get())), [controller, options])
  return <ItemContext.Provider value={item}>{usePart(item, "div", props)}</ItemContext.Provider>
}

export type HandleProps = PartComponentProps<"button", StateOf<Parts["handle"]>>

function Handle(props: HandleProps): ReactElement {
  const item = useContext(ItemContext)
  if (!item) throw new Error("<SortableList.Handle> must be inside <SortableList.Item>")
  return usePart(item.handle, "button", props)
}

export type StatusProps = PartComponentProps<"div", StateOf<Parts["status"]>>

/** The live region each step is said in: its text is the list's. */
function Status(props: StatusProps): ReactElement {
  const controller = useSortableList("Status")
  const text = useSignal(controller.message)
  return usePart(controller.status, "div", { ...props, children: text })
}

export const SortableList = /* @__PURE__ */ parts("SortableList", {
  Root,
  List,
  Item,
  Handle,
  Status,
})
