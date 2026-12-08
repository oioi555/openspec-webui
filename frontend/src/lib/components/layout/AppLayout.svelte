<script lang="ts">
  import * as Resizable from '$lib/components/ui/resizable';
  import * as Sheet from '$lib/components/ui/sheet';
  import { layoutStore } from '$lib/state/layout.svelte.ts';
  import { getOutlineMaxWidth, MIN_OUTLINE_WIDTH } from '$lib/state/layoutCore';
  import { t } from '$lib/i18n';
  import * as m from '$lib/paraglide/messages.js';
  import { projectStore } from '$lib/state/projects.svelte.ts';
  import { FIXED_LABELS } from '$lib/uiText';
  import ActivityBar from './ActivityBar.svelte';
  import ExplorerPane from './ExplorerPane.svelte';
  import MainViewer from './MainViewer.svelte';
  import OutlinePanel from './OutlinePanel.svelte';
  import ProjectSelector from './ProjectSelector.svelte';
  import AddProjectDialog from './AddProjectDialog.svelte';
  import EmptyProjectState from './EmptyProjectState.svelte';

  let dragStartWidth = $state(layoutStore.rememberedExplorerWidth);

  function getExplorerMaxWidth() {
    if (typeof window === 'undefined') {
      return 600;
    }

    const outlineReserve = layoutStore.outlineCollapsed ? 0 : MIN_OUTLINE_WIDTH + 1;
    return Math.max(180, Math.min(600, window.innerWidth - 48 - 1 - 300 - outlineReserve));
  }

  let outlineDragStartWidth = $state(layoutStore.outlineWidth);
  let outlineMaxWidth = $derived(getOutlineMaxWidth(layoutStore.viewportWidth, layoutStore.explorerWidth));
  // The Outline Panel yields width first so the Main Viewer keeps its minimum.
  let outlineWidth = $derived(Math.min(layoutStore.outlineWidth, outlineMaxWidth));

  function handleOutlineDragStart() {
    outlineDragStartWidth = outlineWidth;
  }

  function handleOutlineDrag(detail: { deltaX: number }) {
    const nextWidth = Math.min(Math.max(outlineDragStartWidth - detail.deltaX, MIN_OUTLINE_WIDTH), outlineMaxWidth);
    layoutStore.setOutlineWidth(nextWidth);
  }

  function handleDragStart() {
    dragStartWidth = layoutStore.rememberedExplorerWidth;
  }

  function handleDrag(detail: { deltaX: number }) {
    const nextWidth = Math.min(Math.max(dragStartWidth + detail.deltaX, 180), getExplorerMaxWidth());
    layoutStore.setExplorerWidth(nextWidth);
  }
</script>

<div class="flex h-full min-h-0 min-w-0 overflow-hidden bg-background text-foreground">
  <ActivityBar />

  {#if !projectStore.activeProjectId}
    <div class="min-h-0 min-w-0 flex-1 overflow-hidden">
      <EmptyProjectState />
    </div>
  {:else if layoutStore.responsiveMode === 'narrow'}
    <div class="min-h-0 min-w-0 flex-1 overflow-hidden">
      <MainViewer />
    </div>

    <Sheet.Root open={layoutStore.narrowDrawerOpen} onOpenChange={(open) => layoutStore.setNarrowDrawerOpen(open)}>
      <Sheet.Overlay class="left-12" />
      <Sheet.Content side="left" aria-label={FIXED_LABELS.layout.explorer} class="z-50 left-12 w-[min(20rem,calc(100vw-3rem-3rem))] max-w-none border-r border-border p-0">
        <ExplorerPane temporary={true} onItemSelected={() => layoutStore.setNarrowDrawerOpen(false)} onRequestClose={() => layoutStore.setNarrowDrawerOpen(false)} />
      </Sheet.Content>
    </Sheet.Root>

    <Sheet.Root open={layoutStore.outlineOverlayOpen} onOpenChange={(open) => layoutStore.setOutlineOverlayOpen(open)}>
      <Sheet.Overlay />
      <Sheet.Content side="right" aria-label={t(m.outline_title)} class="z-50 w-[min(20rem,calc(100vw-3rem))] max-w-none border-l border-border p-0">
        <OutlinePanel onNavigate={() => layoutStore.setOutlineOverlayOpen(false)} />
      </Sheet.Content>
    </Sheet.Root>
  {:else}
    <div class="min-h-0 min-w-0 flex-1 overflow-hidden">
      <Resizable.PanelGroup direction="horizontal" class="h-full">
        {#if !layoutStore.explorerCollapsed}
          <Resizable.Panel
            defaultSize={`${layoutStore.explorerWidth}px`}
            minSize="180px"
            maxSize="600px"
            class="flex-none shrink-0 border-r border-border"
          >
            <ExplorerPane />
          </Resizable.Panel>

          <Resizable.Handle onDragStart={handleDragStart} onDrag={handleDrag} />
        {/if}

        <Resizable.Panel minSize="300px" class="min-w-0 flex-1">
          <MainViewer />
        </Resizable.Panel>

        {#if !layoutStore.outlineCollapsed}
          <Resizable.Handle onDragStart={handleOutlineDragStart} onDrag={handleOutlineDrag} />

          <Resizable.Panel
            defaultSize={`${outlineWidth}px`}
            minSize={`${MIN_OUTLINE_WIDTH}px`}
            maxSize={`${outlineMaxWidth}px`}
            class="flex-none shrink-0 border-l border-border"
          >
            <OutlinePanel />
          </Resizable.Panel>
        {/if}
      </Resizable.PanelGroup>
    </div>
  {/if}

  <ProjectSelector open={layoutStore.overlay === 'project-selector'} onClose={() => layoutStore.closeOverlay()} />
  <AddProjectDialog open={layoutStore.overlay === 'add-project'} onClose={() => layoutStore.closeOverlay()} />
</div>
