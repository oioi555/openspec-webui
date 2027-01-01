<script lang="ts">
  import { untrack } from 'svelte';
  import {
    initializeData,
    setupWebSocket,
  } from '$lib/state/appData.svelte.ts';
  import { localeStore } from '$lib/state/locale.svelte.ts';
  import { commandPreferencesStore } from '$lib/state/commandPreferences.svelte.ts';
  import { themeStore } from '$lib/state/theme.svelte.ts';
  import { uiPreferencesStore } from '$lib/state/uiPreferences.svelte.ts';
  import { versionStatusStore } from '$lib/state/versionStatus.svelte.ts';
  import { projectVersionStatusStore } from '$lib/state/projectVersionStatus.svelte.ts';
  import { projectSummariesStore } from '$lib/state/projectSummaries.svelte.ts';
  import AppLayout from '$lib/components/layout/AppLayout.svelte';
  import { Toaster } from '$lib/components/ui/sonner';
  import { TopBar } from '$lib/platform';
  import { setToast } from '$lib/utils';
  import { toast } from 'svelte-sonner';

  setToast(toast);

  $effect(() => {
    return untrack(() => {
      let disposed = false;
      let unsubscribe = () => {};

      if (!localeStore.initialized) {
        localeStore.initialize();
      }

      themeStore.initialize();
      uiPreferencesStore.initialize();
      void commandPreferencesStore.initialize();
      versionStatusStore.initialize();
      projectVersionStatusStore.initialize();
      projectSummariesStore.initialize();

      void (async () => {
        await initializeData();

        if (disposed) {
          return;
        }

        unsubscribe = setupWebSocket();
      })();

      return () => {
        disposed = true;
        unsubscribe();
        themeStore.destroy();
        versionStatusStore.destroy();
        projectVersionStatusStore.destroy();
        projectSummariesStore.destroy();
      };
    });
  });
</script>

<!-- `relative` keeps absolutely positioned descendants inside the clipped area. -->
<div class="relative flex h-screen flex-col overflow-hidden bg-background text-foreground">
  {#if TopBar}
    <TopBar />
  {/if}
  <div class="min-h-0 flex-1">
    <AppLayout />
  </div>
  <Toaster position="bottom-right" duration={3000} />
</div>
