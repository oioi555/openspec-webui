<script lang="ts">
  import { Archive } from '@lucide/svelte';
  import type { Snippet } from 'svelte';
  import type { ChangeSummary } from '$lib/types/api';
  import { formatChangeDate, formatChangeName } from '$lib/utils';
  import { compareArchivedBySortMode, type ExplorerSortMode } from './sort-utils';
  import ExplorerSection from './explorer-section.svelte';
  import ExplorerSectionItem from './explorer-section-item.svelte';
  import * as m from '$lib/paraglide/messages.js';
  import { FIXED_LABELS } from '$lib/uiText';

  interface Props {
    changes: ChangeSummary[];
    onItemSelected?: () => void;
    headerRight?: Snippet;
    headerExtra?: Snippet;
    sortMode?: ExplorerSortMode;
  }

  let {
    changes,
    onItemSelected = () => {},
    headerRight,
    headerExtra,
    sortMode = 'date',
  }: Props = $props();

  let sortedChanges = $derived([...changes].sort(compareArchivedBySortMode(sortMode)));
</script>

<ExplorerSection
  title={FIXED_LABELS.explorer.archive}
  icon={Archive}
  section="archive"
  collapsible={false}
  count={changes.length}
  {headerRight}
  {headerExtra}
  emptyMessage={m.explorer_no_archived_changes()}
>
  {#each sortedChanges as change, index}
    {const changePath = $derived(`/changes/${encodeURIComponent(change.name)}`)}
    <ExplorerSectionItem
      path={changePath}
      section="archive"
      kind="archived-change"
      {onItemSelected}
      class={index === sortedChanges.length - 1 ? 'border-b-0' : ''}
      name={change.name}
      displayName={formatChangeName(change.name)}
      date={formatChangeDate(change) || null}
      specDeltaCount={change.specDeltaCount}
      taskProgress={change.taskProgress}
    />
  {/each}
</ExplorerSection>
