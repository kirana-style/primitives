/**
 * How much smaller or larger an element is drawn than it is laid out, across and down: a
 * transform's scale on it or on what is around it, such as a popup's entrance from 95%. A
 * distance measured on the screen (`getBoundingClientRect`) divided by it is in the element's
 * own pixels, which its scroll, its offsets and its client size count in. A laid-out size is a
 * whole number (`offsetHeight`), so the answer is near, not exact: far from where it was
 * measured, a distance brought back with it can be a few pixels out. 1 for an element drawn at
 * no size.
 */
export function drawnScale(
  element: HTMLElement,
  drawn: DOMRect = element.getBoundingClientRect()
): { across: number; down: number } {
  return {
    across: drawn.width / element.offsetWidth || 1,
    down: drawn.height / element.offsetHeight || 1,
  }
}
