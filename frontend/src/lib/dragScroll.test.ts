import assert from 'node:assert/strict';
import { test } from 'node:test';

import { attachDragScroll } from './dragScroll';

/** Just enough of a scroll area: events, sizes, and the captured pointer. */
function createArea(options: { scrollWidth?: number } = {}) {
  const captured: number[] = [];
  const area = Object.assign(new EventTarget(), {
    scrollLeft: 500,
    scrollWidth: options.scrollWidth ?? 2000,
    clientWidth: 800,
    dataset: {} as Record<string, string>,
    setPointerCapture: (pointerId: number) => captured.push(pointerId),
  });
  const pointer = (type: string, clientX: number, extra: object = {}) =>
    area.dispatchEvent(Object.assign(new Event(type), { pointerId: 1, pointerType: 'mouse', button: 0, clientX, ...extra }));
  /** Returns whether a click reached the content. */
  const click = () => area.dispatchEvent(new Event('click', { cancelable: true }));
  return { area, element: area as unknown as HTMLElement, captured, pointer, click };
}

test('dragging right scrolls back by the same distance and swallows the click that ends it', () => {
  const { area, element, captured, pointer, click } = createArea();
  attachDragScroll(element, () => true);
  pointer('pointerdown', 300);
  pointer('pointermove', 420);
  assert.equal(area.scrollLeft, 380);
  assert.deepEqual(captured, [1]);
  assert.ok('dragging' in area.dataset);
  pointer('pointerup', 420);
  assert.ok(!('dragging' in area.dataset));
  assert.equal(click(), false);
  assert.equal(click(), true, 'only one click is swallowed');
});

test('a press that hardly moves stays a click', () => {
  const { area, element, pointer, click } = createArea();
  attachDragScroll(element, () => true);
  pointer('pointerdown', 300);
  pointer('pointermove', 303);
  pointer('pointerup', 303);
  assert.equal(area.scrollLeft, 500);
  assert.equal(click(), true);
});

test('a drag that ends without a click does not swallow a later one', async () => {
  const { element, pointer, click } = createArea();
  attachDragScroll(element, () => true);
  pointer('pointerdown', 300);
  pointer('pointermove', 400);
  pointer('pointerup', 400);
  await new Promise((resolve) => setTimeout(resolve, 5));
  assert.equal(click(), true);
});

test('only the primary mouse button drags, only where allowed, and only when there is something to scroll', () => {
  const cases: Array<[string, Parameters<typeof createArea>[0], boolean, object]> = [
    ['touch', {}, true, { pointerType: 'touch' }],
    ['right button', {}, true, { button: 2 }],
    ['not allowed here', {}, false, {}],
    ['nothing to scroll', { scrollWidth: 800 }, true, {}],
  ];
  for (const [name, options, allowed, extra] of cases) {
    const { area, element, pointer } = createArea(options);
    attachDragScroll(element, () => allowed);
    pointer('pointerdown', 300, extra);
    pointer('pointermove', 400, extra);
    assert.equal(area.scrollLeft, 500, name);
  }
});

test('the returned function removes the behavior', () => {
  const { area, element, pointer } = createArea();
  attachDragScroll(element, () => true)();
  pointer('pointerdown', 300);
  pointer('pointermove', 400);
  assert.equal(area.scrollLeft, 500);
});
