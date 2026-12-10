import assert from 'node:assert/strict';
import { test } from 'node:test';
import { placeMenu } from './menuPlacement';

const viewport = { width: 1000, height: 800 };
const anchor = (left: number, top: number, width = 80, height = 24) => ({ left, top, right: left + width, bottom: top + height, width });
const menu = { width: 240, height: 100 };

test('opens below the trigger, aligned to its start', () => {
  assert.deepEqual(placeMenu(anchor(100, 50), menu, viewport, 'bottom', 'start'), { top: 82, left: 100 });
});

test('shifts left to stay inside the window near the right edge', () => {
  assert.deepEqual(placeMenu(anchor(900, 50), menu, viewport, 'bottom', 'start'), { top: 82, left: 752 });
});

test('never starts left of the window', () => {
  assert.equal(placeMenu(anchor(2, 50), menu, viewport, 'bottom', 'end').left, 8);
});

test('flips above when there is no room below', () => {
  assert.deepEqual(placeMenu(anchor(100, 740), menu, viewport, 'bottom', 'start'), { top: 632, left: 100 });
});

test('opens above when asked and it fits, and stays on the asked side when neither side fits', () => {
  assert.equal(placeMenu(anchor(100, 400), menu, viewport, 'top', 'start').top, 292);
  assert.equal(placeMenu(anchor(100, 50), { width: 240, height: 760 }, viewport, 'bottom', 'start').top, 82);
  assert.equal(placeMenu(anchor(100, 400), { width: 240, height: 900 }, viewport, 'bottom', 'start').top, 432);
});
