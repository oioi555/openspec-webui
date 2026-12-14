<script lang="ts">
  import { untrack } from 'svelte';
  import { ExternalLink, FolderCog } from '@lucide/svelte';
  import { EmptyState } from '$lib/components/shared/empty-state';
  import { IconBox } from '$lib/components/shared/icon-box';
  import PlanningContextSections from '$lib/components/project-setup/PlanningContextSections.svelte';
  import StoreRelationshipLine from '$lib/components/project-setup/StoreRelationshipLine.svelte';
  import StoreGuide from '$lib/components/project-setup/StoreGuide.svelte';
  import SkillsAndTools from '$lib/components/project-setup/SkillsAndTools.svelte';
  import { getLifecycleActions, getPlanningRootConfig, getPresetContext } from '$lib/api';
  import { createLatestAnswerLoader, createLifecycleActionsLoader } from '$lib/lifecycleActionsCore';
  import {
    getLifecycleSectionState,
    getPresetLinks,
    getPresetProblems,
    getShownPlanningSubsections,
  } from '$lib/projectPlanningContext';
  import { projectSetupOutlineEntries } from '$lib/outlineEntries';
  import { outlineStore } from '$lib/state/outline.svelte.ts';
  import { tabStore } from '$lib/state/tabs.svelte.ts';
  import { project } from '$lib/state/appData.svelte.ts';
  import { projectStore } from '$lib/state/projects.svelte.ts';
  import { storeDiscoveryStore } from '$lib/state/storeDiscovery.svelte.ts';
  import { resolveActiveStoreRelationship } from '$lib/storeHelpers';
  import { isPointerProject } from '$lib/projectSetupSummaryCore';
  import type { LifecycleActionsResult, PlanningRootConfigResult, PresetContextResult } from '$lib/types/api';
  import { t } from '$lib/i18n';
  import * as m from '$lib/paraglide/messages.js';
  import { OPENSPEC_SETUP_DOCS_URL } from '$lib/openspecDocs';
  import { FIXED_LABELS } from '$lib/uiText';

  interface Props {
    /** DOM id of the section to scroll to, once per request key. */
    initialSection?: string;
    requestKey?: number;
  }

  let { initialSection = undefined, requestKey = 0 }: Props = $props();

  // Project Setup always shows the active project, like the Dashboard: it is
  // read-only and never writes a project file or runs a changing command.
  let activeRegistryProject = $derived(
    projectStore.projects.find((p) => p.id === projectStore.activeProjectId) ?? null
  );
  let projectName = $derived(project.value?.name ?? activeRegistryProject?.label ?? '');

  // Lifecycle actions, asked again whenever the project data refreshes (a
  // config change replaces `project.value`).
  let lifecycleActions = $state<LifecycleActionsResult | null>(null);
  const lifecycleLoader = createLifecycleActionsLoader(getLifecycleActions, (result) => {
    lifecycleActions = result;
  });
  let lifecycleSection = $derived(getLifecycleSectionState(lifecycleActions));
  let presetProblems = $derived(getPresetProblems(lifecycleActions));
  $effect(() => {
    const current = project.value;
    untrack(() => (current ? void lifecycleLoader.load() : lifecycleLoader.clear()));
  });

  let storeRelationship = $derived(
    resolveActiveStoreRelationship(project.value, activeRegistryProject?.path ?? null, storeDiscoveryStore.stores)
  );
  // The shared line renders a pointer (shared, dedicated, or invalid) and references.
  let hasStoreLine = $derived(
    Boolean(storeRelationship && (storeRelationship.pointerStoreCheckout !== null || storeRelationship.referenceStoreIds.length > 0))
  );
  let planningContext = $derived(project.value?.planningContext ?? null);
  let hasPlanningContext = $derived(Boolean(project.value && planningContext));
  // A pointer project plans in the Store, whose config holds its AI context,
  // rules, and schema.
  let planningStore = $derived(
    isPointerProject(project.value) ? { storeId: project.value?.pointerStoreId ?? null } : null
  );

  // A pointer project's Store config, as the CLI resolves its planning root,
  // asked again on every project refresh.
  let planningRoot = $state<PlanningRootConfigResult | null>(null);
  const planningRootLoader = createLatestAnswerLoader<PlanningRootConfigResult>(
    getPlanningRootConfig,
    (result) => {
      planningRoot = result;
    },
    { status: 'unavailable' },
  );
  $effect(() => {
    const current = project.value;
    const wanted = Boolean(current && isPointerProject(current));
    untrack(() => (wanted ? void planningRootLoader.load() : planningRootLoader.clear()));
  });
  let storeConfig = $derived(planningStore && planningRoot?.status === 'ok' ? planningRoot : null);
  let storeProblem = $derived(planningStore && planningRoot?.status === 'error' ? planningRoot : null);
  // The config the item cards show: the Store's for a pointer project.
  let shownConfig = $derived(planningStore ? (storeConfig?.planningContext ?? null) : planningContext);

  // The context the default preset adds, asked when the shown config links
  // presets, and again on every project refresh. For a pointer project the
  // CLI resolves it through the Store.
  let presetContext = $state<PresetContextResult | null>(null);
  const presetContextLoader = createLatestAnswerLoader<PresetContextResult>(
    getPresetContext,
    (result) => {
      presetContext = result;
    },
    { status: 'unavailable' },
  );
  $effect(() => {
    void project.value;
    const wanted = getPresetLinks(shownConfig).length > 0;
    untrack(() => (wanted ? void presetContextLoader.load() : presetContextLoader.clear()));
  });
  let shownPlanningSubsections = $derived(
    getShownPlanningSubsections(
      planningContext,
      lifecycleSection,
      Boolean(project.value?.legacyProjectDoc),
      // With its Store's config shown, a pointer project lists the same items.
      planningStore !== null && storeConfig === null,
    )
  );

  // Outline: the Store section, then the planning context and its shown
  // subsections. No related section, as for Settings.
  const projectSetupTabId = untrack(() => tabStore.activeTab.id);
  $effect(() => {
    outlineStore.publish(projectSetupTabId, {
      entries: projectSetupOutlineEntries({
        hasSkillsAndTools: Boolean(activeRegistryProject),
        // The Store card shows for any project with a config.
        hasStore: Boolean(project.value && activeRegistryProject),
        hasPlanningContext,
        planningSubsections: shownPlanningSubsections,
      }),
    });
  });

  // Scroll to the requested section once per request key. Lifecycle Actions
  // render only after the CLI answers, so wait a little for the section to exist.
  const SCROLL_WAIT_FRAMES = 120;
  $effect(() => {
    if (!requestKey) return;
    const section = initialSection;
    if (!section) return;
    let frames = 0;
    let handle = 0;
    const tryScroll = () => {
      if (document.getElementById(section) || ++frames >= SCROLL_WAIT_FRAMES) {
        outlineStore.scrollTo(section, 'auto');
        untrack(() => tabStore.setViewerState(projectSetupTabId, { initialSection: section }));
        return;
      }
      handle = requestAnimationFrame(tryScroll);
    };
    handle = requestAnimationFrame(tryScroll);
    return () => cancelAnimationFrame(handle);
  });
</script>

<div class="space-y-6" data-testid="project-setup">
  <!-- Header: whose setup this is, and that Settings covers the rest -->
  <div>
    <h1 class="flex items-center gap-2 text-2xl font-bold text-foreground">
      <IconBox icon={FolderCog} variant="info" size="lg" />
      {FIXED_LABELS.common.projectSetup}
    </h1>
    {#if activeRegistryProject}
      <p class="mt-1 text-muted-foreground" data-testid="project-setup-scope">
        {t(m.project_setup_scope, { project: projectName })}
      </p>
    {/if}
  </div>

  <!-- In setup order: Skills & Tools (what `openspec init` sets up), Store, then the planning context and its config items -->
  {#if activeRegistryProject}
    <SkillsAndTools />
  {/if}

  {#if !activeRegistryProject}
    <EmptyState message={t(m.project_setup_no_project)} icon={FolderCog} data-testid="project-setup-no-project" />
  {:else if !project.value}
    <div class="flex flex-col items-center gap-2" data-testid="project-setup-no-config">
      <EmptyState message={t(m.project_setup_no_config)} icon={FolderCog} class="pb-0" />
      <a
        href={OPENSPEC_SETUP_DOCS_URL}
        target="_blank"
        rel="noopener noreferrer"
        class="inline-flex items-center gap-1 text-sm text-primary hover:underline"
      >
        {t(m.docs_setup_label)}
        <ExternalLink class="h-3.5 w-3.5" />
      </a>
    </div>
  {:else}
    <!-- Always shown with a config: the setup type and Store guidance, with the
         project's own relationship lines first when it has one -->
    <StoreGuide relationship={storeRelationship} discoveryStatus={storeDiscoveryStore.status}>
      {#if storeRelationship?.isStoreRoot}
        <p class="text-sm text-muted-foreground" data-testid="project-setup-store-root">{t(m.project_setup_store_root)}</p>
      {/if}
      {#if hasStoreLine}
        <StoreRelationshipLine references="expanded" />
      {/if}
    </StoreGuide>

    <!-- The Planning Context card, then one card per config item -->
    {#if planningContext}
      <PlanningContextSections
        {lifecycleSection}
        {planningStore}
        {presetProblems}
        presetContext={presetContext?.status === 'ok' ? presetContext : null}
        {storeConfig}
        {storeProblem}
      />
    {/if}
  {/if}
</div>
