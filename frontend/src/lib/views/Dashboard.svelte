<script lang="ts">
  import { sortPreferencesStore } from '$lib/state/sortPreferences.svelte.ts';
  import { tick, untrack } from 'svelte';
  import { Bookmark, ChevronDown, ChevronRight, LayoutDashboard, Calendar, Check, CircleCheckBig, FileText, Folders, History, SquarePen, FlaskConical, Store, ExternalLink, FilePenLine, Copy } from '@lucide/svelte';
  import { Badge } from '$lib/components/ui/badge';
  import { Button } from '$lib/components/ui/button';
  import { Callout } from '$lib/components/shared/callout';
  import { InteractiveCard, InsetPanel, SectionHeader, SurfaceCard } from '$lib/components/shared/surface';
  import { ExplorerSortControl, type ExplorerSortMode, compareBySortMode, timestampValue } from '$lib/components/shared/explorer-section';
  import * as Collapsible from '$lib/components/ui/collapsible';
  import { EmptyState } from '$lib/components/shared/empty-state';
  import { IconBox } from '$lib/components/shared/icon-box';
  import { ItemContextMenu } from '$lib/components/shared/item-context-menu';
  import { TypeIndicator } from '$lib/components/shared/type-indicator';
  import { createItemContextMenuItems, type ItemContextMenuKind } from '$lib/itemContextMenu';
  import { activeChanges, archivedChanges, project, specs, stats } from '$lib/state/appData.svelte.ts';
  import { commandPreferencesStore } from '$lib/state/commandPreferences.svelte.ts';
  import { getChangeCommands, getWorkspaceCommands } from '$lib/commandShortcuts';
  import {
    getLifecycleSectionState,
    getPlanningConfigTarget,
    getPlanningContextNotice,
    isInvalidPlanningContext,
    isParsedPlanningContext,
    type PlanningConfigTarget,
  } from '$lib/projectPlanningContext';
  import { getLifecycleActions, getStoreCheckout } from '$lib/api';
  import type { LifecycleActionsResult, StoreCheckoutResult } from '$lib/types/api';
  import { localFileAction } from '$lib/localFiles';
  import { openLocalFile, openLocalFileLabel } from '$lib/localFileActions';
  import { uiPreferencesStore } from '$lib/state/uiPreferences.svelte.ts';
  import { t } from '$lib/i18n';
  import * as m from '$lib/paraglide/messages.js';
  import { localeStore } from '$lib/state/locale.svelte.ts';
  import { layoutStore } from '$lib/state/layout.svelte.ts';
  import { searchStore } from '$lib/state/search.svelte.ts';
  import { tabStore } from '$lib/state/tabs.svelte.ts';
  import { outlineStore } from '$lib/state/outline.svelte.ts';
  import { DASHBOARD_OUTLINE_IDS, dashboardOutlineEntries, planningSubsectionId, type PlanningSubsection } from '$lib/outlineEntries';
  import { validationStore } from '$lib/state/validation.svelte.ts';
  import { StatusIndicator } from '$lib/components/shared/status-indicator';
  import MarkdownRenderer from '$lib/components/shared/MarkdownRenderer.svelte';
  import VersionBadge from '$lib/components/shared/VersionBadge.svelte';
  import { Progress } from '$lib/components/ui/progress';
  import CommandShortcutBar from '$lib/components/shared/CommandShortcutBar.svelte';
  import { cn, formatChangeName, formatDate } from '$lib/utils';
  import { FIXED_LABELS, getChangeTaskCountLabel, getOtherFileCountLabel, getSpecDeltaCountLabel, getWorkflowSchemaFallbackLabel } from '$lib/uiText';
  import { getTaskProgressIconVariant } from '$lib/visualSemantics';
  import { deriveValidationListIconState, deriveValidationTargetSummary } from '$lib/state/validationCore';
  import { storeDiscoveryStore } from '$lib/state/storeDiscovery.svelte.ts';
  import { resolveStoreRelationship, resolveStoreRoot, mergeUnifiedProjectList } from '$lib/storeHelpers';
  import {
    createStoreCheckoutLoader,
    deriveDedicatedStoreLine,
    needsStoreCheckout,
    resolvePlanningStoreTarget,
  } from '$lib/storeCheckoutCore';
  import { OPENSPEC_STORES_GUIDE_URL } from '$lib/openspecDocs';
  import { projectStore } from '$lib/state/projects.svelte.ts';
  import { toast } from 'svelte-sonner';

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
  let legacyProjectDocOpen = $state(false);
  let referencesOpen = $state(false);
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

  async function openDocumentation() {
    await tick();
    document.getElementById(DASHBOARD_OUTLINE_IDS.planningContext)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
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

  let planningContext = $derived(project.value?.planningContext ?? null);
  let parsedPlanningContext = $derived.by(() =>
    isParsedPlanningContext(planningContext) ? planningContext : null
  );
  let invalidPlanningContext = $derived.by(() =>
    isInvalidPlanningContext(planningContext) ? planningContext : null
  );
  let lifecycleActions = $state<LifecycleActionsResult | null>(null);
  let lifecycleRequest = 0;
  let lifecycleSection = $derived(getLifecycleSectionState(lifecycleActions));
  let openConfigLabel = $derived.by(() => {
    void localeStore.version;
    return openLocalFileLabel();
  });
  let openConfigOpensEditor = $derived(localFileAction(uiPreferencesStore) === 'editor');

  // Fetch lifecycle actions on load and again whenever the project data refreshes
  // (a config change replaces `project.value`). A stale response never wins.
  $effect(() => {
    const current = project.value;
    const request = ++lifecycleRequest;
    if (!current) {
      lifecycleActions = null;
      return;
    }
    getLifecycleActions()
      .then((result) => {
        if (request === lifecycleRequest) lifecycleActions = result;
      })
      .catch(() => {
        if (request === lifecycleRequest) lifecycleActions = { status: 'unavailable' };
      });
  });

  function openConfigAt(target: PlanningConfigTarget | null) {
    if (target) {
      openLocalFile(target.path, target.line);
    }
  }

  let legacyProjectDoc = $derived(project.value?.legacyProjectDoc ?? null);
  let migrationState = $derived(project.value?.migrationState ?? 'config-only');
  let hasArtifactRules = $derived((parsedPlanningContext?.artifactRules.length ?? 0) > 0);
  let planningContextNotice = $derived(
    project.value
      ? getPlanningContextNotice(
          { migrationState, planningContext: project.value.planningContext },
          localeStore.version,
        )
      : { variant: null, title: '' }
  );

  // Store relationship state
  // Use the active registry project's path (the project root), not the config file path
  let activeRegistryProject = $derived(
    projectStore.projects.find((p) => p.id === projectStore.activeProjectId) ?? null
  );

  let storeRelationship = $derived.by(() => {
    if (!project.value || !activeRegistryProject) return null;
    const rel = resolveStoreRelationship(
      {
        path: activeRegistryProject.path,
        pointerStoreId: project.value.pointerStoreId ?? null,
        pointerStoreCheckout: project.value.pointerStoreCheckout ?? null,
        referenceStoreIds: project.value.referenceStoreIds ?? [],
      },
      storeDiscoveryStore.stores,
    );
    return rel.hasRelationship ? rel : null;
  });

  // Dedicated store checkouts (OpenSpec 2.4.0+): only the CLI knows where the
  // project's own checkout is. Shared pointers never ask.
  let storeCheckoutAnswer = $state<StoreCheckoutResult | null>(null);
  const storeCheckoutLoader = createStoreCheckoutLoader(getStoreCheckout, (answer) => {
    storeCheckoutAnswer = answer;
  });
  let pointerStoreCheckout = $derived(storeRelationship?.pointerStoreCheckout ?? null);
  let dedicatedStoreLine = $derived(deriveDedicatedStoreLine(pointerStoreCheckout, storeCheckoutAnswer));
  let storeCheckoutProjectId = $derived(activeRegistryProject?.id ?? null);

  // Ask on load, on a project switch, and whenever the project data refreshes
  // (a config change replaces `project.value`).
  $effect(() => {
    void project.value;
    const projectId = storeCheckoutProjectId;
    if (projectId && needsStoreCheckout(pointerStoreCheckout)) {
      untrack(() => storeCheckoutLoader.load(projectId));
    } else {
      untrack(() => storeCheckoutLoader.clear());
    }
  });

  // A bind or unbind in a terminal writes under `openspec/.local/`, which the
  // file watcher ignores, so ask again when the page becomes visible.
  $effect(() => {
    const onVisibilityChange = () => {
      const projectId = storeCheckoutProjectId;
      if (document.visibilityState === 'visible' && projectId && needsStoreCheckout(pointerStoreCheckout)) {
        void storeCheckoutLoader.load(projectId);
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  });

  // Fix 7: compute merged rows once for pointer and reference lookups
  let mergedRows = $derived(
    mergeUnifiedProjectList(projectStore.projects, storeDiscoveryStore.stores)
  );

  // Only a shared pointer resolves through the registered checkout's row.
  let pointerStoreRow = $derived.by(() => {
    if (!storeRelationship?.pointerStoreId || storeRelationship.pointerStoreCheckout !== 'shared') return null;
    return mergedRows.find((r) => r.storeId === storeRelationship?.pointerStoreId) ?? null;
  });

  async function handleOpenPlanningStore() {
    const rel = storeRelationship;
    if (!rel) return;

    const target = resolvePlanningStoreTarget(
      { id: rel.pointerStoreId, checkout: rel.pointerStoreCheckout },
      dedicatedStoreLine,
      mergedRows,
      storeDiscoveryStore.stores,
    );
    if (!target) {
      // Store not resolved from discovery
      if (rel.pointerStoreId) toast.error(t(m.dashboard_store_not_found, { storeId: rel.pointerStoreId }));
      return;
    }

    // Already a registered project - just bind it
    if (target.projectId) {
      try {
        await projectStore.bindProject(target.projectId);
      } catch {
        toast.error(t(m.error_failed_to_switch_project));
      }
      return;
    }

    // Not a WebUI project yet - add it, which also activates it
    try {
      await projectStore.addProject(target.path);
    } catch {
      toast.error(t(m.error_failed_to_add_project));
    }
  }

  async function handleOpenReferencedStore(storeId: string) {
    const storeRoot = resolveStoreRoot(storeId, [], storeDiscoveryStore.stores);
    if (!storeRoot) {
      toast.error(t(m.dashboard_store_not_found, { storeId }));
      return;
    }

    // Check if already registered
    const existingRow = mergedRows.find((r) => r.storeId === storeId);

    if (existingRow?.projectId) {
      try {
        await projectStore.bindProject(existingRow.projectId);
      } catch {
        toast.error(t(m.error_failed_to_switch_project));
      }
      return;
    }

    try {
      await projectStore.addProject(storeRoot);
    } catch {
      toast.error(t(m.error_failed_to_add_project));
    }
  }


  // Planning context subsections in the same branches the template renders.
  let shownPlanningSubsections = $derived.by(() => {
    const shown: PlanningSubsection[] = [];
    if (parsedPlanningContext) {
      shown.push('aiContext', 'artifactRules', 'workflowSchema');
      if (lifecycleSection.kind !== 'hidden') shown.push('lifecycleActions');
    } else if (invalidPlanningContext) {
      shown.push('parseErrors', 'rawConfig');
    }
    if (legacyProjectDoc) shown.push('legacyProjectDoc');
    return shown;
  });

  // Outline: one entry per dashboard card, in display order.
  const dashboardTabId = untrack(() => tabStore.activeTab.id);
  $effect(() => {
    outlineStore.publish(dashboardTabId, {
      entries: dashboardOutlineEntries({
        hasRecentActivity: recentActivity.length > 0,
        hasPlanningContext: Boolean(planningContext),
        planningSubsections: shownPlanningSubsections,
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
  {#if storeRelationship && (storeRelationship.pointerStoreId || dedicatedStoreLine || storeRelationship.referenceStoreIds.length > 0)}
    <SurfaceCard shadow="sm" class="p-0 overflow-hidden" role="navigation" aria-label={FIXED_LABELS.dashboard.storeRelationship}>
      <Collapsible.Root open={referencesOpen} onOpenChange={(open) => (referencesOpen = open)}>
        <div class="flex flex-wrap items-center gap-3 px-4 py-3">
          <!-- Pointer store segment -->
          {#if dedicatedStoreLine}
            <!-- Dedicated checkout or invalid declaration: resolved by the CLI, never the registered checkout -->
            {@const declaredStoreId = storeRelationship.pointerStoreId}
            {#if dedicatedStoreLine.kind === 'bound'}
              <Store class="h-4 w-4 shrink-0 text-primary" />
              <div class="flex min-w-0 flex-1 flex-col gap-0.5">
                <div class="flex min-w-0 items-center gap-2">
                  <span class="min-w-0 truncate text-sm font-medium text-foreground">{declaredStoreId}</span>
                  <Badge variant="outline" class="shrink-0 px-1.5 py-0 text-[10px]">{t(m.dashboard_store_dedicated_badge)}</Badge>
                </div>
                <span class="min-w-0 truncate font-mono text-xs text-muted-foreground" title={dedicatedStoreLine.path}>
                  {dedicatedStoreLine.path}
                </span>
              </div>
              <Button variant="default" size="sm" class="shrink-0" onclick={handleOpenPlanningStore}>
                <Store class="mr-1.5 h-4 w-4" />
                {t(m.dashboard_open_planning_store)}
              </Button>
            {:else}
              <Store class="h-4 w-4 shrink-0 text-muted-foreground" />
              <div class="flex min-w-0 flex-1 flex-col gap-1">
                <div class="flex min-w-0 flex-wrap items-center gap-2">
                  {#if declaredStoreId}
                    <span class="min-w-0 truncate text-sm font-medium text-muted-foreground">{declaredStoreId}</span>
                  {/if}
                  {#if pointerStoreCheckout === 'dedicated'}
                    <Badge variant="outline" class="shrink-0 px-1.5 py-0 text-[10px]">{t(m.dashboard_store_dedicated_badge)}</Badge>
                  {/if}
                  <span class="text-xs text-muted-foreground">
                    {#if dedicatedStoreLine.kind === 'checking'}
                      {t(m.dashboard_store_checkout_checking, { storeId: declaredStoreId ?? '' })}
                    {:else if dedicatedStoreLine.kind === 'unbound'}
                      {t(m.dashboard_store_checkout_unbound)}
                    {:else if dedicatedStoreLine.kind === 'broken'}
                      {t(m.dashboard_store_checkout_broken)}
                    {:else if dedicatedStoreLine.kind === 'error'}
                      {t(m.dashboard_store_checkout_error)}
                    {:else if declaredStoreId}
                      {t(m.dashboard_store_checkout_unavailable, { storeId: declaredStoreId })}
                    {:else}
                      {t(m.dashboard_store_checkout_unavailable_no_id)}
                    {/if}
                  </span>
                </div>
                {#if dedicatedStoreLine.kind === 'unbound' || dedicatedStoreLine.kind === 'broken' || dedicatedStoreLine.kind === 'error'}
                  <!-- The CLI's own message; its agent-facing fix text is never shown -->
                  <span class="text-xs text-muted-foreground" data-testid="store-checkout-cli-message">{dedicatedStoreLine.message}</span>
                {/if}
                {#if dedicatedStoreLine.kind === 'unbound' || dedicatedStoreLine.kind === 'broken'}
                  <!-- Terminal guidance only: the WebUI never binds, unbinds, or creates a checkout -->
                  <div class="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground" data-testid="store-checkout-terminal-guidance">
                    <span>
                      {dedicatedStoreLine.kind === 'unbound'
                        ? t(m.dashboard_store_checkout_unbound_hint)
                        : t(m.dashboard_store_checkout_broken_hint)}
                    </span>
                    {#if dedicatedStoreLine.kind === 'broken'}
                      <code class="rounded bg-muted px-1.5 py-0.5 font-mono text-foreground">openspec store unbind</code>
                    {/if}
                    <code class="rounded bg-muted px-1.5 py-0.5 font-mono text-foreground">openspec store bind &lt;path&gt;</code>
                  </div>
                {/if}
              </div>
              <a
                href={OPENSPEC_STORES_GUIDE_URL}
                target="_blank"
                rel="noopener noreferrer"
                class="inline-flex shrink-0 items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
              >
                <ExternalLink class="h-3 w-3" />
                {t(m.dashboard_store_unavailable_link)}
              </a>
            {/if}
          {:else if storeRelationship.pointerStoreId}
            {#if pointerStoreRow}
              <Store class="h-4 w-4 shrink-0 text-primary" />
              <span class="min-w-0 flex-1 truncate text-sm font-medium text-foreground" title={pointerStoreRow.path}>
                {pointerStoreRow.label}
              </span>
              <Button variant="default" size="sm" class="shrink-0" onclick={handleOpenPlanningStore}>
                <Store class="mr-1.5 h-4 w-4" />
                {t(m.dashboard_open_planning_store)}
              </Button>
            {:else}
              <!-- Pointer declared but not resolved from discovery -->
              <Store class="h-4 w-4 shrink-0 text-muted-foreground" />
              <span class="min-w-0 truncate text-sm font-medium text-muted-foreground">
                {storeRelationship.pointerStoreId}
              </span>
              <span class="inline-flex items-center gap-1 text-xs text-muted-foreground">
                {#if storeDiscoveryStore.status === 'unavailable'}
                  {t(m.dashboard_store_discovery_unavailable, { storeId: storeRelationship.pointerStoreId })}
                {:else}
                  {t(m.dashboard_store_not_found, { storeId: storeRelationship.pointerStoreId })}
                {/if}
              </span>
              <a
                href={OPENSPEC_STORES_GUIDE_URL}
                target="_blank"
                rel="noopener noreferrer"
                class="inline-flex shrink-0 items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
              >
                <ExternalLink class="h-3 w-3" />
                {t(m.dashboard_store_unavailable_link)}
              </a>
            {/if}
          {/if}

          <!-- References trigger (right-aligned) -->
          {#if storeRelationship.referenceStoreIds.length > 0}
            <Collapsible.Trigger
              class="ml-auto inline-flex shrink-0 items-center gap-1.5 rounded-md px-2 py-1 text-sm text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
              aria-label={t(m.dashboard_references_count, { count: storeRelationship.referenceStoreIds.length })}
            >
              {#if referencesOpen}
                <ChevronDown class="h-4 w-4" />
              {:else}
                <ChevronRight class="h-4 w-4" />
              {/if}
              <Badge variant="secondary" class="text-xs">
                {t(m.dashboard_references_count, { count: storeRelationship.referenceStoreIds.length })}
              </Badge>
            </Collapsible.Trigger>
          {/if}
        </div>

        <!-- Expanded reference list -->
        {#if storeRelationship.referenceStoreIds.length > 0}
          <Collapsible.Content>
            <div class="border-t border-border/50 px-4 py-3 space-y-2">
              {#each storeRelationship.referenceStoreIds as refStoreId}
                {@const refRow = mergedRows.find((r) => r.storeId === refStoreId) ?? null}
                {#if refRow}
                  <div class="flex items-center justify-between gap-3">
                    <div class="flex min-w-0 items-center gap-2">
                      <Store class="h-4 w-4 shrink-0 text-muted-foreground" />
                      <span class="min-w-0 truncate text-sm font-medium text-foreground">{refRow.label}</span>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      class="shrink-0"
                      onclick={() => handleOpenReferencedStore(refStoreId)}
                    >
                      {FIXED_LABELS.common.open}
                    </Button>
                  </div>
                {:else}
                  <!-- Reference declared but not resolved from discovery -->
                  <div class="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                    <Store class="h-4 w-4 shrink-0" />
                    <span class="font-medium">{refStoreId}</span>
                    <span class="text-xs">
                      {#if storeDiscoveryStore.status === 'unavailable'}
                        {t(m.dashboard_store_discovery_unavailable, { storeId: refStoreId })}
                      {:else}
                        {t(m.dashboard_store_not_found, { storeId: refStoreId })}
                      {/if}
                    </span>
                    <a
                      href={OPENSPEC_STORES_GUIDE_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      class="inline-flex shrink-0 items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
                    >
                      <ExternalLink class="h-3 w-3" />
                      {t(m.dashboard_store_unavailable_link)}
                    </a>
                  </div>
                {/if}
              {/each}
            </div>
          </Collapsible.Content>
        {/if}
      </Collapsible.Root>
    </SurfaceCard>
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
          {@const changeCommands = changeCommandsFor(change)}
          {@const validationStatus = validationStatusForActiveChange(change.name)}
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
                          {@const updatedAtLabel = formatDashboardDate(changeUpdatedAt(change))}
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
          {@const validationStatus = validationStatusForRecentActivity(item)}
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
                      {@const itemDateLabel = formatDashboardDate(item.date)}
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

  <!-- Planning Context -->
  {#if planningContext}
    <SurfaceCard id={DASHBOARD_OUTLINE_IDS.planningContext} shadow="sm">
      <SectionHeader>
        <div class="flex flex-wrap items-start justify-between gap-3">
          <h2 class="flex items-center gap-2 text-lg font-semibold text-foreground">
            <Bookmark class="h-5 w-5 text-muted-foreground" />
            {FIXED_LABELS.dashboard.planningContext}
          </h2>
          <Button variant="ghost" size="sm" onclick={openDocumentation}>
            <Bookmark class="h-4 w-4" />
            {FIXED_LABELS.dashboard.focusSection}
          </Button>
        </div>
      </SectionHeader>
      <div class="space-y-6 px-6 py-4">
        <div class="space-y-2">
          <p class="text-sm text-muted-foreground">
            {t(m.dashboard_planning_uses, { path: planningContext.source.path })}
          </p>

          {#if planningContextNotice.variant === 'error'}
            <Callout variant={planningContextNotice.variant}>
              <p class="font-medium">{planningContextNotice.title}</p>
              <p class="mt-1 text-sm">
                {t(m.dashboard_invalid_config_description)}
              </p>
            </Callout>
          {:else if planningContextNotice.variant === 'warning'}
            <Callout variant={planningContextNotice.variant}>
              <p class="font-medium">{planningContextNotice.title}</p>
              <p class="mt-1 text-sm">
                {t(m.dashboard_migration_needed_description)}
              </p>
            </Callout>
          {:else if planningContextNotice.variant === 'info'}
            <Callout variant={planningContextNotice.variant}>
              <p>{t(m.dashboard_legacy_present_description)}</p>
            </Callout>
          {/if}
        </div>

        {#if parsedPlanningContext}
          <section id={planningSubsectionId('aiContext')} class="space-y-3 scroll-mt-4">
            <div class="flex items-start justify-between gap-3">
              <div>
                <h3 class="text-sm font-semibold uppercase tracking-[0.14em] text-muted-foreground">{FIXED_LABELS.dashboard.aiContext}</h3>
                <p class="mt-1 text-sm text-muted-foreground">{t(m.dashboard_ai_context_description)}</p>
              </div>
              <Button
                variant="ghost"
                size="sm"
                class="h-7 w-7 shrink-0 p-0"
                title={openConfigLabel}
                aria-label={`${openConfigLabel}: ${FIXED_LABELS.dashboard.aiContext}`}
                onclick={() => openConfigAt(getPlanningConfigTarget(parsedPlanningContext, 'context'))}
              >
                {#if openConfigOpensEditor}<FilePenLine class="h-4 w-4" />{:else}<Copy class="h-4 w-4" />{/if}
              </Button>
            </div>

            {#if parsedPlanningContext.aiContext}
              <InsetPanel>
                <MarkdownRenderer content={parsedPlanningContext.aiContext} sourcePath={parsedPlanningContext.source.path} />
              </InsetPanel>
            {:else}
              <InsetPanel dashed class="text-sm text-muted-foreground">
                {t(m.dashboard_no_ai_context)}
              </InsetPanel>
            {/if}
          </section>

          <section id={planningSubsectionId('artifactRules')} class="space-y-3 scroll-mt-4">
            <div class="flex items-start justify-between gap-3">
              <div>
                <h3 class="text-sm font-semibold uppercase tracking-[0.14em] text-muted-foreground">{FIXED_LABELS.dashboard.artifactRules}</h3>
                <p class="mt-1 text-sm text-muted-foreground">{t(m.dashboard_artifact_rules_description)}</p>
              </div>
              <Button
                variant="ghost"
                size="sm"
                class="h-7 w-7 shrink-0 p-0"
                title={openConfigLabel}
                aria-label={`${openConfigLabel}: ${FIXED_LABELS.dashboard.artifactRules}`}
                onclick={() => openConfigAt(getPlanningConfigTarget(parsedPlanningContext, 'rules'))}
              >
                {#if openConfigOpensEditor}<FilePenLine class="h-4 w-4" />{:else}<Copy class="h-4 w-4" />{/if}
              </Button>
            </div>

            {#if hasArtifactRules}
              <div class="space-y-3">
                {#each parsedPlanningContext.artifactRules as ruleSection}
                  <InsetPanel>
                    <div class="flex items-center gap-2">
                      <Badge variant="outline">{ruleSection.artifactId}</Badge>
                      <span class="text-sm font-medium text-foreground">{ruleSection.title}</span>
                    </div>

                    <div class="mt-3 space-y-3">
                      {#each ruleSection.items as item}
                        <div>
                          <div class="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">{item.label}</div>
                          <div class="mt-1 rounded-md bg-secondary/50 px-3 py-2 text-sm whitespace-pre-wrap text-foreground">{item.value}</div>
                        </div>
                      {/each}
                    </div>
                  </InsetPanel>
                {/each}
              </div>
            {:else}
              <InsetPanel dashed class="text-sm text-muted-foreground">
                {t(m.dashboard_no_artifact_rules)}
              </InsetPanel>
            {/if}
          </section>

          <section id={planningSubsectionId('workflowSchema')} class="space-y-3 scroll-mt-4">
            <div class="flex items-start justify-between gap-3">
              <div>
                <h3 class="text-sm font-semibold uppercase tracking-[0.14em] text-muted-foreground">{FIXED_LABELS.dashboard.workflowSchema}</h3>
                <p class="mt-1 text-sm text-muted-foreground">{t(m.dashboard_workflow_schema_description)}</p>
              </div>
              <Button
                variant="ghost"
                size="sm"
                class="h-7 w-7 shrink-0 p-0"
                title={openConfigLabel}
                aria-label={`${openConfigLabel}: ${FIXED_LABELS.dashboard.workflowSchema}`}
                onclick={() => openConfigAt(getPlanningConfigTarget(parsedPlanningContext, 'schema'))}
              >
                {#if openConfigOpensEditor}<FilePenLine class="h-4 w-4" />{:else}<Copy class="h-4 w-4" />{/if}
              </Button>
            </div>

            <InsetPanel class="py-3">
              <span class="font-medium text-foreground">{parsedPlanningContext.workflowSchema || getWorkflowSchemaFallbackLabel()}</span>
            </InsetPanel>
          </section>

          {#if lifecycleSection.kind !== 'hidden'}
            <section id={planningSubsectionId('lifecycleActions')} class="space-y-3 scroll-mt-4" data-testid="lifecycle-actions">
              <div class="flex items-start justify-between gap-3">
                <div>
                  <h3 class="text-sm font-semibold uppercase tracking-[0.14em] text-muted-foreground">{FIXED_LABELS.dashboard.lifecycleActions}</h3>
                  <p class="mt-1 text-sm text-muted-foreground">{t(m.dashboard_lifecycle_actions_description)}</p>
                </div>
                <Button
                variant="ghost"
                size="sm"
                class="h-7 w-7 shrink-0 p-0"
                title={openConfigLabel}
                aria-label={`${openConfigLabel}: ${FIXED_LABELS.dashboard.lifecycleActions}`}
                onclick={() => openConfigAt(lifecycleSection.target)}
              >
                {#if openConfigOpensEditor}<FilePenLine class="h-4 w-4" />{:else}<Copy class="h-4 w-4" />{/if}
              </Button>
              </div>

              {#if lifecycleSection.kind === 'invalid'}
                <Callout variant="error">
                  <p class="text-sm">{t(m.dashboard_lifecycle_invalid_description)}</p>
                  <ul class="mt-2 list-disc space-y-1 pl-5 text-sm">
                    {#each lifecycleSection.issues as issue}
                      <li class="whitespace-pre-wrap">{issue}</li>
                    {/each}
                  </ul>
                </Callout>
              {:else if lifecycleSection.kind === 'list'}
                <div class="space-y-3">
                  {#each lifecycleSection.hooks as hookEntry (hookEntry.hook)}
                    <InsetPanel>
                      <Badge variant="outline" class="font-mono">{hookEntry.hook}</Badge>
                      <div class="mt-3 space-y-3">
                        {#each hookEntry.actions as action, index (`${action.id}:${index}`)}
                          <div>
                            <div class="flex flex-wrap items-center gap-2">
                              <span class="text-sm font-medium text-foreground">{action.title}</span>
                              <Badge
                                variant={action.mode === 'auto' ? 'warning' : 'secondary'}
                                title={action.mode === 'auto' ? t(m.dashboard_lifecycle_mode_auto) : t(m.dashboard_lifecycle_mode_suggest)}
                              >{action.mode}</Badge>
                            </div>
                            {#if action.description}
                              <p class="mt-1 text-sm text-muted-foreground">{action.description}</p>
                            {/if}
                            <div class="mt-1 rounded-md bg-secondary/50 px-3 py-2 text-sm whitespace-pre-wrap text-foreground">{action.instructions}</div>
                          </div>
                        {/each}
                      </div>
                    </InsetPanel>
                  {/each}
                </div>
              {:else}
                <InsetPanel dashed class="text-sm text-muted-foreground">
                  {t(m.dashboard_no_lifecycle_actions)}
                </InsetPanel>
              {/if}
            </section>
          {/if}
        {:else if invalidPlanningContext}
          <section id={planningSubsectionId('parseErrors')} class="space-y-3 scroll-mt-4">
            <div class="flex items-start justify-between gap-3">
              <h3 class="text-sm font-semibold uppercase tracking-[0.14em] text-muted-foreground">{FIXED_LABELS.dashboard.parseErrors}</h3>
              <Button
                variant="ghost"
                size="sm"
                class="h-7 w-7 shrink-0 p-0"
                title={openConfigLabel}
                aria-label={`${openConfigLabel}: ${FIXED_LABELS.dashboard.parseErrors}`}
                onclick={() => openConfigAt(getPlanningConfigTarget(invalidPlanningContext, null))}
              >
                {#if openConfigOpensEditor}<FilePenLine class="h-4 w-4" />{:else}<Copy class="h-4 w-4" />{/if}
              </Button>
            </div>

            <InsetPanel class="space-y-3">
              {#each invalidPlanningContext.parseErrors as parseError}
                <div class="rounded-md bg-danger-bg/50 px-3 py-2 text-sm whitespace-pre-wrap text-foreground">
                  {parseError}
                </div>
              {/each}
            </InsetPanel>
          </section>

          <section id={planningSubsectionId('rawConfig')} class="space-y-3 scroll-mt-4">
            <div>
              <h3 class="text-sm font-semibold uppercase tracking-[0.14em] text-muted-foreground">{FIXED_LABELS.dashboard.rawConfig}</h3>
            </div>

            <InsetPanel>
              <pre class="overflow-x-auto text-sm whitespace-pre-wrap text-foreground"><code>{invalidPlanningContext.rawConfig}</code></pre>
            </InsetPanel>
          </section>
        {/if}

        {#if legacyProjectDoc}
          <section id={planningSubsectionId('legacyProjectDoc')} class="space-y-3 scroll-mt-4">
            <InsetPanel class="overflow-hidden px-0 py-0">
              <Collapsible.Root
                open={legacyProjectDocOpen}
                onOpenChange={(open) => {
                  legacyProjectDocOpen = open;
                }}
              >
                <div class="border-b border-border/70 px-4 py-3">
                  <Collapsible.Trigger class="flex w-full items-center justify-between px-0 py-0 text-left">
                    <span class="flex items-center gap-2">
                      <span class="text-sm font-semibold text-foreground">{FIXED_LABELS.dashboard.legacyProjectDoc}</span>
                      <Badge variant="outline">{FIXED_LABELS.dashboard.badges.legacy}</Badge>
                    </span>
                    {#if legacyProjectDocOpen}
                      <ChevronDown class="h-4 w-4 text-muted-foreground" />
                    {:else}
                      <ChevronRight class="h-4 w-4 text-muted-foreground" />
                    {/if}
                  </Collapsible.Trigger>
                </div>

                <Collapsible.Content>
                  <div class="space-y-3 px-4 py-4">
                    <p class="text-sm text-muted-foreground">
                      {t(m.dashboard_legacy_doc_description)}
                    </p>
                    <MarkdownRenderer content={legacyProjectDoc.content} sourcePath={legacyProjectDoc.path} />
                  </div>
                </Collapsible.Content>
              </Collapsible.Root>
            </InsetPanel>
          </section>
        {/if}
      </div>
    </SurfaceCard>
  {/if}
</div>
