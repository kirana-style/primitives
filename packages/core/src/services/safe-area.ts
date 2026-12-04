/** How long the pointer may rest on its way before the way is no longer kept, in milliseconds. */
export const SAFE_AREA_REST = 300

export interface SafeArea {
  /** The pointer left the trigger here, on its way to the popup. */
  leave(x: number, y: number): void
  /** Whether a point is on the way from where the pointer left to `box`. */
  holds(x: number, y: number, box: DOMRect): boolean
  clear(): void
}

type Point = readonly [number, number]

const cross = (a: Point, b: Point, c: Point) =>
  (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])

function inTriangle(p: Point, a: Point, b: Point, c: Point): boolean {
  const d1 = cross(a, b, p)
  const d2 = cross(b, c, p)
  const d3 = cross(c, a, p)
  const negative = d1 < 0 || d2 < 0 || d3 < 0
  const positive = d1 > 0 || d2 > 0 || d3 > 0
  return !(negative && positive)
}

/**
 * The way from a trigger to its popup. A pointer going to the popup crosses what lies between
 * the two (a menu's rows, the gap under a navigation's trigger, the trigger beside it); none of
 * it may take the pointer for its own, or the popup closes under it. The way is the triangle
 * from where the pointer left the trigger to the popup's near edge, kept while the pointer keeps
 * moving in it.
 */
export function createSafeArea(): SafeArea {
  let from: Point | undefined
  let at = 0

  return {
    leave(x, y) {
      from = [x, y]
      at = performance.now()
    },
    holds(x, y, box) {
      if (!from) return false
      const now = performance.now()
      if (now - at > SAFE_AREA_REST) {
        from = undefined
        return false
      }
      // The popup's edge nearest where the pointer left, a little longer than the popup: a side
      // when the pointer left beside it (a submenu), its top or bottom when it left above or
      // below (a popup under its trigger). Left at a corner, the edge further away.
      const beside = Math.max(box.left - from[0], from[0] - box.right, 0)
      const along = Math.max(box.top - from[1], from[1] - box.bottom, 0)
      if (beside === 0 && along === 0) return false
      let inside: boolean
      if (beside >= along) {
        const edge = from[0] <= box.left ? box.left : box.right
        inside = inTriangle([x, y], from, [edge, box.top - 4], [edge, box.bottom + 4])
      } else {
        const edge = from[1] <= box.top ? box.top : box.bottom
        inside = inTriangle([x, y], from, [box.left - 4, edge], [box.right + 4, edge])
      }
      if (inside) at = now
      else from = undefined
      return inside
    },
    clear() {
      from = undefined
    },
  }
}
