/** Movement in pixels from which a press counts as a drag and no longer as a click. */
const DRAG_THRESHOLD = 4;

/**
 * Let the mouse drag a scroll area sideways. A press that starts on a button
 * in the area can drag too; the click that ends such a drag is swallowed, so
 * nothing opens by accident. Touch and pen keep their native scrolling.
 *
 * `canStart` says whether a press at its position may drag. Returns a function
 * that removes the behavior.
 */
export function attachDragScroll(element: HTMLElement, canStart: (event: PointerEvent) => boolean): () => void {
  let press: { pointerId: number; x: number; scrollLeft: number } | null = null;
  let dragging = false;

  function handlePointerDown(event: PointerEvent) {
    dragging = false;
    if (event.pointerType === 'mouse' && event.button === 0 && canStart(event)) {
      press = { pointerId: event.pointerId, x: event.clientX, scrollLeft: element.scrollLeft };
    }
  }

  function handlePointerMove(event: PointerEvent) {
    if (!press || event.pointerId !== press.pointerId) {
      return;
    }
    const moved = event.clientX - press.x;
    if (!dragging) {
      if (Math.abs(moved) < DRAG_THRESHOLD || element.scrollWidth <= element.clientWidth) {
        return;
      }
      dragging = true;
      // From here on the area gets the pointer, also outside its bounds.
      element.setPointerCapture(event.pointerId);
      element.dataset.dragging = '';
    }
    element.scrollLeft = press.scrollLeft - moved;
  }

  function endPress() {
    press = null;
    delete element.dataset.dragging;
    // The click that ends a drag comes before any timer. Without one, for example
    // after a release outside the window, the next click or Enter must count again.
    setTimeout(() => {
      dragging = false;
    });
  }

  function handleClick(event: MouseEvent) {
    if (dragging) {
      dragging = false;
      event.preventDefault();
      event.stopPropagation();
    }
  }

  element.addEventListener('pointerdown', handlePointerDown);
  element.addEventListener('pointermove', handlePointerMove);
  element.addEventListener('pointerup', endPress);
  element.addEventListener('pointercancel', endPress);
  element.addEventListener('click', handleClick, { capture: true });
  return () => {
    element.removeEventListener('pointerdown', handlePointerDown);
    element.removeEventListener('pointermove', handlePointerMove);
    element.removeEventListener('pointerup', endPress);
    element.removeEventListener('pointercancel', endPress);
    element.removeEventListener('click', handleClick, { capture: true });
  };
}
