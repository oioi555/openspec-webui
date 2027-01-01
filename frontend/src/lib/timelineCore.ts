import { compareArchivedChanges } from '../../../src/shared/archive-order.ts';
import type { ExplorerSortMode } from './components/shared/explorer-section/sort-utils';
import type { ChangeSummary } from './types/api';
import { formatChangeName, formatDate } from './utils';

export type TimelineMode = 'specs' | 'changes';
export type TimelineScale = 'month' | 'day';
export type TimelineChange = Pick<
  ChangeSummary,
  'name' | 'isArchived' | 'createdDate' | 'archivedDate' | 'lastModified' | 'specNames'
>;

/** Width of one day in pixels on the day scale. */
export const DAY_SCALE_WIDTH = 28;
/** The month scale fits the whole history into the view, with 48 to 180 pixels for a month of 30 days. */
export const MONTH_SCALE_WIDTH = { min: 1.6, max: 6 };
/** Bars never get narrower than this, so one day can be seen and chosen on the month scale. */
export const MIN_BAR_WIDTH = 12;
/** Empty days after the last one on the day scale, so it does not stick to the edge. */
const DAY_SCALE_PADDING = 3;
const MS_PER_DAY = 86_400_000;

/**
 * A calendar day (`YYYY-MM-DD`) as the number of days since 1970-01-01. Days
 * are never moments, so time zones and daylight saving cannot move them.
 */
export function dayNumber(date: string): number {
  const [year, month, day] = date.split('-').map(Number);
  return Date.UTC(year, month - 1, day) / MS_PER_DAY;
}

/** The calendar day (`YYYY-MM-DD`) of a day number. */
export function dayText(day: number): string {
  return new Date(day * MS_PER_DAY).toISOString().slice(0, 10);
}

/** The day number of the local calendar day of a moment. */
export function localDay(iso: string): number {
  return dayNumber(formatDate(iso).slice(0, 10));
}

function monthStart(day: number): number {
  return dayNumber(`${dayText(day).slice(0, 7)}-01`);
}

function nextMonthStart(day: number): number {
  return monthStart(monthStart(day) + 31);
}

// ---------------------------------------------------------------------------
// Axis
// ---------------------------------------------------------------------------

/** A labelled stretch of the axis: a year, a month, or a day. */
export interface TimelineStretch {
  /** `YYYY`, `YYYY-MM`, or `YYYY-MM-DD`. */
  key: string;
  left: number;
  width: number;
}

export interface TimelineAxis {
  scale: TimelineScale;
  /** Width of one day in pixels. */
  dayWidth: number;
  /** First day on the axis. */
  start: number;
  /** The last day that can hold anything: today, or a later date in the data. */
  last: number;
  today: number;
  width: number;
  /** Lower header line: months or days. */
  steps: TimelineStretch[];
  /** Upper header line: years or months. */
  spans: TimelineStretch[];
  /** Where each month starts, for the vertical lines. */
  monthLines: number[];
}

/**
 * The axis from the month of the earliest day to today, or to a later day in
 * the data. `viewWidth` is the room for it, which the month scale tries to fill.
 */
export function buildTimelineAxis(
  days: readonly number[],
  today: number,
  scale: TimelineScale,
  viewWidth = 0,
): TimelineAxis {
  const start = monthStart(days.reduce((earliest, day) => Math.min(earliest, day), today));
  const last = days.reduce((latest, day) => Math.max(latest, day), today);
  const end = scale === 'month' ? nextMonthStart(last) : last + 1 + DAY_SCALE_PADDING;
  const dayWidth =
    scale === 'day'
      ? DAY_SCALE_WIDTH
      : Math.min(Math.max(viewWidth / (end - start), MONTH_SCALE_WIDTH.min), MONTH_SCALE_WIDTH.max);
  const left = (day: number) => (day - start) * dayWidth;

  const stretches = (keyLength: number, next: (day: number) => number): TimelineStretch[] => {
    const result: TimelineStretch[] = [];
    for (let day = start; day < end; day = next(day)) {
      result.push({
        key: dayText(day).slice(0, keyLength),
        left: left(day),
        width: (Math.min(next(day), end) - day) * dayWidth,
      });
    }
    return result;
  };
  const nextYearStart = (day: number) => dayNumber(`${Number(dayText(day).slice(0, 4)) + 1}-01-01`);

  const months = stretches(7, nextMonthStart);
  return {
    scale,
    dayWidth,
    start,
    last,
    today,
    width: (end - start) * dayWidth,
    steps: scale === 'month' ? months : stretches(10, (day) => day + 1),
    spans: scale === 'month' ? stretches(4, nextYearStart) : months,
    monthLines: months.map((month) => month.left),
  };
}

/** The middle of a day on the axis. */
export function dayCenter(axis: TimelineAxis, day: number): number {
  return (day - axis.start + 0.5) * axis.dayWidth;
}

/** The day at a position on the axis, with its fraction, kept between the first and the last day. */
export function dayAt(axis: TimelineAxis, x: number): number {
  return Math.min(Math.max(axis.start + x / axis.dayWidth, axis.start), axis.last + 1);
}

/** Whether a step of the lower header line contains today. */
export function isCurrentStep(axis: TimelineAxis, step: TimelineStretch): boolean {
  return dayText(axis.today).startsWith(step.key);
}

// ---------------------------------------------------------------------------
// Specs mode
// ---------------------------------------------------------------------------

/** The changes that touched a spec in one month or on one day, depending on the scale. */
export interface TimelineMarker {
  /** `YYYY-MM` or `YYYY-MM-DD`. */
  key: string;
  /** The step in which the spec first appeared. */
  isFirst: boolean;
  /** In the `Date` order of the ARCHIVE section. */
  changes: TimelineChange[];
}

export interface SpecTimelineRow {
  spec: string;
  firstDate: string;
  /** Oldest first. */
  markers: TimelineMarker[];
}

type DatedChange = TimelineChange & { archivedDate: string };

function datedInArchiveOrder(archived: readonly TimelineChange[]): DatedChange[] {
  return archived
    .filter((change): change is DatedChange => Boolean(change.archivedDate))
    .sort(compareArchivedChanges);
}

/**
 * One row per main spec that an archived change touched. By date, the specs
 * are in the order they first appeared.
 */
export function buildSpecRows(
  specs: readonly string[],
  archived: readonly TimelineChange[],
  scale: TimelineScale,
  sortMode: ExplorerSortMode = 'date',
): SpecTimelineRow[] {
  const changesBySpec = new Map<string, DatedChange[]>(specs.map((spec) => [spec, []]));
  for (const change of datedInArchiveOrder(archived)) {
    for (const spec of change.specNames) {
      changesBySpec.get(spec)?.push(change);
    }
  }

  const keyLength = scale === 'month' ? 7 : 10;
  const rows: SpecTimelineRow[] = [];
  for (const [spec, changes] of changesBySpec) {
    const first = changes.at(-1);
    if (!first) {
      continue;
    }
    const markers = new Map<string, DatedChange[]>();
    for (const change of changes) {
      const key = change.archivedDate.slice(0, keyLength);
      markers.set(key, [...(markers.get(key) ?? []), change]);
    }
    rows.push({
      spec,
      firstDate: first.archivedDate,
      markers: [...markers]
        .map(([key, grouped]) => ({ key, isFirst: first.archivedDate.startsWith(key), changes: grouped }))
        .reverse(),
    });
  }

  return rows.sort(
    (a, b) => (sortMode === 'date' ? a.firstDate.localeCompare(b.firstDate) : 0) || a.spec.localeCompare(b.spec),
  );
}

/** The middle of a marker's month or day. The current month ends at the last day, not after it. */
export function markerCenter(axis: TimelineAxis, marker: Pick<TimelineMarker, 'key'>): number {
  if (marker.key.length === 10) {
    return dayCenter(axis, dayNumber(marker.key));
  }
  const start = dayNumber(`${marker.key}-01`);
  const middle = ((start + nextMonthStart(start)) / 2 - axis.start) * axis.dayWidth;
  return Math.min(middle, dayCenter(axis, axis.last));
}

// ---------------------------------------------------------------------------
// Changes mode
// ---------------------------------------------------------------------------

export interface ChangeTimelineRow {
  change: TimelineChange;
  startDay: number;
  endDay: number;
  /** The recorded days as text. Null when the change records none. */
  startDate: string | null;
  endDate: string | null;
}

/** By date: active changes by last modification, newest first, then the archived ones in ARCHIVE order. */
export function buildChangeRows(
  active: readonly TimelineChange[],
  archived: readonly TimelineChange[],
  today: number,
  sortMode: ExplorerSortMode = 'date',
): ChangeTimelineRow[] {
  const activeRows = [...active]
    .sort((a, b) => (b.lastModified ?? '').localeCompare(a.lastModified ?? '') || a.name.localeCompare(b.name))
    .map((change): ChangeTimelineRow => {
      const started = change.createdDate
        ? dayNumber(change.createdDate)
        : change.lastModified
          ? localDay(change.lastModified)
          : today;
      return {
        change,
        startDay: Math.min(started, today),
        endDay: today,
        startDate: change.createdDate,
        endDate: null,
      };
    });

  const archivedRows = datedInArchiveOrder(archived).map((change): ChangeTimelineRow => {
    const endDay = dayNumber(change.archivedDate);
    // `created` can be missing (older changes) or later than the archive date.
    const startDate = change.createdDate && dayNumber(change.createdDate) <= endDay ? change.createdDate : null;
    return {
      change,
      startDay: startDate ? dayNumber(startDate) : endDay,
      endDay,
      startDate,
      endDate: change.archivedDate,
    };
  });

  const rows = [...activeRows, ...archivedRows];
  return sortMode === 'name'
    ? rows.sort((a, b) => formatChangeName(a.change.name).localeCompare(formatChangeName(b.change.name)))
    : rows;
}

export interface BarPosition {
  left: number;
  width: number;
}

/** A bar covers its first and its last day completely. */
export function barPosition(axis: TimelineAxis, row: Pick<ChangeTimelineRow, 'startDay' | 'endDay'>): BarPosition {
  const width = Math.max((row.endDay - row.startDay + 1) * axis.dayWidth, MIN_BAR_WIDTH);
  return { left: Math.min((row.startDay - axis.start) * axis.dayWidth, axis.width - width), width };
}

/** On which side of the visible part of the axis a bar lies, or null when some of it is visible. */
export function barSide(bar: BarPosition, visible: { left: number; width: number }): 'before' | 'after' | null {
  if (visible.width <= 0) {
    return null;
  }
  if (bar.left + bar.width <= visible.left) {
    return 'before';
  }
  return bar.left >= visible.left + visible.width ? 'after' : null;
}

/** Every day that the rows of a mode put on the axis. */
export function specRowDays(rows: readonly SpecTimelineRow[]): number[] {
  return rows.flatMap((row) => row.markers.flatMap((marker) => marker.changes.map((change) => dayNumber(change.archivedDate!))));
}

export function changeRowDays(rows: readonly ChangeTimelineRow[]): number[] {
  return rows.flatMap((row) => [row.startDay, row.endDay]);
}

// ---------------------------------------------------------------------------
// Groups, which the Outline Panel lists
// ---------------------------------------------------------------------------

/** Rows that follow each other and share a month, a first letter, or being active. */
export interface TimelineGroup {
  /** `YYYY-MM`, an upper-case first letter, or `active`. */
  key: string;
  /** Index of the first row. */
  start: number;
  count: number;
}

function groupKeys(keys: readonly string[]): TimelineGroup[] {
  const groups: TimelineGroup[] = [];
  keys.forEach((key, index) => {
    const last = groups.at(-1);
    if (last?.key === key) {
      last.count += 1;
    } else {
      groups.push({ key, start: index, count: 1 });
    }
  });
  return groups;
}

function firstLetter(name: string): string {
  return (Array.from(name)[0] ?? '').toUpperCase();
}

/** By the month in which the specs first appeared, or by first letter. */
export function groupSpecRows(rows: readonly SpecTimelineRow[], sortMode: ExplorerSortMode): TimelineGroup[] {
  return groupKeys(rows.map((row) => (sortMode === 'name' ? firstLetter(row.spec) : row.firstDate.slice(0, 7))));
}

/** Active changes, then archived ones by month; or all of them by first letter. */
export function groupChangeRows(rows: readonly ChangeTimelineRow[], sortMode: ExplorerSortMode): TimelineGroup[] {
  return groupKeys(
    rows.map((row) =>
      sortMode === 'name'
        ? firstLetter(formatChangeName(row.change.name))
        : row.change.isArchived
          ? dayText(row.endDay).slice(0, 7)
          : 'active',
    ),
  );
}
