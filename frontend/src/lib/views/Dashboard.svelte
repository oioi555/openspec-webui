<script lang="ts">
  import { sortPreferencesStore } from '$lib/state/sortPreferences.svelte.ts';
  import { untrack } from 'svelte';
  import { FolderCog, LayoutDashboard, Calendar, Check, CircleCheckBig, FileText, Folders, History, SquarePen, FlaskConical } from '@lucide/svelte';
  import { Badge } from '$lib/components/ui/badge';
  import { Button } from '$lib/components/ui/button';
  import { Callout } from '$lib/components/shared/callout';
  import { InteractiveCard, SectionHeader, SurfaceCard } from '$lib/components/shared/surface';
  import { ExplorerSortControl, type ExplorerSortMode, compareBySortMode, timestampValue } from '$lib/components/shared/explorer-section';
  import { EmptyState } from '$lib/components/shared/empty-state';
  import { IconBox } from '$lib/components/shared/icon-box';
  import { ItemContextMenu } from '$lib/components/shared/item-context-menu';
  import { TypeIndicator } from '$lib/components/shared/type-indicator';
  import { createItemContextMenuItems, type ItemContextMenuKind } from '$lib/itemContextMenu';
  import { activeChanges, archivedChanges, project, specs, stats } from '$lib/state/appData.svelte.ts';
  import { commandPreferencesStore } from '$lib/state/commandPreferences.svelte.ts';
  import { getChangeCommands, getWorkspaceCommands } from '$lib/commandShortcuts';
  import { getLifecycleSectionState, getPresetProblems } from '$lib/projectPlanningContext';
  import { getLifecycleActions } from '$lib/api';
  import { createLifecycleActionsLoader } from '$lib/lifecycleActionsCore';
  import {
    getProjectSetupNotices,
    getProjectSetupSummary,
    isPointerProject,
    type ProjectSetupNotice,
  } from '$lib/projectSetupSummaryCore';
  import type { LifecycleActionsResult } from '$lib/types/api';
  import { t } from '$lib/i18n';
  import * as m from '$lib/paraglide/messages.js';
  import { localeStore } from '$lib/state/locale.svelte.ts';
  import { layoutStore } from '$lib/state/layout.svelte.ts';
  import { searchStore } from '$lib/state/search.svelte.ts';
  import { tabStore } from '$lib/state/tabs.svelte.ts';
  import { outlineStore } from '$lib/state/outline.svelte.ts';
  import { DASHBOARD_OUTLINE_IDS, dashboardOutlineEntries } from '$lib/outlineEntries';
  import { validationStore } from '$lib/state/validation.svelte.ts';
  import { StatusIndicator } from '$lib/components/shared/status-indicator';
  import VersionBadge from '$lib/components/shared/VersionBadge.svelte';
  import { Progress } from '$lib/components/ui/progress';
  import CommandShortcutBar from '$lib/components/shared/CommandShortcutBar.svelte';
  import { cn, formatChangeName, formatDate } from '$lib/utils';
  import { FIXED_LABELS, getChangeTaskCountLabel, getOtherFileCountLabel, getSpecDeltaCountLabel } from '$lib/uiText';
  import { getTaskProgressIconVariant } from '$lib/visualSemantics';
  import { deriveValidationListIconState, deriveValidationTargetSummary } from '$lib/state/validationCore';
  import { storeDiscoveryStore } from '$lib/state/storeDiscovery.svelte.ts';
  import { resolveActiveStoreRelationship } from '$lib/storeHelpers';
  import StoreRelationshipLine from '$lib/components/project-setup/StoreRelationshipLine.svelte';
  import PlanningContextSections from '$lib/components/project-setup/PlanningContextSections.svelte';
  import { projectStore } from '$lib/state/projects.svelte.ts';

  type TimestampedChange = {
    name: string;
    isArchived?: boolean;
    lastModified?: string | null;
    specDeltaCount: number;
    otherFileCount: number;
    hasProposal?: boolean;
    hasDesign?: boolean;
    taskProgress: {
      done: number;
      total: number;
      percentage: number;
    };
  };

  type TimestampedSpec = {
    name: string;
    lastModified?: string | null;
  };

  type RecentActivityItem = {
    id: string;
    kind: ItemContextMenuKind;
    name: string;
    title: string;
    date: string | null;
    timestamp: number;
    specDeltaCount?: number;
    taskProgress?: { done: number; total: number };
    open: () => void;
  };

  const formatDashboardDate = formatDate;
  const summaryChipClass =
    'flex h-10 items-center gap-2 rounded-md border border-border bg-card pl-2 pr-3 text-left shadow-sm transition-colors hover:border-primary/40 hover:bg-secondary/40';
  const summaryChipLabelClass = 'text-sm text-muted-foreground';
  const summaryChipValueClass = 'text-sm font-semibold tabular-nums text-foreground';
  const summaryButtonClass = 'flex h-full w-full items-center gap-3 px-4 py-3.5 text-left';
  const summaryLabelClass = 'truncate text-sm font-medium text-muted-foreground';
  const summaryValueClass = 'mt-1 text-[1.75rem] font-semibold leading-9 tracking-tight tabular-nums text-foreground';
  const TASK_EDGE_TONES: Record<string, string> = { muted: 'bg-muted-foreground/40', warning: 'bg-warning-solid', success: 'bg-success-solid' };
  const VALIDATION_BADGE_VARIANTS = {
    success: 'success',
    warning: 'warning',
    danger: 'destructive',
    info: 'info',
    muted: 'secondary',
  } as const;

  let activeChangesSortMode = $derived(sortPreferencesStore.get('dashboardActiveChanges'));
  let recentActivitySortMode = $derived(sortPreferencesStore.get('dashboardRecentActivity'));

  function commandPreferencesSnapshot() {
    return {
      commandVisibility: commandPreferencesStore.commandVisibility,
      availability: commandPreferencesStore.availability,
    };
  }

  let workspaceCommands = $derived(getWorkspaceCommands(activeChanges.value, commandPreferencesSnapshot()));

  function changeUpdatedAt(change: TimestampedChange) {
    return change.lastModified ?? null;
  }

  function changeArchivedOrUpdatedAt(change: TimestampedChange) {
    return change.lastModified ?? null;
  }

  function specUpdatedAt(spec: TimestampedSpec) {
    return spec.lastModified ?? null;
  }

  let overallTaskProgress = $derived.by(() => {
    if (stats.value?.overallTaskProgress) {
      return stats.value.overallTaskProgress;
    }

    const allChanges = [...activeChanges.value, ...archivedChanges.value];
    const done = allChanges.reduce((sum, change) => sum + change.taskProgress.done, 0);
    const total = allChanges.reduce((sum, change) => sum + change.taskProgress.total, 0);
    const percentage = total > 0 ? Math.round((done / total) * 100) : 0;

    return { done, total, percentage };
  });
  let taskProgressVariant = $derived(getTaskProgressIconVariant(overallTaskProgress.done, overallTaskProgress.total));

  let recentActivity = $derived.by((): RecentActivityItem[] => {
    const activeItems = activeChanges.value
      .filter((change) => timestampValue(changeUpdatedAt(change)) > 0)
      .map((change) => ({
        id: `active:${change.name}`,
        kind: 'active-change' as const,
        name: change.name,
        title: change.name,
        date: changeUpdatedAt(change),
        timestamp: timestampValue(changeUpdatedAt(change)),
        specDeltaCount: change.specDeltaCount,
        taskProgress: { done: change.taskProgress.done, total: change.taskProgress.total },
        open: () => openActiveChange(change.name),
      }));

    const archivedItems = archivedChanges.value
      .filter((change) => timestampValue(changeArchivedOrUpdatedAt(change)) > 0)
      .map((change) => ({
        id: `archived:${change.name}`,
        kind: 'archived-change' as const,
        name: change.name,
        title: formatChangeName(change.name),
        date: changeArchivedOrUpdatedAt(change),
        timestamp: timestampValue(changeArchivedOrUpdatedAt(change)),
        specDeltaCount: change.specDeltaCount,
        taskProgress: { done: change.taskProgress.done, total: change.taskProgress.total },
        open: () => openArchivedChange(change.name),
      }));

    const specItems = specs.value
      .filter((spec) => timestampValue(specUpdatedAt(spec)) > 0)
      .map((spec) => ({
        id: `spec:${spec.name}`,
        kind: 'spec' as const,
        name: spec.name,
        title: spec.name,
        date: specUpdatedAt(spec),
        timestamp: timestampValue(specUpdatedAt(spec)),
        open: () => openSpec(spec.name),
      }));

    return [...activeItems, ...archivedItems, ...specItems]
      .sort((left, right) => right.timestamp - left.timestamp)
      .slice(0, 12);
  });

  let sortedActiveChanges = $derived.by(() => {
    return [...activeChanges.value].sort(compareBySortMode<TimestampedChange>(activeChangesSortMode));
  });

  let sortedRecentActivity = $derived.by(() => {
    if (recentActivitySortMode === 'name') {
      return [...recentActivity].sort((left, right) => {
        const nameDiff = left.title.localeCompare(right.title);
        return nameDiff !== 0 ? nameDiff : right.timestamp - left.timestamp;
      });
    }
    return recentActivity;
  });

  function openActiveChange(name: string) {
    layoutStore.focusSection('active-changes');
    tabStore.open(`/changes/${encodeURIComponent(name)}`);
  }

  function openArchivedChange(name: string) {
    layoutStore.focusSection('archive');
    tabStore.open(`/changes/${encodeURIComponent(name)}`);
  }

  function openSpec(name: string) {
    tabStore.open(`/specs/${encodeURIComponent(name)}`);
  }

  function searchForSpec(specName: string) {
    searchStore.open(specName);
  }

  function openHomeSurface() {
    layoutStore.setActivityPreset('home');
  }

  function openValidationPanel() {
    layoutStore.setActivityPreset('validate');
  }

  function focusSpecsSection() {
    layoutStore.setActivityPreset('specs');
  }

  function focusArchiveSection() {
    layoutStore.setActivityPreset('archive');
  }

  function changeCommandsFor(change: TimestampedChange) {
    return getChangeCommands({
      isArchived: change.isArchived ?? false,
      specDeltaCount: change.specDeltaCount,
      taskProgress: change.taskProgress,
    }, commandPreferencesSnapshot());
  }

  function validationStatusForActiveChange(name: string) {
    return deriveValidationListIconState(
      'active-change',
      deriveValidationTargetSummary(validationStore, { type: 'change', name }).state,
    );
  }

  function validationStatusForRecentActivity(item: RecentActivityItem) {
    if (item.kind === 'active-change') {
      return deriveValidationListIconState(
        'active-change',
        deriveValidationTargetSummary(validationStore, { type: 'change', name: item.name }).state,
      );
    }

    if (item.kind === 'spec') {
      return deriveValidationListIconState(
        'spec',
        deriveValidationTargetSummary(validationStore, { type: 'spec', name: item.name }).state,
      );
    }

    return null;
  }

  let lifecycleActions = $state<LifecycleActionsResult | null>(null);
  const lifecycleLoader = createLifecycleActionsLoader(getLifecycleActions, (result) => {
    lifecycleActions = result;
  });
  let lifecycleSection = $derived(getLifecycleSectionState(lifecycleActions));

  // Fetch lifecycle actions on load and again whenever the project data refreshes
  // (a config change replaces `project.value`). A stale response never wins.
  $effect(() => {
    const current = project.value;
    untrack(() => (current ? void lifecycleLoader.load() : lifecycleLoader.clear()));
  });

  // Store relationship state
  // Use the active registry project's path (the project root), not the config file path
  let activeRegistryProject = $derived(
    projectStore.projects.find((p) => p.id === projectStore.activeProjectId) ?? null
  );

  // Project Setup summary: the schema and lifecycle action count, plus each
  // setup problem, which opens Project Setup at the section that explains it.
  let projectSetupSummary = $derived(
    getProjectSetupSummary(project.value, lifecycleSection, isPointerProject(project.value))
  );
  let projectSetupNotices = $derived(
    getProjectSetupNotices(
      project.value,
      lifecycleSection,
      getPresetProblems(lifecycleActions),
      isPointerProject(project.value),
    )
  );

  function projectSetupNoticeTitle(notice: ProjectSetupNotice): string {
    switch (notice.kind) {
      case 'invalid-config':
        return FIXED_LABELS.dashboard.invalidConfig;
      case 'migration-needed':
        return FIXED_LABELS.dashboard.migrationNeeded;
      case 'legacy-present':
        return FIXED_LABELS.dashboard.legacyDetected;
      case 'lifecycle-invalid':
        return FIXED_LABELS.dashboard.invalidLifecycleConfig;
      case 'preset-problem':
        return FIXED_LABELS.dashboard.presetProblem;
    }
  }

  function projectSetupNoticeDescription(notice: ProjectSetupNotice, _localeVersion: number): string {
    switch (notice.kind) {
      case 'invalid-config':
        return t(m.dashboard_setup_invalid_config);
      case 'migration-needed':
        return t(m.dashboard_migration_needed_description);
      case 'legacy-present':
        return t(m.dashboard_legacy_present_description);
      case 'lifecycle-invalid':
        return t(m.dashboard_lifecycle_invalid_description);
      case 'preset-problem':
        return t(m.dashboard_preset_problem_description);
    }
  }

  let storeRelationship = $derived(
    resolveActiveStoreRelationship(project.value, activeRegistryProject?.path ?? null, storeDiscoveryStore.stores)
  );


  // Outline: one entry per dashboard card, in display order.
  const dashboardTabId = untrack(() => tabStore.activeTab.id);
  $effect(() => {
    outlineStore.publish(dashboardTabId, {
      entries: dashboardOutlineEntries({
        hasRecentActivity: recentActivity.length > 0,
      }),
      // Project Status reads the shared stores itself, so it needs no payload.
      related: { kind: 'project-status' },
    });
  });
</script>

<svelte:head>
  <title>{project.value?.name ?? FIXED_LABELS.appName} • {FIXED_LABELS.appName}</title>
</svelte:head>

<div class="space-y-6">
  <!-- Header -->
  <div>
    <div class="flex items-start justify-between gap-4">
      <h1 class="flex items-center gap-2 text-2xl font-bold text-foreground flex-wrap">
        <IconBox icon={LayoutDashboard} variant="info" size="lg"/>
        {project.value?.name ?? FIXED_LABELS.appName}
        {#if storeRelationship?.isStoreRoot}
          <Badge variant="secondary" class="text-xs">{t(m.dashboard_store_root_badge)}</Badge>
        {/if}
        <Button
          variant="ghost"
          size="icon"
          class="ml-auto size-7 shrink-0 text-muted-foreground hover:text-foreground"
          aria-label={t(m.projects_panel_open)}
          title={t(m.projects_panel_open)}
          onclick={() => layoutStore.setActivityPreset('projects')}
        >
          <Folders class="h-4 w-4" />
        </Button>
      </h1>
      <VersionBadge />
    </div>

    <div>
      {#if project.value?.description}
        <p class="mt-1 text-muted-foreground">{project.value.description}</p>
      {/if}
    </div>
  </div>

  <!-- Store Relationship Bar (compact single-line, only for pointer/references, not pure Store root) -->
  <!-- Project Setup summary: one line with the Store navigation, then setup problems -->
  {#snippet projectSetupLead()}
    <!-- Opens another tab, so no chevron: a chevron here means a collapsed section -->
    <button
      type="button"
      class="group flex min-w-0 items-center gap-2 rounded-md text-left text-sm"
      data-testid="dashboard-project-setup-summary"
      title={FIXED_LABELS.common.projectSetup}
      onclick={() => tabStore.openProjectSetup()}
    >
      <FolderCog class="h-4 w-4 shrink-0 text-muted-foreground transition-colors group-hover:text-primary" />
      <span class="shrink-0 font-medium text-foreground underline-offset-2 transition-colors group-hover:text-primary group-hover:underline">{FIXED_LABELS.common.projectSetup}</span>
      {#if projectSetupSummary.schema}
        <span class="text-muted-foreground" aria-hidden="true">·</span>
        <span class="min-w-0 truncate text-muted-foreground">{projectSetupSummary.schema}</span>
      {/if}
      {#if projectSetupSummary.lifecycleActionCount !== null}
        <span class="text-muted-foreground" aria-hidden="true">·</span>
        <span class="shrink-0 text-muted-foreground">{t(m.dashboard_setup_lifecycle_count, { count: projectSetupSummary.lifecycleActionCount })}</span>
      {/if}
    </button>
  {/snippet}

  {#if project.value}
    <div class="space-y-3" data-testid="dashboard-project-setup">
      <StoreRelationshipLine references="collapsed" lead={projectSetupLead} />

      {#each projectSetupNotices as notice (notice.kind)}
        <Callout variant={notice.variant} data-testid={`dashboard-setup-notice-${notice.kind}`}>
          <p class="font-medium">{projectSetupNoticeTitle(notice)}</p>
          <p class="mt-1 text-sm">{projectSetupNoticeDescription(notice, localeStore.version)}</p>
          <button
            type="button"
            class="mt-2 text-sm font-medium underline underline-offset-2 hover:no-underline"
            onclick={() => tabStore.openProjectSetup({ initialSection: notice.section })}
          >
            {t(m.dashboard_setup_open)}
          </button>
        </Callout>
      {/each}
    </div>
  {/if}

  <!-- Summary Cards -->
  <!-- Label and value on the left, the part's icon on the right. Columns follow the
       Dashboard's own width, which the side panels narrow, so a label never truncates:
       five cards in one row, else four without Tasks, else a compact row. -->
  <div class="@container">
    <!-- Too narrow for four cards: one compact row that wraps like tags. -->
    <div class="flex flex-wrap gap-2 @[47.5rem]:hidden" data-testid="dashboard-summary-compact">
      <button type="button" class={summaryChipClass} title={t(m.dashboard_active_changes_summary)} onclick={openHomeSurface}>
        <TypeIndicator kind="active-change" format="icon-box" size="sm" />
        <span class={summaryChipLabelClass}>{FIXED_LABELS.dashboard.activeChanges}</span>
        <span class={summaryChipValueClass}>{stats.value?.activeChanges ?? activeChanges.value.length}</span>
      </button>
      <button type="button" class={summaryChipClass} title={t(m.dashboard_archive_summary)} onclick={focusArchiveSection}>
        <TypeIndicator kind="archived-change" format="icon-box" size="sm" />
        <span class={summaryChipLabelClass}>{FIXED_LABELS.common.archive}</span>
        <span class={summaryChipValueClass}>{stats.value?.archivedChanges ?? archivedChanges.value.length}</span>
      </button>
      <button type="button" class={summaryChipClass} title={t(m.dashboard_specs_summary)} onclick={focusSpecsSection}>
        <TypeIndicator kind="spec" format="icon-box" size="sm" />
        <span class={summaryChipLabelClass}>{FIXED_LABELS.common.specs}</span>
        <span class={summaryChipValueClass}>{stats.value?.totalSpecs ?? specs.value.length}</span>
      </button>
      <button type="button" class={summaryChipClass} title={validationStore.dashboardSummary.description} onclick={openValidationPanel}>
        <IconBox icon={FlaskConical} variant={validationStore.dashboardSummary.iconVariant} size="sm" />
        <span class={summaryChipLabelClass}>{FIXED_LABELS.validation.title}</span>
        <Badge variant={VALIDATION_BADGE_VARIANTS[validationStore.dashboardSummary.iconVariant]} class="gap-1 rounded-full px-2 py-0 text-xs font-semibold">
          {#if validationStore.dashboardSummary.iconVariant === 'success'}<Check class="h-3 w-3 shrink-0" />{/if}
          {validationStore.dashboardSummary.primaryValue}
        </Badge>
      </button>
    </div>

    <div class="hidden grid-cols-4 gap-3 @[47.5rem]:grid @[60rem]:grid-cols-5" data-testid="dashboard-summary-cards">
      <InteractiveCard tone="card" class="overflow-hidden p-0">
        <button type="button" class={summaryButtonClass} title={t(m.dashboard_active_changes_summary)} onclick={openHomeSurface}>
          <div class="min-w-0 flex-1">
            <div class={summaryLabelClass}>{FIXED_LABELS.dashboard.activeChanges}</div>
            <div class={summaryValueClass}>{stats.value?.activeChanges ?? activeChanges.value.length}</div>
          </div>
          <TypeIndicator kind="active-change" format="icon-box" size="lg"/>
        </button>
      </InteractiveCard>

      <InteractiveCard tone="card" class="overflow-hidden p-0">
        <button type="button" class={summaryButtonClass} title={t(m.dashboard_archive_summary)} onclick={focusArchiveSection}>
          <div class="min-w-0 flex-1">
            <div class={summaryLabelClass}>{FIXED_LABELS.common.archive}</div>
            <div class={summaryValueClass}>{stats.value?.archivedChanges ?? archivedChanges.value.length}</div>
          </div>
          <TypeIndicator kind="archived-change" format="icon-box" size="lg" />
        </button>
      </InteractiveCard>

      <InteractiveCard tone="card" class="overflow-hidden p-0">
        <button type="button" class={summaryButtonClass} title={t(m.dashboard_specs_summary)} onclick={focusSpecsSection}>
          <div class="min-w-0 flex-1">
            <div class={summaryLabelClass}>{FIXED_LABELS.common.specs}</div>
            <div class={summaryValueClass}>{stats.value?.totalSpecs ?? specs.value.length}</div>
          </div>
          <TypeIndicator kind="spec" format="icon-box" size="lg" />
        </button>
      </InteractiveCard>

      <InteractiveCard tone="card" class="overflow-hidden p-0">
        <button type="button" class={summaryButtonClass} title={validationStore.dashboardSummary.description} onclick={openValidationPanel}>
          <div class="min-w-0 flex-1">
            <div class={summaryLabelClass}>{FIXED_LABELS.validation.title}</div>
            <!-- A state, not a count: a badge instead of a large value, at the value's height. -->
            <div class="mt-1 flex h-9 items-center">
              <Badge variant={VALIDATION_BADGE_VARIANTS[validationStore.dashboardSummary.iconVariant]} class="max-w-full gap-1 truncate rounded-full px-2.5 py-0.5 text-[13px] font-semibold">
                {#if validationStore.dashboardSummary.iconVariant === 'success'}<Check class="h-3.5 w-3.5 shrink-0" />{/if}
                {validationStore.dashboardSummary.primaryValue}
              </Badge>
            </div>
          </div>
          <IconBox icon={FlaskConical} variant={validationStore.dashboardSummary.iconVariant} size="lg" />
        </button>
      </InteractiveCard>

      <!-- Only with room for all five: Active Changes below already shows each change's tasks. -->
      <InteractiveCard tone="card" class="hidden overflow-hidden p-0 @[60rem]:flex" data-testid="dashboard-tasks-card">
        <button type="button" class={cn(summaryButtonClass, 'relative')} onclick={openHomeSurface}>
          <div class="min-w-0 flex-1">
            <div class={summaryLabelClass}>{FIXED_LABELS.dashboard.tasks}<span class="ml-1.5 tabular-nums">{overallTaskProgress.done}/{overallTaskProgress.total}</span></div>
            <div class={summaryValueClass}>
              {overallTaskProgress.percentage}%
            </div>
            <!-- Progress runs along the card's bottom edge, so this card keeps the others' height and weight. -->
            <div class="absolute inset-x-0 bottom-0 h-0.5 bg-secondary" data-testid="dashboard-tasks-edge">
              <div class={cn('h-full transition-all', TASK_EDGE_TONES[taskProgressVariant])} style={`width: ${overallTaskProgress.percentage}%`}></div>
            </div>
          </div>
          <IconBox icon={CircleCheckBig} variant={taskProgressVariant} size="lg" />
        </button>
      </InteractiveCard>
    </div>
  </div>

  <!-- Active Changes -->
  <SurfaceCard id={DASHBOARD_OUTLINE_IDS.activeChanges} shadow="sm">
    <SectionHeader>
      <div class="space-y-2">
        <div class="flex flex-wrap items-start justify-between gap-3">
          <h2 class="flex items-center gap-2 text-lg font-semibold text-foreground">
            <SquarePen class="h-5 w-5 text-muted-foreground" />
            {FIXED_LABELS.dashboard.activeChanges}
          </h2>

          {#if workspaceCommands.length > 0}
            <div class="flex max-w-full justify-end lg:max-w-lg">
              <CommandShortcutBar commands={workspaceCommands} />
            </div>
          {/if}
        </div>

        <div class="flex items-center justify-between gap-3">
          <p class="text-sm text-muted-foreground">{t(m.dashboard_active_changes_description)}</p>
          <ExplorerSortControl value={activeChangesSortMode} onValueChange={(value) => sortPreferencesStore.set('dashboardActiveChanges', value)} ariaLabel={`${FIXED_LABELS.dashboard.activeChanges} ${FIXED_LABELS.explorer.sortBy}`} />
        </div>
      </div>
    </SectionHeader>

    {#if activeChanges.value.length === 0}
      <div class="p-4">
        <EmptyState message={t(m.dashboard_no_active_changes)} icon={SquarePen} />
      </div>
    {:else}
      <div class="flex flex-col gap-2 p-4">
        {#each sortedActiveChanges as change}
          {const changeCommands = $derived(changeCommandsFor(change))}
          {const validationStatus = $derived(validationStatusForActiveChange(change.name))}
          <ItemContextMenu
            items={createItemContextMenuItems({
              kind: 'active-change',
              name: change.name,
              onOpenInNewTab: () => openActiveChange(change.name),
            })}
          >
            <InteractiveCard tone="inset" radius="sm" class="bg-background/60 shadow-none p-0">
              <button
                type="button"
                class="group w-full px-4 py-3 text-left"
                onclick={() => openActiveChange(change.name)}
              >
                <div class="flex items-start gap-3">
                  <div class="flex min-w-0 flex-1 items-center gap-3">
                    <TypeIndicator kind="active-change" format="icon-box" size="md" />
                    <div class="min-w-0 flex-1">
                      <div class="flex flex-wrap items-center gap-2">
                        <div class="truncate font-medium text-foreground">{change.name}</div>
                        {#if change.hasProposal}
                          <Badge variant="outline">{FIXED_LABELS.dashboard.proposal}</Badge>
                        {/if}
                        {#if change.hasDesign}
                          <Badge variant="outline">{FIXED_LABELS.common.design}</Badge>
                        {/if}
                        {#if change.otherFileCount > 0}
                          <Badge variant="outline">{getOtherFileCountLabel(change.otherFileCount)}</Badge>
                        {/if}
                        {#if validationStatus}
                          <StatusIndicator state={validationStatus} format="minimal" showLabel={false} class="shrink-0" />
                        {/if}
                      </div>
                      <div class="mt-1 flex flex-wrap items-center gap-x-3 gap-y-2 text-xs text-muted-foreground">
                        {#if changeUpdatedAt(change)}
                          {const updatedAtLabel = $derived(formatDashboardDate(changeUpdatedAt(change)))}
                          <span class="inline-flex min-w-0 max-w-full items-center gap-1" title={updatedAtLabel}>
                            <Calendar class="h-3.5 w-3.5 shrink-0" />
                            <span class="truncate whitespace-nowrap">{updatedAtLabel}</span>
                          </span>
                        {/if}
                        <span class="flex items-center gap-1"><FileText class="h-3.5 w-3.5" />{getSpecDeltaCountLabel(change.specDeltaCount)}</span>
                        <span class="flex items-center gap-1"><CircleCheckBig class="h-3.5 w-3.5" />{getChangeTaskCountLabel(change.taskProgress.done, change.taskProgress.total)}</span>
                      </div>
                    </div>

                  </div>

                  <div class="flex min-w-45 shrink-0 items-center justify-end">
                    <div class="w-36 min-w-0 shrink-0">
                      <div class="mb-1 flex items-center justify-between text-xs text-muted-foreground">
                        <span>{FIXED_LABELS.common.progress}</span>
                        <span>{change.taskProgress.percentage}%</span>
                      </div>
                      <Progress value={change.taskProgress.percentage} />
                    </div>
                  </div>
                </div>
              </button>

              {#if changeCommands.length > 0}
                <div class="rounded-b-sm border-t border-border/40 bg-secondary/20 px-5 py-2.5">
                  <div class="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <div class="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">{FIXED_LABELS.common.nextStep}</div>
                    <div class="flex max-w-full sm:justify-end">
                      <CommandShortcutBar commands={changeCommands} changeName={change.name} />
                    </div>
                  </div>
                </div>
              {/if}
            </InteractiveCard>
          </ItemContextMenu>
        {/each}
      </div>
    {/if}
  </SurfaceCard>

  {#if recentActivity.length > 0}
    <SurfaceCard id={DASHBOARD_OUTLINE_IDS.recentActivity} shadow="sm">
      <SectionHeader compact={true}>
        <div class="space-y-2">
          <h2 class="flex items-center gap-2 text-lg font-semibold text-foreground">
            <History class="h-5 w-5 text-muted-foreground" />
            {FIXED_LABELS.dashboard.recentActivity}
          </h2>
          <div class="flex items-center justify-between gap-3">
            <p class="text-sm text-muted-foreground">{t(m.dashboard_recent_activity_description)}</p>
            <ExplorerSortControl value={recentActivitySortMode} onValueChange={(value) => sortPreferencesStore.set('dashboardRecentActivity', value)} ariaLabel={`${FIXED_LABELS.dashboard.recentActivity} ${FIXED_LABELS.explorer.sortBy}`} />
          </div>
        </div>
      </SectionHeader>
      <div class="grid gap-2 p-4 sm:grid-cols-2 xl:grid-cols-3">
        {#each sortedRecentActivity as item}
          {const validationStatus = $derived(validationStatusForRecentActivity(item))}
          <ItemContextMenu
            items={createItemContextMenuItems(
              item.kind === 'spec'
                ? {
                    kind: 'spec',
                    name: item.name,
                    onOpenInNewTab: item.open,
                    onSearchRelatedChanges: () => searchForSpec(item.name),
                  }
                : {
                    kind: item.kind,
                    name: item.name,
                    onOpenInNewTab: item.open,
                  },
            )}
          >
            <InteractiveCard tone="inset" radius="sm" class="overflow-hidden shadow-none p-0 {item.kind === 'archived-change' ? 'bg-muted/20' : ''}">
              <button
                type="button"
                class="group flex w-full items-center gap-3 px-4 py-3 text-left"
                onclick={item.open}
              >
                <TypeIndicator kind={item.kind} format="icon-box" size="md" />
                <div class="min-w-0 flex-1">
                  <div class="truncate font-medium text-foreground" title={item.title}>{item.title}</div>
                  <div class="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                    {#if item.date}
                      {const itemDateLabel = $derived(formatDashboardDate(item.date))}
                      <span class="inline-flex min-w-0 max-w-full items-center gap-1" title={itemDateLabel}>
                        <Calendar class="h-3 w-3 shrink-0" />
                        <span class="truncate whitespace-nowrap">{itemDateLabel}</span>
                      </span>
                    {/if}
                    {#if item.specDeltaCount != null}
                      <span class="flex items-center gap-1"><FileText class="h-3 w-3" />{item.specDeltaCount}</span>
                    {/if}
                    {#if item.taskProgress}
                      <span class="flex items-center gap-1"><CircleCheckBig class="h-3 w-3" />{item.taskProgress.done}/{item.taskProgress.total}</span>
                    {/if}
                  </div>
                </div>
                {#if validationStatus}
                  <StatusIndicator state={validationStatus} format="minimal" showLabel={false} class="ml-auto shrink-0" />
                {/if}
              </button>
            </InteractiveCard>
          </ItemContextMenu>
        {/each}
      </div>
    </SurfaceCard>
  {/if}
</div>
