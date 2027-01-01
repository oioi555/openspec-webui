/** What the order of archived changes depends on. */
export interface ArchivedChangeOrderFields {
  name: string;
  archivedDate: string | null;
  lastModified: string | null;
}

function compareDesc(a: string | null, b: string | null): number {
  return (b ?? '').localeCompare(a ?? '');
}

/**
 * Order archived changes by archive date, newest first. An archive date is a
 * calendar day (`YYYY-MM-DD`), so changes of one day are ordered by
 * `lastModified`, newest first, then by name. File times alone are no order:
 * a clone or a copy rewrites them.
 */
export function compareArchivedChanges(a: ArchivedChangeOrderFields, b: ArchivedChangeOrderFields): number {
  return (
    compareDesc(a.archivedDate, b.archivedDate) ||
    compareDesc(a.lastModified, b.lastModified) ||
    a.name.localeCompare(b.name)
  );
}
