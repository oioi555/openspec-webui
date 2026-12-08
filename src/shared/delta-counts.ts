import type { DeltaOperation, DeltaOperationCounts } from './types.js';

/** Count delta operations by type, leaving zero counts out. */
export function countDeltaOperations(operations: readonly Pick<DeltaOperation, 'type'>[]): DeltaOperationCounts {
  const counts: DeltaOperationCounts = {};
  for (const operation of operations) {
    counts[operation.type] = (counts[operation.type] ?? 0) + 1;
  }
  return counts;
}
