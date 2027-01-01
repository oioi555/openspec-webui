import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  copyToClipboard,
  formatChangeName,
  formatChangeDate,
  formatDate,
  isArchivedChangeName,
  matchesArchivedChangeName,
  setToast,
} from './utils';

test('formatChangeName removes archived change date prefixes', () => {
  assert.equal(formatChangeName('2026-04-10-refactor-tabbar-vscode-style'), 'refactor-tabbar-vscode-style');
});

test('formatChangeName leaves active change names unchanged', () => {
  assert.equal(formatChangeName('refactor-tabbar-vscode-style'), 'refactor-tabbar-vscode-style');
});

test('formatChangeName only removes a leading archive date prefix', () => {
  assert.equal(formatChangeName('refactor-2026-04-10-tabbar'), 'refactor-2026-04-10-tabbar');
});

test('matchesArchivedChangeName accepts exact archived names', () => {
  assert.equal(matchesArchivedChangeName('2026-04-10-fix-tab-icon', '2026-04-10-fix-tab-icon'), true);
});

test('matchesArchivedChangeName accepts a date-prefixed archive of an original name', () => {
  assert.equal(matchesArchivedChangeName('fix-tab-icon', '2026-04-10-fix-tab-icon'), true);
});

test('matchesArchivedChangeName rejects unrelated archive names', () => {
  assert.equal(matchesArchivedChangeName('fix-tab-icon', '2026-04-10-fix-activity-bar'), false);
});

test('matchesArchivedChangeName preserves date-like prefixes in original names', () => {
  assert.equal(
    matchesArchivedChangeName('2025-12-01-fix-tab-icon', '2026-04-10-2025-12-01-fix-tab-icon'),
    true,
  );
  assert.equal(matchesArchivedChangeName('fix-tab-icon', '2026-04-10-2025-12-01-fix-tab-icon'), false);
});

test('isArchivedChangeName follows refreshed archive names for an open original-name tab', () => {
  const changeName = 'fix-tab-icon';

  assert.equal(isArchivedChangeName(changeName, []), false);
  assert.equal(isArchivedChangeName(changeName, ['2026-04-10-fix-tab-icon']), true);
});

test('formatDate returns canonical local text for valid ISO strings', () => {
  const d = new Date('2026-04-10T12:34:56.000Z');
  const expected = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  assert.equal(formatDate('2026-04-10T12:34:56.000Z'), expected);
});

test('formatDate returns empty string for nullish input', () => {
  assert.equal(formatDate(null), '');
  assert.equal(formatDate(undefined), '');
});

test('formatDate returns empty string for malformed input', () => {
  assert.equal(formatDate('not-a-date'), '');
  assert.equal(formatDate('2026-99-99'), '');
});

test('formatDate zero-pads canonical local date and time parts', () => {
  const d = new Date('2026-01-02T03:04:56.000Z');
  const expected = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  assert.equal(formatDate('2026-01-02T03:04:56.000Z'), expected);
});

test('copyToClipboard writes text to navigator clipboard and reports the result', async () => {
  const clipboardCalls: string[] = [];
  let clipboardBlocked = false;
  const originalNavigator = globalThis.navigator;

  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: {
      clipboard: {
        writeText: async (text: string) => {
          if (clipboardBlocked) throw new Error('blocked');
          clipboardCalls.push(text);
        },
      },
    },
  });

  const successCalls: string[] = [];
  const errorCalls: string[] = [];
  setToast({
    success: (message) => successCalls.push(message),
    error: (message) => errorCalls.push(message),
  });

  try {
    await copyToClipboard('npm install -g openspec-webui@latest', 'OpenSpec WebUI');
    assert.deepEqual(clipboardCalls, ['npm install -g openspec-webui@latest']);
    assert.equal(successCalls.length, 1);
    assert.equal(errorCalls.length, 0);

    clipboardBlocked = true;
    await copyToClipboard('not copied', 'OpenSpec WebUI');
    assert.equal(clipboardCalls.length, 1);
    assert.equal(successCalls.length, 1);
    assert.equal(errorCalls.length, 1);
  } finally {
    if (originalNavigator) {
      Object.defineProperty(globalThis, 'navigator', { configurable: true, value: originalNavigator });
    }
    setToast(null);
  }
});

test('formatChangeDate shows an archive date as the same day in every time zone', () => {
  const original = process.env.TZ;
  const change = { archivedDate: '2026-12-14', lastModified: '2027-01-01T02:00:00.000Z' };
  try {
    for (const zone of ['America/Los_Angeles', 'Asia/Tokyo']) {
      process.env.TZ = zone;
      assert.equal(formatChangeDate(change), '2026-12-14', zone);
    }
    // Without an archive date, the modification time is shown in local time.
    for (const [zone, expected] of [['America/Los_Angeles', '2026-12-31 18:00'], ['Asia/Tokyo', '2027-01-01 11:00']]) {
      process.env.TZ = zone;
      assert.equal(formatChangeDate({ ...change, archivedDate: null }), expected, zone);
    }
  } finally {
    if (original === undefined) {
      delete process.env.TZ;
    } else {
      process.env.TZ = original;
    }
  }
  assert.equal(formatChangeDate({ archivedDate: null, lastModified: null }), '');
});
