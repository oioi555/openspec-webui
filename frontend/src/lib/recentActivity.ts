import { timestampValue } from './components/shared/explorer-section/sort-utils';
import { formatDate } from './utils';

/** The day and the time that place an item in Recent Activity. */
export interface ActivityPosition {
  /** Local calendar day, `YYYY-MM-DD`. */
  day: string;
  /** Last modification in milliseconds, which orders the items of one day. */
  timestamp: number;
}

/**
 * Place an item by its archive date or, without one, by the local day of its
 * last modification. Returns null when neither is known.
 */
export function activityPosition(item: { archivedDate?: string | null; lastModified?: string | null }): ActivityPosition | null {
  const day = item.archivedDate || formatDate(item.lastModified).slice(0, 10);
  return day ? { day, timestamp: timestampValue(item.lastModified) } : null;
}

/** Newest day first; within a day, the latest modification first. */
export function compareActivity(a: ActivityPosition, b: ActivityPosition): number {
  return b.day.localeCompare(a.day) || b.timestamp - a.timestamp;
}
