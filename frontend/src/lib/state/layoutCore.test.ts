import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  createDefaultLayout,
  getOutlineMaxWidth,
  isStickyActivityPreset,
  MAX_OUTLINE_WIDTH,
  MIN_OUTLINE_WIDTH,
  parsePersistedLayout,
  serializeLayout,
} from './layoutCore';

test('parsePersistedLayout falls back to an open 240px Outline Panel for older stored layouts', () => {
  const layout = parsePersistedLayout(JSON.stringify({ explorerCollapsed: true, rememberedExplorerWidth: 300 }));
  assert.equal(layout.explorerCollapsed, true);
  assert.equal(layout.rememberedExplorerWidth, 300);
  assert.equal(layout.outlineCollapsed, false);
  assert.equal(layout.outlineWidth, 240);
});

test('parsePersistedLayout clamps the stored Outline Panel width', () => {
  assert.equal(parsePersistedLayout(JSON.stringify({ outlineWidth: 10 })).outlineWidth, MIN_OUTLINE_WIDTH);
  assert.equal(parsePersistedLayout(JSON.stringify({ outlineWidth: 9000 })).outlineWidth, MAX_OUTLINE_WIDTH);
});

test('parsePersistedLayout returns defaults for missing or malformed data', () => {
  assert.deepEqual(parsePersistedLayout(null), createDefaultLayout());
  assert.deepEqual(parsePersistedLayout('{not json'), createDefaultLayout());
});

test('serializeLayout round-trips the Outline Panel state', () => {
  const layout = { ...createDefaultLayout(), outlineCollapsed: true, outlineWidth: 320 };
  assert.deepEqual(parsePersistedLayout(serializeLayout(layout)), layout);
});

test('getOutlineMaxWidth keeps the Main Viewer at 300px and the panel at least 180px', () => {
  // 48 activity bar + 280 explorer + 300 main = 628 → 1028 leaves 400
  assert.equal(getOutlineMaxWidth(1028, 280), 400);
  assert.equal(getOutlineMaxWidth(900, 280), 272);
  assert.equal(getOutlineMaxWidth(700, 280), MIN_OUTLINE_WIDTH);
  assert.equal(getOutlineMaxWidth(3000, 0), MAX_OUTLINE_WIDTH);
});

test('the Projects, Specs, Search, and Validate panels stay open across tab changes', () => {
  assert.equal(isStickyActivityPreset('projects'), true);
  assert.equal(isStickyActivityPreset('specs'), true);
  assert.equal(isStickyActivityPreset('search'), true);
  assert.equal(isStickyActivityPreset('validate'), true);
  assert.equal(isStickyActivityPreset('home'), false);
  assert.equal(isStickyActivityPreset('archive'), false);
});

test('parsePersistedLayout ignores a sectionCollapsed saved by earlier versions', () => {
  const layout = parsePersistedLayout(JSON.stringify({
    rememberedExplorerWidth: 320,
    outlineCollapsed: true,
    sectionCollapsed: { 'active-changes': true, archive: true, specs: false, search: true, validate: true },
  }));

  assert.equal('sectionCollapsed' in layout, false);
  assert.equal(layout.rememberedExplorerWidth, 320);
  assert.equal(layout.outlineCollapsed, true);
  assert.equal('sectionCollapsed' in JSON.parse(serializeLayout(layout)), false);
  assert.deepEqual(Object.keys(createDefaultLayout()).sort(), ['explorerCollapsed', 'outlineCollapsed', 'outlineWidth', 'rememberedExplorerWidth']);
});
