<script lang="ts">
  import { sortPreferencesStore } from '$lib/state/sortPreferences.svelte.ts';
  import { CircleCheckBig, Folders, SquarePen } from '@lucide/svelte';
  import {
    ActiveChangesExplorerSection,
    ArchiveExplorerSection,
    ExplorerSortControl,
    ProjectsExplorerSection,
    SearchExplorerSection,
    SpecsTreePanel,
    ValidationExplorerSection,
    type ExplorerSortMode,
  } from '$lib/components/shared/explorer-section';
  import * as ScrollArea from '$lib/components/ui/scroll-area';
  import { Progress } from '$lib/components/ui/progress';
  import { getWorkspaceCommands } from '$lib/commandShortcuts';
  import { activeChanges, archivedChanges, project, stats } from '$lib/state/appData.svelte.ts';
  import { commandPreferencesStore } from '$lib/state/commandPreferences.svelte.ts';
  import { layoutStore } from '$lib/state/layout.svelte.ts';
  import CommandShortcutBar from '$lib/components/shared/CommandShortcutBar.svelte';
  import { FIXED_LABELS } from '$lib/uiText';
  import { t } from '$lib/i18n';
  import * as m from '$lib/paraglide/messages.js';

  interface Props {
    temporary?: boolean;
    onItemSelected?: () => void;
    onRequestClose?: () => void;
  }

  let {
    temporary = false,
    onItemSelected = () => {},
    onRequestClose = () => {},
  }: Props = $props();

  function commandPreferencesSnapshot() {
    return {
      commandVisibility: commandPreferencesStore.commandVisibility,
      availability: commandPreferencesStore.availability,
    };
  }

  let workspaceCommands = $derived(getWorkspaceCommands(activeChanges.value, commandPreferencesSnapshot()));

  // The current project heads the pane; its numbers come from the bound
  // session, which already keeps them live.
  let projectName = $derived(project.value?.name ?? FIXED_LABELS.appName);
  let taskProgress = $derived(stats.value?.overallTaskProgress ?? null);

  function openProjectsPanel() {
    layoutStore.setActivityPreset('projects');
  }

  let activeChangesSortMode = $derived(sortPreferencesStore.get('explorerActiveChanges'));
  let archiveSortMode = $derived(sortPreferencesStore.get('explorerArchive'));

</script>

<aside class="flex h-full min-h-0 flex-col bg-card">
  <!--
    Current-project header at the tab bar's height (its 48px row plus the 1px
    bottom border). With the Activity Bar's top cell it forms one band;
    choosing it opens the Projects panel.
  -->
  <button
    type="button"
    class="group flex h-[49px] w-full shrink-0 items-center gap-2 border-b border-border bg-card px-3 text-left transition-colors hover:bg-secondary/50"
    title={t(m.projects_panel_open)}
    aria-label={`${FIXED_LABELS.common.currentProject}: ${projectName}. ${t(m.projects_panel_open)}`}
    data-testid="current-project-header"
    onclick={openProjectsPanel}
  >
    <span class="flex min-w-0 flex-1 flex-col gap-0.5">
      <span class="truncate text-sm font-semibold text-foreground">{projectName}</span>
      {#if taskProgress}
        <span class="flex min-w-0 items-center gap-2 text-[11px] leading-4 text-muted-foreground">
          <span class="inline-flex items-center gap-0.5 whitespace-nowrap" title={t(m.projects_panel_active_changes_title, { count: activeChanges.value.length })}>
            <SquarePen class="h-3 w-3" />{activeChanges.value.length}
          </span>
          <span class="inline-flex items-center gap-0.5 whitespace-nowrap" title={t(m.projects_panel_tasks_title, { done: taskProgress.done, total: taskProgress.total })}>
            <CircleCheckBig class="h-3 w-3" />{taskProgress.done}/{taskProgress.total}
          </span>
          {#if taskProgress.total > 0}
            <span class="w-10 shrink-0"><Progress value={taskProgress.percentage} /></span>
          {/if}
        </span>
      {/if}
    </span>
    <Folders class="h-4 w-4 shrink-0 text-muted-foreground transition-colors group-hover:text-foreground" />
  </button>

  {#snippet activeChangesExtra()}
    {#if workspaceCommands.length > 0}
      <CommandShortcutBar commands={workspaceCommands} />
    {/if}
  {/snippet}

  {#snippet activeChangesRight()}
    <ExplorerSortControl value={activeChangesSortMode} onValueChange={(value) => sortPreferencesStore.set('explorerActiveChanges', value)} ariaLabel={`${FIXED_LABELS.explorer.activeChanges} ${FIXED_LABELS.explorer.sortBy}`} />
  {/snippet}

  {#snippet archiveRight()}
    <ExplorerSortControl value={archiveSortMode} onValueChange={(value) => sortPreferencesStore.set('explorerArchive', value)} ariaLabel={`${FIXED_LABELS.explorer.archive} ${FIXED_LABELS.explorer.sortBy}`} />
  {/snippet}

  {#if layoutStore.activityPreset === 'projects'}
    <ProjectsExplorerSection {onItemSelected} />
  {:else if layoutStore.activityPreset === 'search'}
    <SearchExplorerSection {onItemSelected} />
  {:else if layoutStore.activityPreset === 'validate'}
    <ValidationExplorerSection {onItemSelected} />
  {:else if layoutStore.activityPreset === 'specs'}
    <SpecsTreePanel {onItemSelected} />
  {:else}
    <ScrollArea.Root class="min-h-0 flex-1" viewportClass="h-full">
      <div class="divide-y divide-border/70">
        <ActiveChangesExplorerSection
          changes={activeChanges.value}
          {onItemSelected}
          headerRight={activeChangesRight}
          headerExtra={activeChangesExtra}
          sortMode={activeChangesSortMode}
        />

        <ArchiveExplorerSection
          changes={archivedChanges.value}
          {onItemSelected}
          headerRight={archiveRight}
          sortMode={archiveSortMode}
        />
      </div>
    </ScrollArea.Root>
  {/if}

</aside>
