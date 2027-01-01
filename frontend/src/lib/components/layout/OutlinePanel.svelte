<script lang="ts">
  import { Activity, ArrowDown, ArrowUp, Calendar, ChartGantt, ExternalLink, FileStack, GitBranch, History, FolderCog, LayoutDashboard, ListTree, Settings } from '@lucide/svelte';
  import { Badge } from '$lib/components/ui/badge';
  import { IconBox } from '$lib/components/shared/icon-box';
  import { ExplorerSection } from '$lib/components/shared/explorer-section';
  import { TypeIndicator } from '$lib/components/shared/type-indicator';
  import { t } from '$lib/i18n';
  import * as m from '$lib/paraglide/messages.js';
  import { localFileAction } from '$lib/localFiles';
  import { openLocalFolder } from '$lib/localFileActions';
  import { openChangeAtDelta, openSpecTab } from '$lib/outlineNavigation';
  import { archivedChanges as archivedChangeSummaries } from '$lib/state/appData.svelte.ts';
  import { gitStatusStore } from '$lib/state/gitStatus.svelte.ts';
  import { outlineStore, type AffectedSpecEntry, type OutlineEntry } from '$lib/state/outline.svelte.ts';
  import { projectStore } from '$lib/state/projects.svelte.ts';
  import { tabStore } from '$lib/state/tabs.svelte.ts';
  import { uiPreferencesStore } from '$lib/state/uiPreferences.svelte.ts';
  import type { SpecRelatedChange } from '$lib/types/api';
  import { FIXED_LABELS } from '$lib/uiText';
  import { cn, formatChangeDate, formatChangeName, isArchivedChangeName } from '$lib/utils';
  import GitSection from './GitSection.svelte';
  import OutlineOperationCounts from './OutlineOperationCounts.svelte';
  import ProjectStatusSection from './ProjectStatusSection.svelte';

  interface Props {
    /** Called after an entry was chosen, e.g. to close the narrow overlay. */
    onNavigate?: () => void;
    class?: string;
  }

  let { onNavigate, class: className = '' }: Props = $props();

  let outline = $derived(outlineStore.current);
  let related = $derived(outline.related);
  let plannedChanges = $derived(
    related?.kind === 'spec-history' ? related.changes.filter((change) => !change.isArchived) : [],
  );
  let archivedChanges = $derived(
    related?.kind === 'spec-history' ? related.changes.filter((change) => change.isArchived) : [],
  );
  // Project Status is a fixed set of rows, so it shows no count badge.
  let relatedCount = $derived(
    related?.kind === 'spec-history'
      ? related.changes.length
      : related?.kind === 'affected-specs'
        ? related.specs.length
        : undefined,
  );
  let relatedTitle = $derived(
    related?.kind === 'spec-history'
      ? t(m.outline_history)
      : related?.kind === 'affected-specs'
        ? t(m.outline_affected_specs)
        : t(m.project_status_title),
  );
  let relatedIcon = $derived(
    related?.kind === 'spec-history' ? History : related?.kind === 'affected-specs' ? FileStack : Activity,
  );
  let relatedEmptyMessage = $derived(
    related?.kind === 'spec-history'
      ? t(m.outline_history_empty)
      : related?.kind === 'affected-specs'
        ? t(m.outline_affected_specs_empty)
        : undefined,
  );

  let outlineOpen = $state(true);
  let relatedOpen = $state(true);
  let gitOpen = $state(true);

  // Hidden until the first answer, and for projects without a repository.
  let showGit = $derived(related?.kind === 'project-status');
  let git = $derived(showGit ? gitStatusStore.status : null);
  // The registered project folder, which may sit below the repository root.
  let activeProjectPath = $derived(
    projectStore.projects.find((project) => project.id === projectStore.activeProjectId)?.path ?? null,
  );
  let repository = $derived(git?.kind === 'repository' ? git : null);

  // The minimum height leaves about five file rows, so shorter lists never shrink.
  let gitShrinks = $derived(gitOpen && (repository?.files.length ?? 0) > 5);

  // One answer per project decides whether the section exists; GitSection
  // then keeps it current while the section is open.
  $effect(() => {
    if (showGit) {
      gitStatusStore.sync(projectStore.activeProjectId);
    }
  });

  // The document whose outline is shown, named like its tab.
  let activeTab = $derived(tabStore.activeTab);
  let documentLabel = $derived(
    activeTab.type === 'change'
      ? formatChangeName(activeTab.name)
      : activeTab.type === 'dashboard'
        ? FIXED_LABELS.common.dashboard
        : activeTab.name,
  );
  let documentKind = $derived(
    activeTab.type === 'spec'
      ? ('spec' as const)
      : activeTab.type === 'change'
        ? isArchivedChangeName(activeTab.name, archivedChangeSummaries.value.map((change) => change.name))
          ? ('archived-change' as const)
          : ('active-change' as const)
        : null,
  );

  let tabIcon = $derived(
    activeTab.type === 'settings'
      ? Settings
      : activeTab.type === 'project-setup'
        ? FolderCog
        : activeTab.type === 'timeline'
          ? ChartGantt
          : LayoutDashboard,
  );

  function selectEntry(entry: OutlineEntry) {
    onNavigate?.();
    void outlineStore.select(entry);
  }

  function selectHistory(change: SpecRelatedChange, capability: string) {
    onNavigate?.();
    openChangeAtDelta(change.name, capability);
  }

  function selectAffectedSpec(spec: AffectedSpecEntry) {
    onNavigate?.();
    if (!spec.isNew) {
      openSpecTab(spec.capability);
      return;
    }
    const entry = outlineStore.findEntry(spec.deltaEntryId);
    if (entry) {
      void outlineStore.select(entry);
    }
  }

  const rowClass =
    'flex w-full flex-col gap-1.5 border-b border-border/50 px-3 py-2.5 text-left text-muted-foreground transition-colors hover:bg-secondary/70 hover:text-foreground';
  const groupLabelClass =
    'border-b border-border/50 bg-secondary/10 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground';
</script>

{#snippet historyItem(change: SpecRelatedChange, capability: string)}
  <li>
    <button type="button" class={rowClass} title={change.name} onclick={() => selectHistory(change, capability)}>
      <span class="flex w-full min-w-0 items-center gap-2">
        <TypeIndicator kind={change.isArchived ? 'archived-change' : 'active-change'} format="icon-box" size="sm" />
        <span class="min-w-0 flex-1 truncate text-sm font-medium text-foreground">{change.displayName}</span>
      </span>
      <span class="flex w-full min-w-0 items-center gap-2 text-xs">
        {#if formatChangeDate(change)}
          <span class="inline-flex min-w-0 items-center gap-1">
            <Calendar class="h-3 w-3 shrink-0" />
            <span class="truncate">{formatChangeDate(change)}</span>
          </span>
        {/if}
        <OutlineOperationCounts counts={change.counts} class="ml-auto" />
      </span>
    </button>
  </li>
{/snippet}

{#snippet gitHeader()}
  <span class="flex items-center gap-1">
    {#if repository}
      <span class="flex min-w-0 max-w-40 items-center gap-2 text-xs text-muted-foreground" data-testid="outline-git-branch">
        <span class="min-w-0 truncate font-medium text-foreground" title={repository.branch ?? t(m.git_detached)}>
          {repository.branch ?? repository.head}
        </span>
        {#if repository.ahead}
          <span class="inline-flex shrink-0 items-center text-warning" title={t(m.git_ahead, { count: repository.ahead })}>
            <ArrowUp class="h-3 w-3" />{repository.ahead}
          </span>
        {/if}
        {#if repository.behind}
          <span class="inline-flex shrink-0 items-center text-info" title={t(m.git_behind, { count: repository.behind })}>
            <ArrowDown class="h-3 w-3" />{repository.behind}
          </span>
        {/if}
      </span>
    {/if}
    {#if activeProjectPath && localFileAction(uiPreferencesStore) === 'editor'}
      {const root = $derived(activeProjectPath)}
      <button
        type="button"
        class="flex h-6 w-6 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
        title={t(m.git_open_project)}
        aria-label={t(m.git_open_project)}
        data-testid="outline-git-open-project"
        onclick={() => openLocalFolder(root)}
      >
        <ExternalLink class="h-3.5 w-3.5" />
      </button>
    {/if}
  </span>
{/snippet}

<aside class={cn('flex h-full min-h-0 flex-col bg-card', className)} aria-label={t(m.outline_title)} data-testid="outline-panel">
  <!-- Document identity at the tab bar's height: its 48px row plus the 1px bottom border -->
  <div class="flex h-[49px] shrink-0 items-center gap-2 border-b border-border bg-card px-3">
    {#if documentKind}
      <TypeIndicator kind={documentKind} format="icon-box" size="sm" />
    {:else}
      <IconBox icon={tabIcon} variant="muted" size="sm" />
    {/if}
    <span class="min-w-0 flex-1 truncate text-sm font-semibold text-foreground" title={documentLabel}>{documentLabel}</span>
  </div>

  <!-- A column, so a long Git file list shrinks to fit the panel and scrolls on
       its own; the whole panel scrolls only when there is no room left for it. -->
  <div class="flex min-h-0 flex-1 flex-col divide-y divide-border/70 overflow-y-auto">
    <ExplorerSection
      class="shrink-0"
      title={t(m.outline_title)}
      count={outline.entries.length}
      icon={ListTree}
      open={outlineOpen}
      onToggle={() => (outlineOpen = !outlineOpen)}
      emptyMessage={t(m.outline_empty)}
      emptyIcon={ListTree}
      data-testid="outline-entries"
    >
      <nav aria-label={t(m.outline_title)} class="py-1.5">
        <ul>
          {#each outline.entries as entry (entry.id)}
            {const isCurrent = $derived(outlineStore.currentId === entry.id)}
            <li>
              <button
                type="button"
                class={cn(
                  'relative flex w-full min-w-0 items-center py-1 pr-3 text-left text-sm transition-colors hover:bg-secondary/60 hover:text-foreground',
                  isCurrent ? 'bg-primary/5 text-foreground' : entry.level === 1 ? 'text-foreground/90' : 'text-muted-foreground',
                )}
                style={`padding-left: ${0.75 + (entry.level - 1) * 0.875}rem`}
                aria-current={isCurrent ? 'location' : undefined}
                title={entry.label}
                onclick={() => selectEntry(entry)}
              >
                <span
                  aria-hidden="true"
                  class={cn('absolute inset-y-1 left-0 w-0.5 rounded-full transition-colors', isCurrent ? 'bg-primary' : 'bg-transparent')}
                ></span>
                <span
                  class={cn(
                    'min-w-0 truncate',
                    entry.level > 1 && 'border-l pl-2.5',
                    entry.level > 1 && (isCurrent ? 'border-primary' : 'border-border'),
                    entry.level === 1 && 'font-medium',
                    isCurrent && 'font-semibold',
                  )}
                >{entry.label}</span>
              </button>
            </li>
          {/each}
        </ul>
      </nav>
    </ExplorerSection>

    {#if git && git.kind !== 'none'}
      <ExplorerSection
        class={gitShrinks ? 'flex min-h-[22.5rem] flex-col' : 'shrink-0'}
        contentClass={gitShrinks ? 'flex min-h-0 flex-col' : ''}
        title="Git"
        icon={GitBranch}
        open={gitOpen}
        onToggle={() => (gitOpen = !gitOpen)}
        headerRight={gitHeader}
        data-testid="outline-git"
      >
        <!-- Mounted only while open: the section polls while it is mounted. -->
        {#if gitOpen}
          <GitSection {git} {onNavigate} />
        {/if}
      </ExplorerSection>
    {/if}

    {#if related}
      <ExplorerSection
        class="shrink-0"
        title={relatedTitle}
        count={relatedCount}
        icon={relatedIcon}
        open={relatedOpen}
        onToggle={() => (relatedOpen = !relatedOpen)}
        emptyMessage={relatedEmptyMessage}
        data-testid="outline-related"
      >
        {#if related.kind === 'spec-history'}
          {#if plannedChanges.length > 0}
            <div class={groupLabelClass}>{t(m.outline_history_planned)}</div>
            <ul data-testid="outline-history-planned">
              {#each plannedChanges as change (change.name)}
                {@render historyItem(change, related.capability)}
              {/each}
            </ul>
          {/if}
          {#if archivedChanges.length > 0}
            <div class={groupLabelClass}>{t(m.outline_history_archived)}</div>
            <ul data-testid="outline-history-archived">
              {#each archivedChanges as change (change.name)}
                {@render historyItem(change, related.capability)}
              {/each}
            </ul>
          {/if}
        {:else if related.kind === 'project-status'}
          <ProjectStatusSection {onNavigate} />
        {:else}
          <ul data-testid="outline-affected-specs">
            {#each related.specs as spec (spec.capability)}
              <li>
                <button type="button" class={rowClass} title={spec.capability} onclick={() => selectAffectedSpec(spec)}>
                  <span class="flex w-full min-w-0 items-center gap-2">
                    <TypeIndicator kind="spec" format="icon-box" size="sm" />
                    <span class="min-w-0 flex-1 truncate text-sm font-medium text-foreground">{spec.capability}</span>
                    {#if spec.isNew}
                      <Badge variant="secondary" class="shrink-0 px-1.5 py-0 text-[10px]">{t(m.outline_new_capability)}</Badge>
                    {/if}
                  </span>
                  <span class="flex w-full min-w-0 items-center">
                    <OutlineOperationCounts counts={spec.counts} />
                  </span>
                </button>
              </li>
            {/each}
          </ul>
        {/if}
      </ExplorerSection>
    {/if}
  </div>
</aside>
