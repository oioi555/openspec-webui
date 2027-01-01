import assert from 'node:assert/strict';
import { afterEach, beforeEach, test } from 'node:test';

import { activityPosition, compareActivity } from './recentActivity';

const originalTimeZone = process.env.TZ;

// The day of a modification is local, so the fixed times below need a fixed zone.
beforeEach(() => {
  process.env.TZ = 'UTC';
});

afterEach(() => {
  if (originalTimeZone === undefined) {
    delete process.env.TZ;
  } else {
    process.env.TZ = originalTimeZone;
  }
});

function order(items: { id: string; archivedDate?: string | null; lastModified?: string | null }[]): string[] {
  return items
    .flatMap((item) => {
      const position = activityPosition(item);
      return position ? [{ id: item.id, ...position }] : [];
    })
    .sort(compareActivity)
    .map((item) => item.id);
}

test('an old archive with new file times stays on its archive date', () => {
  assert.deepEqual(
    order([
      { id: 'old-archive', archivedDate: '2026-12-09', lastModified: '2027-01-01T03:00:00.000Z' },
      { id: 'spec', lastModified: '2026-12-20T03:00:00.000Z' },
    ]),
    ['spec', 'old-archive']
  );
});

test('a change archived today comes before a spec modified yesterday', () => {
  assert.deepEqual(
    order([
      { id: 'spec', lastModified: '2026-12-31T12:00:00.000Z' },
      { id: 'archived-today', archivedDate: '2027-01-01', lastModified: '2026-12-30T12:00:00.000Z' },
    ]),
    ['archived-today', 'spec']
  );
});

test('items of one day keep the order of their file times', () => {
  assert.deepEqual(
    order([
      { id: 'early', archivedDate: '2026-12-14', lastModified: '2026-12-14T01:00:00.000Z' },
      { id: 'late', lastModified: '2026-12-14T05:00:00.000Z' },
    ]),
    ['late', 'early']
  );
});

test('other items use the local day, and an archive date never shifts', () => {
  const item = { lastModified: '2026-12-14T02:00:00.000Z' };
  process.env.TZ = 'America/Los_Angeles';
  assert.equal(activityPosition(item)?.day, '2026-12-13');
  assert.equal(activityPosition({ ...item, archivedDate: '2026-12-14' })?.day, '2026-12-14');
  process.env.TZ = 'Asia/Tokyo';
  assert.equal(activityPosition(item)?.day, '2026-12-14');
  assert.equal(activityPosition({ ...item, archivedDate: '2026-12-14' })?.day, '2026-12-14');
});

test('an item without any date has no position', () => {
  assert.equal(activityPosition({ lastModified: null }), null);
});
