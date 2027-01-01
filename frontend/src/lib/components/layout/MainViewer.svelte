<script lang="ts">
  import { decodeName } from '$lib/utils';
  import { ErrorBanner } from '$lib/components/shared/error-banner';
  import { LoadingState } from '$lib/components/shared/loading-state';
  import { error, initializeData, isLoading } from '$lib/state/appData.svelte.ts';
  import { tabStore, type ProjectSetupViewerState } from '$lib/state/tabs.svelte.ts';
  import { projectStore } from '$lib/state/projects.svelte.ts';
  import { outlineStore } from '$lib/state/outline.svelte.ts';
  import Dashboard from '$lib/views/Dashboard.svelte';
  import ChangeViewer from '$lib/views/ChangeViewer.svelte';
  import SpecViewer from '$lib/views/SpecViewer.svelte';
  import ProjectSetup from '$lib/views/ProjectSetup.svelte';
  import Timeline from '$lib/views/Timeline.svelte';
  import SettingsView from './SettingsView.svelte';
  import TabBar from './TabBar.svelte';

  let activeTab = $derived(tabStore.activeTab);
  let activePath = $derived(activeTab.path);
  let specName = $derived(activePath.startsWith('/specs/') ? decodeName(activePath.slice('/specs/'.length)) : null);
  let changeName = $derived(activePath.startsWith('/changes/') ? decodeName(activePath.slice('/changes/'.length)) : null);
  let settingsState = $derived(
    tabStore.getViewerState<{ initialSection?: 'general' | 'language' | 'tools' | 'commands' | 'validation' | 'versions'; requestKey?: number }>(activeTab.id)
  );

  let projectSetupState = $derived(tabStore.getViewerState<ProjectSetupViewerState>(activeTab.id));

  let scrollRoot = $state<HTMLDivElement | null>(null);

  $effect(() => {
    if (!scrollRoot) {
      return;
    }
    return outlineStore.attachScrollRoot(scrollRoot);
  });

  // Re-evaluate the current outline entry when the active tab changes.
  $effect(() => {
    void activeTab.id;
    outlineStore.refreshCurrent();
  });
</script>

<div class="flex h-full min-h-0 min-w-0 flex-col bg-background">
  <TabBar />

  <div class="flex min-h-0 min-w-0 flex-1">
    <div class="min-h-0 min-w-0 flex-1 overflow-auto" bind:this={scrollRoot} data-main-viewer-scroll>
      {#if isLoading.value}
        <div class="mx-auto max-w-7xl px-4 py-6 lg:px-6">
          <LoadingState />
        </div>
      {:else if error.value}
        <div class="mx-auto max-w-7xl px-4 py-6 lg:px-6">
          <ErrorBanner error={error.value} onRetry={() => initializeData()} />
        </div>
      {:else if activeTab.type === 'settings'}
        <div class="mx-auto w-full max-w-7xl px-4 py-6 lg:px-6">
          <SettingsView
            initialSection={settingsState?.initialSection}
            requestKey={settingsState?.requestKey}
          />
        </div>
      {:else if activeTab.type === 'project-setup'}
        <div class="mx-auto w-full max-w-7xl px-4 py-6 lg:px-6">
          <ProjectSetup
            initialSection={projectSetupState?.initialSection}
            requestKey={projectSetupState?.requestKey}
          />
        </div>
      {:else if activeTab.type === 'timeline'}
        <!-- Full width with its own scroll area: the time axis needs the room. -->
        {#key projectStore.activeProjectId}
          <Timeline />
        {/key}
      {:else}
        <div class="mx-auto max-w-7xl px-4 py-6 lg:px-6">
          {#if activePath === '/'}
            <Dashboard />
          {:else if specName}
            <SpecViewer specName={specName} />
          {:else if changeName}
            <ChangeViewer changeName={changeName} />
          {:else}
            <Dashboard />
          {/if}
        </div>
      {/if}
    </div>
  </div>
</div>
