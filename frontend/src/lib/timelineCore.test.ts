import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';

import {
  barPosition,
  barSide,
  buildChangeRows,
  buildSpecRows,
  buildTimelineAxis,
  changeRowDays,
  dayAt,
  dayCenter,
  dayNumber,
  dayText,
  DAY_SCALE_WIDTH,
  groupChangeRows,
  groupSpecRows,
  isCurrentStep,
  localDay,
  markerCenter,
  MIN_BAR_WIDTH,
  MONTH_SCALE_WIDTH,
  specRowDays,
  type TimelineChange,
} from './timelineCore';

const originalTimeZone = process.env.TZ;

afterEach(() => {
  if (originalTimeZone === undefined) {
    delete process.env.TZ;
  } else {
    process.env.TZ = originalTimeZone;
  }
});

function archived(name: string, options: { created?: string | null; specs?: string[]; modified?: string } = {}): TimelineChange {
  return {
    name,
    isArchived: true,
    createdDate: options.created ?? null,
    archivedDate: name.match(/^\d{4}-\d{2}-\d{2}/)?.[0] ?? null,
    lastModified: options.modified ?? null,
    specNames: options.specs ?? [],
  };
}

function active(name: string, options: { created?: string | null; modified?: string } = {}): TimelineChange {
  return { ...archived(name, options), isArchived: false, archivedDate: null };
}

const names = (changes: readonly TimelineChange[]) => changes.map((change) => change.name);

// --- Days ---

test('day numbers count whole days across leap days, years, and daylight saving', () => {
  assert.equal(dayNumber('2028-03-01') - dayNumber('2028-02-28'), 2);
  assert.equal(dayNumber('2027-03-01') - dayNumber('2027-02-28'), 1);
  assert.equal(dayNumber('2027-01-01') - dayNumber('2026-12-31'), 1);
  assert.equal(dayNumber('2026-11-02') - dayNumber('2026-10-31'), 2);
  assert.equal(dayText(dayNumber('2028-02-29')), '2028-02-29');
});

test('only moments depend on the time zone', () => {
  const moment = '2026-12-14T02:00:00.000Z';
  for (const [zone, expected] of [['America/Los_Angeles', '2026-12-13'], ['Asia/Tokyo', '2026-12-14']]) {
    process.env.TZ = zone;
    assert.equal(dayText(localDay(moment)), expected, zone);
    assert.equal(dayText(dayNumber('2026-12-14')), '2026-12-14', zone);
  }
});

// --- Axis ---

test('the month axis runs from the month of the first date to the month of today', () => {
  const today = dayNumber('2027-01-01');
  const axis = buildTimelineAxis([dayNumber('2026-04-05')], today, 'month');
  assert.equal(axis.steps[0].key, '2026-04');
  assert.equal(axis.steps.at(-1)?.key, '2027-01');
  assert.deepEqual(axis.spans.map((span) => span.key), ['2026', '2027']);
  assert.equal(axis.steps[0].left, 0);
  const end = axis.steps.at(-1)!;
  assert.ok(Math.abs(end.left + end.width - axis.width) < 0.001);
  assert.deepEqual(axis.steps.filter((step) => isCurrentStep(axis, step)).map((step) => step.key), ['2027-01']);
});

test('the day axis has one step per day and month spans', () => {
  const axis = buildTimelineAxis([dayNumber('2026-12-09')], dayNumber('2027-01-01'), 'day');
  assert.equal(axis.steps[0].key, '2026-12-01');
  assert.deepEqual(axis.spans.map((span) => span.key), ['2026-12', '2027-01']);
  assert.equal(axis.steps.length, 31 + 4);
  assert.deepEqual(axis.steps.filter((step) => isCurrentStep(axis, step)).map((step) => step.key), ['2027-01-01']);
});

test('the month scale fills the view as long as months stay readable', () => {
  const today = dayNumber('2027-01-01');
  const axisFor = (viewWidth: number) => buildTimelineAxis([dayNumber('2026-04-05')], today, 'month', viewWidth);
  assert.ok(Math.abs(axisFor(900).width - 900) < 0.001);
  assert.equal(axisFor(200).dayWidth, MONTH_SCALE_WIDTH.min);
  assert.equal(axisFor(5000).dayWidth, MONTH_SCALE_WIDTH.max);
  assert.equal(buildTimelineAxis([today], today, 'day', 5000).dayWidth, DAY_SCALE_WIDTH);
});

test('a date after today extends the axis', () => {
  const axis = buildTimelineAxis([dayNumber('2027-02-03')], dayNumber('2027-01-01'), 'month');
  assert.equal(axis.steps.at(-1)?.key, '2027-02');
  assert.equal(dayText(axis.last), '2027-02-03');
});

test('a position on the axis gives its day back', () => {
  const axis = buildTimelineAxis([dayNumber('2026-04-05')], dayNumber('2027-01-01'), 'day');
  const day = dayNumber('2026-08-15');
  assert.equal(Math.floor(dayAt(axis, dayCenter(axis, day))), day);
  assert.equal(dayAt(axis, -50), axis.start);
  assert.equal(dayAt(axis, axis.width * 2), axis.last + 1);
});

// --- Specs mode ---

const history = [
  archived('2026-12-29-keep-folder-browser', { specs: ['git-status'] }),
  archived('2026-12-14-show-git-worktrees', { specs: ['git-status'] }),
  archived('2026-12-10-add-git-section', { specs: ['git-status', 'outline-panel'] }),
  archived('2026-04-01-add-search', { specs: ['search'] }),
  archived('2026-05-02-add-auth', { specs: ['identity/user-auth'] }),
];

test('specs are listed in the order they first appeared, then by path', () => {
  const rows = buildSpecRows(['outline-panel', 'git-status', 'identity/user-auth', 'search'], history, 'day');
  assert.deepEqual(rows.map((row) => row.spec), ['search', 'identity/user-auth', 'git-status', 'outline-panel']);
});

test('a spec row has a first marker and one marker per later day', () => {
  const [row] = buildSpecRows(['git-status'], history, 'day');
  assert.equal(row.firstDate, '2026-12-10');
  assert.deepEqual(
    row.markers.map((marker) => [marker.key, marker.isFirst]),
    [['2026-12-10', true], ['2026-12-14', false], ['2026-12-29', false]],
  );
});

test('the month scale groups the changes of a month, in archive order', () => {
  const [row] = buildSpecRows(['git-status'], history, 'month');
  assert.equal(row.markers.length, 1);
  assert.equal(row.markers[0].isFirst, true);
  assert.deepEqual(names(row.markers[0].changes), [
    '2026-12-29-keep-folder-browser',
    '2026-12-14-show-git-worktrees',
    '2026-12-10-add-git-section',
  ]);
});

test('spec rows match exact capability paths and need a dated archived change', () => {
  assert.deepEqual(buildSpecRows(['user-auth', 'never-touched'], history, 'day'), []);
  assert.deepEqual(buildSpecRows(['search'], [archived('undated', { specs: ['search'] })], 'day'), []);
});

test('markers sit in the middle of their month but never after today', () => {
  const today = dayNumber('2027-01-01');
  const axis = buildTimelineAxis([dayNumber('2026-04-01')], today, 'month');
  const april = axis.steps[0];
  assert.ok(Math.abs(markerCenter(axis, { key: '2026-04' }) - (april.left + april.width / 2)) < 0.001);
  assert.equal(markerCenter(axis, { key: '2027-01' }), dayCenter(axis, today));
  const days = buildTimelineAxis([dayNumber('2026-12-10')], today, 'day');
  assert.equal(markerCenter(days, { key: '2026-12-14' }), dayCenter(days, dayNumber('2026-12-14')));
});

// --- Changes mode ---

test('active changes come first and run to today, archived ones follow in archive order', () => {
  const today = dayNumber('2027-01-01');
  const rows = buildChangeRows(
    [
      active('old-work', { created: '2026-12-20', modified: '2026-12-21T00:00:00.000Z' }),
      active('add-timeline', { created: '2026-12-30', modified: '2027-01-01T00:00:00.000Z' }),
    ],
    [
      archived('2026-12-09-add-outline', { created: '2026-12-09', modified: '2027-01-01T00:00:00.000Z' }),
      archived('2026-12-10-add-projects-panel', { created: '2026-12-09' }),
    ],
    today,
  );
  assert.deepEqual(names(rows.map((row) => row.change)), [
    'add-timeline',
    'old-work',
    '2026-12-10-add-projects-panel',
    '2026-12-09-add-outline',
  ]);
  assert.deepEqual([dayText(rows[0].startDay), rows[0].endDay, rows[0].endDate], ['2026-12-30', today, null]);
  assert.deepEqual([rows[2].startDate, rows[2].endDate], ['2026-12-09', '2026-12-10']);
});

test('a change without a usable created date covers its archive date only', () => {
  const rows = buildChangeRows([], [
    archived('2026-04-05-add-a'),
    archived('2026-04-04-add-b', { created: '2026-04-05' }),
  ], dayNumber('2027-01-01'));
  for (const row of rows) {
    assert.equal(row.startDay, row.endDay);
    assert.equal(row.startDate, null);
  }
  assert.deepEqual(rows.map((row) => row.endDate), ['2026-04-05', '2026-04-04']);
});

test('an active change without a created date starts on the day it was last modified', () => {
  process.env.TZ = 'Asia/Tokyo';
  const [row] = buildChangeRows([active('no-date', { modified: '2026-12-29T16:00:00.000Z' })], [], dayNumber('2027-01-01'));
  assert.equal(dayText(row.startDay), '2026-12-30');
});

test('bars cover both end days and stay wide enough on the month scale', () => {
  const today = dayNumber('2027-01-01');
  const twoDays = { startDay: dayNumber('2026-12-09'), endDay: dayNumber('2026-12-10') };
  const oneDay = { startDay: dayNumber('2026-12-14'), endDay: dayNumber('2026-12-14') };

  const days = buildTimelineAxis([twoDays.startDay], today, 'day');
  assert.deepEqual(barPosition(days, twoDays), { left: 8 * DAY_SCALE_WIDTH, width: 2 * DAY_SCALE_WIDTH });

  const months = buildTimelineAxis([twoDays.startDay], today, 'month');
  assert.equal(barPosition(months, oneDay).width, MIN_BAR_WIDTH);
  const atTheEnd = { startDay: months.start + 61, endDay: months.start + 61 };
  const position = barPosition(months, atTheEnd);
  assert.ok(position.left + position.width <= months.width);
});

test('a bar is beside the view only when none of it is visible', () => {
  const visible = { left: 100, width: 200 };
  assert.equal(barSide({ left: 20, width: 80 }, visible), 'before');
  assert.equal(barSide({ left: 20, width: 81 }, visible), null);
  assert.equal(barSide({ left: 299, width: 20 }, visible), null);
  assert.equal(barSide({ left: 300, width: 20 }, visible), 'after');
  assert.equal(barSide({ left: 0, width: 10 }, { left: 100, width: 0 }), null);
});

test('the rows report the days they need on the axis', () => {
  const [specRow] = buildSpecRows(['git-status'], history, 'month');
  assert.deepEqual(specRowDays([specRow]).map(dayText).sort(), ['2026-12-10', '2026-12-14', '2026-12-29']);
  const rows = buildChangeRows([], [archived('2026-12-10-a', { created: '2026-12-09' })], dayNumber('2027-01-01'));
  assert.deepEqual(changeRowDays(rows).map(dayText), ['2026-12-09', '2026-12-10']);
});

// --- Order and groups ---

test('specs can be ordered by first appearance or by name', () => {
  const specs = ['search', 'git-status', 'outline-panel', 'identity/user-auth'];
  const order = (by: 'date' | 'name') => buildSpecRows(specs, history, 'month', by).map((row) => row.spec);
  assert.deepEqual(order('date'), ['search', 'identity/user-auth', 'git-status', 'outline-panel']);
  assert.deepEqual(order('name'), ['git-status', 'identity/user-auth', 'outline-panel', 'search']);
});

test('changes can be ordered newest first or by visible name', () => {
  const today = dayNumber('2027-01-01');
  const activeChanges = [active('beta', { modified: '2027-01-01T00:00:00.000Z' })];
  const archivedChanges = [archived('2026-12-10-gamma'), archived('2026-04-01-alpha')];
  const order = (by: 'date' | 'name') =>
    names(buildChangeRows(activeChanges, archivedChanges, today, by).map((row) => row.change));
  assert.deepEqual(order('date'), ['beta', '2026-12-10-gamma', '2026-04-01-alpha']);
  assert.deepEqual(order('name'), ['2026-04-01-alpha', 'beta', '2026-12-10-gamma']);
});

test('spec rows are grouped by the month they first appeared, or by first letter', () => {
  const specs = ['search', 'git-status', 'outline-panel'];
  const groups = (by: 'date' | 'name') => groupSpecRows(buildSpecRows(specs, history, 'day', by), by);
  assert.deepEqual(groups('date'), [
    { key: '2026-04', start: 0, count: 1 },
    { key: '2026-12', start: 1, count: 2 },
  ]);
  assert.deepEqual(groups('name').map((group) => group.key), ['G', 'O', 'S']);
});

test('change rows are grouped as active and by archive month', () => {
  const today = dayNumber('2027-01-01');
  const rows = buildChangeRows(
    [active('beta')],
    [archived('2026-12-10-gamma'), archived('2026-12-09-delta'), archived('2026-04-01-alpha')],
    today,
  );
  assert.deepEqual(groupChangeRows(rows, 'date'), [
    { key: 'active', start: 0, count: 1 },
    { key: '2026-12', start: 1, count: 2 },
    { key: '2026-04', start: 3, count: 1 },
  ]);
  assert.deepEqual(groupChangeRows([], 'date'), []);
});
