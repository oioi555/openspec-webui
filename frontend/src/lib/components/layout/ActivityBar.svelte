<script lang="ts">
  import { Archive, ChartGantt, FileText, FlaskConical, FolderCog, Folders, LayoutDashboard, PanelLeftClose, PanelLeftOpen, Search, Settings } from '@lucide/svelte';
  import * as Tooltip from '$lib/components/ui/tooltip';
  import { activeChanges, archivedChanges, project } from '$lib/state/appData.svelte.ts';
  import { projectStore } from '$lib/state/projects.svelte.ts';
  import { layoutStore, type ActivityPreset } from '$lib/state/layout.svelte.ts';
  import { searchStore } from '$lib/state/search.svelte.ts';
  import { tabStore } from '$lib/state/tabs.svelte.ts';
  import { uiPreferencesStore } from '$lib/state/uiPreferences.svelte.ts';
  import { validationStore } from '$lib/state/validation.svelte.ts';
  import { t } from '$lib/i18n';
  import * as m from '$lib/paraglide/messages.js';
  import { assetUrl } from '$lib/platform';
  import { FIXED_LABELS } from '$lib/uiText';
  import { cn } from '$lib/utils';
  import {
    activitySectionFromPath,
    isActivityBarExplorerOpen,
    shouldToggleCurrentPreset,
    type ActivityBarActiveSection,
  } from './activityBarController';

  let lastSyncedContext = $state('');

  $effect(() => {
    const path = tabStore.activeTab.path;
    const archivedChangeNames = archivedChanges.value.map((change) => change.name);
    const syncContext = `${path}::${archivedChangeNames.join('\u0000')}`;

    if (syncContext === lastSyncedContext) {
      return;
    }

    lastSyncedContext = syncContext;
    if (tabStore.activeTab.type === 'timeline') {
      // The Timeline belongs to no panel: keep the one to return to.
      return;
    }
    layoutStore.forgetExplorerOverTimeline();
    layoutStore.syncActivityPreset(activitySectionFromPath(path, archivedChangeNames));
  });

  let explorerOpen = $derived(
    isActivityBarExplorerOpen({
      hasActiveProject: Boolean(projectStore.activeProjectId),
      responsiveMode: layoutStore.responsiveMode,
      explorerCollapsed: layoutStore.explorerCollapsed,
      narrowDrawerOpen: layoutStore.narrowDrawerOpen,
    })
  );

  let singletonTabActive = $derived(['settings', 'project-setup', 'timeline'].includes(tabStore.activeTab.type));

  let activeSection = $derived.by((): ActivityBarActiveSection => {
    if (tabStore.activeTab.type === 'settings') {
      return 'settings';
    }

    if (tabStore.activeTab.type === 'project-setup') {
      return 'project-setup';
    }

    // The Timeline hides the Explorer. Once a panel is opened beside it, its icon is the one to close it.
    if (tabStore.activeTab.type === 'timeline' && !explorerOpen) {
      return 'timeline';
    }

    return layoutStore.activityPreset;
  });

  function openPreset(preset: ActivityPreset) {
    layoutStore.closeOverlay();

    if (shouldToggleCurrentPreset({
      preset,
      shownPreset: layoutStore.activityPreset,
      singletonTabActive,
      hasActiveProject: Boolean(projectStore.activeProjectId),
      responsiveMode: layoutStore.responsiveMode,
      explorerCollapsed: layoutStore.explorerCollapsed,
      narrowDrawerOpen: layoutStore.narrowDrawerOpen,
    })) {
      if (layoutStore.responsiveMode === 'narrow') {
        layoutStore.toggleNarrowDrawer();
      } else {
        layoutStore.toggleExplorerCollapsed();
      }

      return;
    }

    layoutStore.setActivityPreset(preset);

    if (preset === 'home') {
      tabStore.focus('/');
    }
  }

  function openSearch() {
    if (!projectStore.activeProjectId) {
      return;
    }

    layoutStore.closeOverlay();

    if (shouldToggleCurrentPreset({
      preset: 'search',
      shownPreset: layoutStore.activityPreset,
      singletonTabActive,
      hasActiveProject: Boolean(projectStore.activeProjectId),
      responsiveMode: layoutStore.responsiveMode,
      explorerCollapsed: layoutStore.explorerCollapsed,
      narrowDrawerOpen: layoutStore.narrowDrawerOpen,
    })) {
      if (layoutStore.responsiveMode === 'narrow') {
        layoutStore.toggleNarrowDrawer();
      } else {
        layoutStore.toggleExplorerCollapsed();
      }

      return;
    }

    searchStore.open();
  }

  function openValidate() {
    if (!projectStore.activeProjectId) {
      return;
    }

    layoutStore.closeOverlay();

    if (shouldToggleCurrentPreset({
      preset: 'validate',
      shownPreset: layoutStore.activityPreset,
      singletonTabActive,
      hasActiveProject: Boolean(projectStore.activeProjectId),
      responsiveMode: layoutStore.responsiveMode,
      explorerCollapsed: layoutStore.explorerCollapsed,
      narrowDrawerOpen: layoutStore.narrowDrawerOpen,
    })) {
      if (layoutStore.responsiveMode === 'narrow') {
        layoutStore.toggleNarrowDrawer();
      } else {
        layoutStore.toggleExplorerCollapsed();
      }

      return;
    }

    layoutStore.setActivityPreset('validate');
  }

  /** Open the Timeline; on the Timeline itself, open and close the Explorer like the other icons do. */
  function openTimeline() {
    if (tabStore.activeTab.type === 'timeline') {
      toggleExplorer();
      return;
    }

    layoutStore.closeOverlay();
    layoutStore.setNarrowDrawerOpen(false);
    tabStore.openTimeline();
  }

  function buttonClass(section: string) {
    return activeSection === section
      ? 'bg-primary text-primary-foreground shadow-sm'
      : 'text-muted-foreground hover:bg-primary/10 hover:text-primary';
  }

  function toggleExplorer() {
    if (!projectStore.activeProjectId) {
      return;
    }

    layoutStore.closeOverlay();

    if (layoutStore.responsiveMode === 'narrow') {
      layoutStore.toggleNarrowDrawer();
      return;
    }

    layoutStore.toggleExplorerCollapsed();
  }

  let topControlLabel = $derived(
    projectStore.activeProjectId
      ? explorerOpen
        ? FIXED_LABELS.activityBar.collapseExplorer
        : FIXED_LABELS.activityBar.expandExplorer
      : FIXED_LABELS.appName
  );

  let searchHighlightActive = $derived(
    uiPreferencesStore.searchHighlightsEnabled && searchStore.query.length >= 2,
  );
</script>

<aside class="relative z-60 flex h-full w-12 shrink-0 flex-col">
  <!--
    Top cell at the tab bar's height. It joins the Explorer Pane's current-project
    header (or the tab bar when the Explorer is collapsed) into one band, so the
    left panel's toggle sits at the top like the Outline Panel's.
  -->
  <div
    class={cn(
      // 49px = the tab bar's 48px row plus its 1px bottom border.
      'flex h-[49px] shrink-0 items-center justify-center border-b border-border bg-card',
      !projectStore.activeProjectId && 'border-r',
    )}
    data-testid="activity-bar-top"
  >
    <Tooltip.Root>
      <Tooltip.Trigger
        class={`flex h-10 w-10 items-center justify-center rounded-lg bg-transparent transition-colors ${projectStore.activeProjectId ? `${explorerOpen ? 'text-foreground' : 'text-muted-foreground'} hover:bg-secondary hover:text-foreground` : 'text-muted-foreground/70'}`}
        aria-label={topControlLabel}
        aria-disabled={!projectStore.activeProjectId}
        onclick={toggleExplorer}
      >
        {#if projectStore.activeProjectId}
          {#if explorerOpen}
            <PanelLeftClose class="h-5 w-5" />
          {:else}
            <PanelLeftOpen class="h-5 w-5" />
          {/if}
        {:else}
          <img src={assetUrl('app-icon.svg')} alt="" aria-hidden="true" class="h-6 w-6 rounded-sm" />
        {/if}
        <span class="sr-only">{project.value?.name ?? FIXED_LABELS.appName}</span>
      </Tooltip.Trigger>
      <Tooltip.Content side="right">
        <span>{topControlLabel}</span>
      </Tooltip.Content>
    </Tooltip.Root>
  </div>

  <div class="flex min-h-0 flex-1 flex-col items-center border-r border-border bg-secondary/70 py-2">
    <div class="mt-1 flex flex-col gap-3">
      <Tooltip.Root>
        <Tooltip.Trigger
          class={`flex h-10 w-10 items-center justify-center rounded-lg transition-colors ${buttonClass('projects')}`}
          aria-label={FIXED_LABELS.common.projects}
          data-testid="activity-projects"
          onclick={() => openPreset('projects')}
        >
          <Folders class="h-5 w-5" />
        </Tooltip.Trigger>
        <Tooltip.Content side="right">{FIXED_LABELS.common.projects}</Tooltip.Content>
      </Tooltip.Root>

      <div class="px-2">
        <hr class="border-foreground/30" />
      </div>

      <Tooltip.Root>
        <Tooltip.Trigger
          class={`relative flex h-10 w-10 items-center justify-center rounded-lg transition-colors ${buttonClass('home')}`}
          aria-label={FIXED_LABELS.common.dashboard}
          onclick={() => openPreset('home')}
        >
          <LayoutDashboard class="h-5 w-5" />
          <!-- Work in progress, visible even with the Explorer closed. -->
          {#if activeChanges.value.length > 0}
            <span
              class={cn(
                'absolute bottom-1 right-1 inline-flex min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-semibold leading-4',
                // Inverted on the highlighted button, so it does not melt into the blue.
                activeSection === 'home' ? 'bg-primary-foreground text-primary' : 'bg-info-solid text-white',
              )}
              data-testid="activity-bar-active-changes-count"
            >
              {Math.min(activeChanges.value.length, 99)}
            </span>
          {/if}
        </Tooltip.Trigger>
        <Tooltip.Content side="right">{FIXED_LABELS.common.dashboard}</Tooltip.Content>
      </Tooltip.Root>

      <Tooltip.Root>
        <Tooltip.Trigger
          class={`flex h-10 w-10 items-center justify-center rounded-lg transition-colors ${buttonClass('archive')}`}
          aria-label={FIXED_LABELS.common.archive}
          onclick={() => openPreset('archive')}
        >
          <Archive class="h-5 w-5" />
        </Tooltip.Trigger>
        <Tooltip.Content side="right">{FIXED_LABELS.common.archive}</Tooltip.Content>
      </Tooltip.Root>

      <Tooltip.Root>
        <Tooltip.Trigger
          class={`flex h-10 w-10 items-center justify-center rounded-lg transition-colors ${buttonClass('specs')}`}
          aria-label={FIXED_LABELS.common.specs}
          onclick={() => openPreset('specs')}
        >
          <FileText class="h-5 w-5" />
        </Tooltip.Trigger>
        <Tooltip.Content side="right">{FIXED_LABELS.common.specs}</Tooltip.Content>
      </Tooltip.Root>

      <Tooltip.Root>
        <Tooltip.Trigger
          class={`flex h-10 w-10 items-center justify-center rounded-lg transition-colors ${buttonClass('timeline')}`}
          aria-label={FIXED_LABELS.common.timeline}
          onclick={openTimeline}
        >
          <ChartGantt class="h-5 w-5" />
        </Tooltip.Trigger>
        <Tooltip.Content side="right">{FIXED_LABELS.common.timeline}</Tooltip.Content>
      </Tooltip.Root>

      <div class="px-2">
        <hr class="border-foreground/30" />
      </div>

      <Tooltip.Root>
        <Tooltip.Trigger
          class={`relative flex h-10 w-10 items-center justify-center rounded-lg transition-colors ${buttonClass('search')}`}
          aria-label={FIXED_LABELS.common.search}
          onclick={openSearch}
        >
          <Search class="h-5 w-5" />
          {#if searchHighlightActive}
            <span class="absolute right-1 top-1 inline-flex size-2 rounded-full border border-warning-border bg-warning-bg" aria-hidden="true"></span>
          {/if}
        </Tooltip.Trigger>
        <Tooltip.Content side="right">{FIXED_LABELS.common.search}</Tooltip.Content>
      </Tooltip.Root>

      <Tooltip.Root>
        <Tooltip.Trigger
          class={`relative flex h-10 w-10 items-center justify-center rounded-lg transition-colors ${buttonClass('validate')}`}
          aria-label={t(m.validation_activity_label)}
          onclick={openValidate}
        >
          <FlaskConical class="h-5 w-5" />
          {#if validationStore.failedCount > 0}
            <span class="absolute bottom-1 right-1 inline-flex min-w-4 items-center justify-center rounded-full bg-danger px-1 text-[10px] font-semibold leading-4 text-white">
              {Math.min(validationStore.failedCount, 99)}
            </span>
          {/if}
        </Tooltip.Trigger>
        <Tooltip.Content side="right">{t(m.validation_activity_label)}</Tooltip.Content>
      </Tooltip.Root>
    </div>

    <div class="mt-auto flex flex-col gap-3">
      <Tooltip.Root>
        <Tooltip.Trigger
          class={`flex h-10 w-10 items-center justify-center rounded-lg transition-colors ${buttonClass('project-setup')}`}
          aria-label={FIXED_LABELS.common.projectSetup}
          onclick={() => tabStore.openProjectSetup()}
        >
          <FolderCog class="h-5 w-5" />
        </Tooltip.Trigger>
        <Tooltip.Content side="right">{FIXED_LABELS.common.projectSetup}</Tooltip.Content>
      </Tooltip.Root>
      <Tooltip.Root>
        <Tooltip.Trigger
          class={`flex h-10 w-10 items-center justify-center rounded-lg transition-colors ${buttonClass('settings')}`}
          aria-label={FIXED_LABELS.common.settings}
          onclick={() => tabStore.openSettings()}
        >
          <Settings class="h-5 w-5" />
        </Tooltip.Trigger>
        <Tooltip.Content side="right">{FIXED_LABELS.common.settings}</Tooltip.Content>
      </Tooltip.Root>
    </div>
  </div>
</aside>
