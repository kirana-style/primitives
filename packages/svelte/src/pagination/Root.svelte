<script lang="ts">
  import type { ChangeDetails } from "@kirana-ui/core"
  import type { PaginationPageChangeReason } from "@kirana-ui/core/reasons"
  import { createPagination } from "@kirana-ui/core/pagination"

  import Part from "../Part.svelte"
  import { controller } from "../runtime.svelte.ts"
  import { provide } from "./context.ts"
  import type { RootProps } from "./types.ts"

  // `bind:page` is the page shown, from 1.
  let {
    page = $bindable(),
    defaultPage,
    onPageChange,
    count,
    pageSize,
    siblingCount,
    boundaryCount,
    disabled,
    labels,
    id,
    ...rest
  }: RootProps = $props()
  const generated = $props.id()

  function change(next: number, by: ChangeDetails<PaginationPageChangeReason>) {
    onPageChange?.(next, by)
    if (!by.canceled) page = next
  }

  const made = provide(
    controller(createPagination, () => ({
      id: id ?? generated,
      page,
      defaultPage,
      count,
      pageSize,
      siblingCount,
      boundaryCount,
      disabled,
      labels,
      onPageChange: change,
    }))
  )
</script>

<Part of={made.root} tag="nav" {...rest} />
