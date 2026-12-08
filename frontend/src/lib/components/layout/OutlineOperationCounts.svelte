<script lang="ts">
  import { t } from '$lib/i18n';
  import * as m from '$lib/paraglide/messages.js';
  import type { DeltaOperationCounts } from '$lib/types/api';
  import { cn } from '$lib/utils';

  interface Props {
    counts: DeltaOperationCounts;
    class?: string;
  }

  let { counts, class: className = '' }: Props = $props();

  // Same tones as the ADDED / MODIFIED / REMOVED headings in rendered deltas.
  const OPERATIONS = [
    { type: 'added', symbol: '+', tone: 'border-info-border bg-info-bg text-info', label: m.outline_op_added },
    { type: 'modified', symbol: '~', tone: 'border-warning-border bg-warning-bg text-warning', label: m.outline_op_modified },
    { type: 'removed', symbol: '−', tone: 'border-danger-border bg-danger-bg text-danger', label: m.outline_op_removed },
    { type: 'renamed', symbol: '→', tone: 'border-border bg-secondary text-muted-foreground', label: m.outline_op_renamed },
  ] as const;
</script>

<span class={cn('inline-flex shrink-0 items-center gap-1', className)}>
  {#each OPERATIONS as operation (operation.type)}
    {#if counts[operation.type]}
      <span
        class={cn('inline-flex min-w-6 items-center justify-center rounded-sm border px-1 font-mono text-[10px] font-semibold leading-4', operation.tone)}
        title={`${t(operation.label)}: ${counts[operation.type]}`}
      >
        {operation.symbol}{counts[operation.type]}
      </span>
    {/if}
  {/each}
</span>
