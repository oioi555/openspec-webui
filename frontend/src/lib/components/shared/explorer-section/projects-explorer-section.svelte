<script lang="ts">
  import { sortPreferencesStore } from '$lib/state/sortPreferences.svelte.ts';
  import { onMount } from 'svelte';
  import {
    ArrowUpCircle,
    Calendar,
    CircleCheck,
    CircleCheckBig,
    ExternalLink,
    Folder,
    FolderOpen,
    FolderPlus,
    Folders,
    Info,
    LoaderCircle,
    SquarePen,
    Store,
    Trash2,
  } from '@lucide/svelte';
  import { toast } from 'svelte-sonner';
  import { Badge } from '$lib/components/ui/badge';
  import { Button } from '$lib/components/ui/button';
  import { Progress } from '$lib/components/ui/progress';
  import * as ScrollArea from '$lib/components/ui/scroll-area';
  import { EmptyState } from '$lib/components/shared/empty-state';
  import { IconBox } from '$lib/components/shared/icon-box';
  import { ItemContextMenu, type MenuItem } from '$lib/components/shared/item-context-menu';
  import { t } from '$lib/i18n';
  import * as m from '$lib/paraglide/messages.js';
  import { OPENSPEC_STORE_CLI_REFERENCE_URL, OPENSPEC_STORES_GUIDE_URL } from '$lib/openspecDocs';
  import { buildProjectPanelRows, projectActivityLabel, sortProjectPanelRows, type ProjectPanelRow } from '$lib/projectsPanelCore';
  import { layoutStore } from '$lib/state/layout.svelte.ts';
  import { projectStore } from '$lib/state/projects.svelte.ts';
  import { projectSummariesStore } from '$lib/state/projectSummaries.svelte.ts';
  import { indexProjectSummaries } from '$lib/state/projectSummariesCore';
  import { projectVersionStatusStore } from '$lib/state/projectVersionStatus.svelte.ts';
  import { storeDiscoveryStore } from '$lib/state/storeDiscovery.svelte.ts';
  import { mergeUnifiedProjectList } from '$lib/storeHelpers';
  import { FIXED_LABELS } from '$lib/uiText';
  import { cn } from '$lib/utils';
  import ExplorerSortControl from './explorer-sort-control.svelte';
  import type { ExplorerSortMode } from './sort-utils';

  interface Props {
    /** Called after a project was chosen, e.g. to close the narrow drawer. */
    onItemSelected?: () => void;
  }

  let { onItemSelected = () => {} }: Props = $props();

  let sortMode = $derived(sortPreferencesStore.get('projects'));
  let switchingKey = $state<string | null>(null);
  let confirmRemoveId = $state<string | null>(null);
  let removingId = $state<string | null>(null);

  const summaries = $derived(indexProjectSummaries(projectSummariesStore.summaries));
  const rows = $derived(
    sortProjectPanelRows(
      buildProjectPanelRows({
        rows: mergeUnifiedProjectList(projectStore.projects, storeDiscoveryStore.stores),
        summaries,
        versionStatus: projectVersionStatusStore.snapshot?.projects ?? [],
        activeProjectId: projectStore.activeProjectId,
      }),
      sortMode,
    ),
  );

  // Newly registered Stores and missed pushes show up when the panel opens.
  onMount(() => {
    storeDiscoveryStore.refresh();
    void projectSummariesStore.refresh();
  });

  /** One step to switch; Store-only rows are added first, like any project. */
  async function selectRow(row: ProjectPanelRow) {
    if (row.isActive || switchingKey !== null || projectStore.loading) {
      return;
    }

    confirmRemoveId = null;
    switchingKey = row.key;
    try {
      if (row.isStoreOnly || row.projectId === null) {
        await projectStore.addProject(row.canonicalRoot);
      } else {
        await projectStore.bindProject(row.projectId);
      }
      onItemSelected();
    } catch {
      toast.error(
        projectStore.error ?? t(row.isStoreOnly ? m.error_failed_to_add_project : m.error_failed_to_switch_project),
      );
    } finally {
      switchingKey = null;
    }
  }

  function menuItemsFor(row: ProjectPanelRow): MenuItem[] {
    return [
      {
        label: t(m.projects_panel_remove),
        icon: Trash2,
        onSelect: () => {
          confirmRemoveId = row.projectId;
        },
      },
    ];
  }

  async function removeRow(row: ProjectPanelRow) {
    if (!row.projectId || removingId !== null) {
      return;
    }

    removingId = row.projectId;
    try {
      await projectStore.removeProject(row.projectId);
      confirmRemoveId = null;
    } catch {
      toast.error(projectStore.error ?? t(m.error_failed_to_remove_project));
    } finally {
      removingId = null;
    }
  }

  function openAddProject() {
    layoutStore.openOverlay('add-project');
  }

  const rowClass =
    'flex w-full flex-col gap-1.5 border-b border-border/50 px-3 py-2.5 text-left text-muted-foreground transition-colors hover:bg-secondary/70 hover:text-foreground disabled:cursor-wait';
</script>

{#snippet rowButton(row: ProjectPanelRow)}
  <button
    type="button"
    class={cn(rowClass, row.isActive && 'cursor-default bg-primary/10 hover:bg-primary/10')}
    title={row.path}
    aria-current={row.isActive ? 'true' : undefined}
    disabled={switchingKey !== null && switchingKey !== row.key}
    data-testid="projects-row"
    onclick={() => selectRow(row)}
  >
    <span class="flex w-full min-w-0 items-center gap-2">
      {#if switchingKey === row.key}
        <span class="flex size-6 shrink-0 items-center justify-center" aria-label={t(m.projects_panel_switching)}>
          <LoaderCircle class="h-4 w-4 animate-spin text-primary" />
        </span>
      {:else}
        <IconBox
          icon={row.storeId ? Store : row.isActive ? FolderOpen : Folder}
          variant={row.isActive ? 'info' : 'muted'}
          size="sm"
        />
      {/if}
      <span class="min-w-0 flex-1 truncate text-sm font-medium text-foreground">{row.label}</span>
      {#if row.isActive}
        <Badge variant="success" class="shrink-0 px-1.5 py-0 text-[10px]">
          <CircleCheck class="mr-1 h-3 w-3" />{FIXED_LABELS.common.active}
        </Badge>
      {/if}
      <!-- Stays last so the update marks line up across rows. -->
      {#if row.needsUpdate}
        <span
          class="inline-flex shrink-0 text-warning"
          title={t(m.projects_panel_update_available)}
          aria-label={t(m.projects_panel_update_available)}
          data-testid="projects-update-mark"
        >
          <ArrowUpCircle class="h-3.5 w-3.5" />
        </span>
      {/if}
    </span>

    {#if row.storeId || row.pointsToStoreId || row.referenceCount > 0}
      <span class="flex w-full min-w-0 flex-wrap gap-1">
        {#if row.storeId}
          <Badge variant="secondary" class="max-w-full truncate px-1.5 py-0 text-[10px]">{t(m.projects_panel_store_badge, { id: row.storeId })}</Badge>
        {/if}
        {#if row.pointsToStoreId}
          <Badge variant="outline" class="max-w-full truncate px-1.5 py-0 text-[10px]">{t(m.projects_panel_points_to, { id: row.pointsToStoreId })}</Badge>
        {/if}
        {#if row.referenceCount > 0}
          <Badge variant="outline" class="px-1.5 py-0 text-[10px]">{t(m.projects_panel_references_count, { count: row.referenceCount })}</Badge>
        {/if}
      </span>
    {/if}

    <span class="flex w-full min-w-0 items-center gap-3 text-xs" data-testid="projects-progress">
      {#if row.lastActivity}
        <span class="inline-flex min-w-0 items-center gap-0.5" title={projectActivityLabel(row.lastActivity)}>
          <Calendar class="h-3 w-3 shrink-0" />
          <span class="truncate">{projectActivityLabel(row.lastActivity)}</span>
        </span>
      {/if}
      {#if row.progress.kind === 'active'}
        <span
          class="inline-flex items-center gap-0.5 whitespace-nowrap"
          title={t(m.projects_panel_active_changes_title, { count: row.progress.activeChanges })}
        >
          <SquarePen class="h-3 w-3" />{row.progress.activeChanges}
        </span>
        <span
          class="inline-flex items-center gap-0.5 whitespace-nowrap"
          title={t(m.projects_panel_tasks_title, { done: row.progress.done, total: row.progress.total })}
        >
          <CircleCheckBig class="h-3 w-3" />{row.progress.done}/{row.progress.total}
        </span>
        <span class="ml-auto w-14 shrink-0"><Progress value={row.progress.percentage} /></span>
      {:else if row.progress.kind === 'idle'}
        {#if !row.lastActivity}
          <span class="truncate">{t(m.projects_panel_no_active_changes)}</span>
        {/if}
      {:else if row.progress.kind === 'unavailable'}
        <span class="truncate text-warning">{t(m.projects_panel_unavailable)}</span>
      {:else if row.progress.kind === 'pending'}
        <span class="truncate">{t(m.projects_panel_pending)}</span>
      {:else}
        <span class="truncate">{t(m.projects_panel_store_only_hint)}</span>
      {/if}
    </span>

    <!-- The skills label shares the path line, so it costs no extra height. -->
    <span class="flex w-full min-w-0 items-center gap-2 text-[11px] text-muted-foreground/80">
      <span class="min-w-0 flex-1 truncate">{row.path}</span>
      {#if row.skillsScope}
        <span class="shrink-0" data-testid="projects-skills-scope">
          {row.skillsScope === 'shared' ? t(m.projects_panel_skills_shared) : t(m.projects_panel_skills_project)}
        </span>
      {/if}
    </span>
  </button>
{/snippet}

<div class="flex min-h-0 flex-1 flex-col" data-testid="projects-panel">
  <div class="shrink-0 border-b border-border bg-card px-3 py-3">
    <div class="flex min-w-0 items-center gap-2">
      <Folders class="h-4 w-4 shrink-0 text-muted-foreground" />
      <div class="min-w-0 flex-1 truncate text-sm font-semibold uppercase tracking-[0.14em] text-muted-foreground">
        {t(m.projects_panel_title)}
      </div>
      <Badge variant="secondary" class="min-w-5 shrink-0 justify-center px-2 py-0.5 text-[11px] font-medium">
        {rows.length}
      </Badge>
      <div class="shrink-0">
        <ExplorerSortControl
          value={sortMode}
          onValueChange={(value) => sortPreferencesStore.set('projects', value)}
          ariaLabel={`${t(m.projects_panel_title)} ${FIXED_LABELS.explorer.sortBy}`}
        />
      </div>
      <Button
        variant="ghost"
        size="icon"
        class="size-7 shrink-0 text-muted-foreground hover:text-foreground"
        aria-label={t(m.projects_panel_add)}
        title={t(m.projects_panel_add)}
        data-testid="projects-add"
        onclick={openAddProject}
      >
        <FolderPlus class="h-4 w-4" />
      </Button>
    </div>
  </div>

  <ScrollArea.Root class="min-h-0 flex-1" viewportClass="h-full">
    {#if rows.length === 0}
      <EmptyState message={t(m.projects_panel_empty)} icon={Folders} class="px-4 py-6" />
    {:else}
      <ul data-testid="projects-list">
        {#each rows as row (row.key)}
          <li>
            {#if row.removable}
              <ItemContextMenu items={menuItemsFor(row)}>
                {@render rowButton(row)}
              </ItemContextMenu>
            {:else}
              {@render rowButton(row)}
            {/if}

            {#if row.projectId !== null && confirmRemoveId === row.projectId}
              <div
                class="flex flex-col gap-2 border-b border-danger/20 bg-danger-bg/40 px-3 py-2.5 text-xs text-foreground"
                role="alertdialog"
                aria-label={t(m.projects_panel_remove)}
                data-testid="projects-remove-confirm"
              >
                <span>{t(m.projects_panel_remove_confirm, { name: row.label })}</span>
                <span class="flex justify-end gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    class="h-7 px-2 text-xs"
                    disabled={removingId !== null}
                    onclick={() => (confirmRemoveId = null)}
                  >
                    {t(m.projects_panel_cancel)}
                  </Button>
                  <Button
                    variant="destructive"
                    size="sm"
                    class="h-7 px-2 text-xs"
                    disabled={removingId !== null}
                    onclick={() => removeRow(row)}
                  >
                    {#if removingId === row.projectId}
                      <LoaderCircle class="h-3.5 w-3.5 animate-spin" />
                    {/if}
                    {t(m.projects_panel_remove_confirm_action)}
                  </Button>
                </span>
              </div>
            {/if}
          </li>
        {/each}
      </ul>
    {/if}

    <div class="space-y-3 px-3 py-3" data-testid="projects-guidance">
      <button
        type="button"
        class="flex w-full items-center justify-center gap-2 rounded-md border border-dashed border-border px-3 py-2 text-sm text-muted-foreground transition-colors hover:border-primary/40 hover:bg-primary/5 hover:text-foreground"
        onclick={openAddProject}
      >
        <FolderPlus class="h-4 w-4" />
        {t(m.projects_panel_add)}
      </button>

      {#if storeDiscoveryStore.status === 'unavailable'}
        <div class="flex items-start gap-2 rounded-md border border-border/50 bg-muted/30 px-3 py-2 text-xs text-muted-foreground">
          <Info class="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>{t(m.projects_panel_unavailable_stores)}</span>
        </div>
      {/if}

      <p class="text-xs leading-relaxed text-muted-foreground">{t(m.projects_panel_guide)}</p>

      <div class="flex flex-col gap-1.5 text-xs">
        <a
          href={OPENSPEC_STORES_GUIDE_URL}
          target="_blank"
          rel="noopener noreferrer"
          class="inline-flex items-center gap-1 text-muted-foreground transition-colors hover:text-foreground"
        >
          <ExternalLink class="h-3 w-3 shrink-0" />
          {t(m.projects_panel_stores_guide)}
        </a>
        <a
          href={OPENSPEC_STORE_CLI_REFERENCE_URL}
          target="_blank"
          rel="noopener noreferrer"
          class="inline-flex items-center gap-1 text-muted-foreground transition-colors hover:text-foreground"
        >
          <ExternalLink class="h-3 w-3 shrink-0" />
          {t(m.projects_panel_store_cli_reference)}
        </a>
      </div>
    </div>
  </ScrollArea.Root>
</div>
