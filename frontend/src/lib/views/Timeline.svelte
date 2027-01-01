<script lang="ts">
  import { onDestroy, tick, untrack } from 'svelte';
  import { ChartGantt, Star } from '@lucide/svelte';
  import { EmptyState } from '$lib/components/shared/empty-state';
  import { ExplorerSortControl, type ExplorerSortMode } from '$lib/components/shared/explorer-section';
  import { IconBox } from '$lib/components/shared/icon-box';
  import { TypeIndicator } from '$lib/components/shared/type-indicator';
  import { UnderlineTabs } from '$lib/components/shared/underline-tabs';
  import * as DropdownMenu from '$lib/components/ui/dropdown-menu';
  import { attachDragScroll } from '$lib/dragScroll';
  import { t } from '$lib/i18n';
  import { openChangeAtDelta, openSpecTab } from '$lib/outlineNavigation';
  import * as m from '$lib/paraglide/messages.js';
  import { activeChanges, archivedChanges, specs } from '$lib/state/appData.svelte.ts';
  import { localeStore } from '$lib/state/locale.svelte.ts';
  import { outlineStore } from '$lib/state/outline.svelte.ts';
  import { projectStore } from '$lib/state/projects.svelte.ts';
  import { sortPreferencesStore } from '$lib/state/sortPreferences.svelte.ts';
  import { tabStore, TIMELINE_TAB_ID } from '$lib/state/tabs.svelte.ts';
  import {
    barPosition,
    barSide,
    buildChangeRows,
    buildSpecRows,
    buildTimelineAxis,
    changeRowDays,
    dayAt,
    dayCenter,
    groupChangeRows,
    groupSpecRows,
    isCurrentStep,
    localDay,
    markerCenter,
    specRowDays,
    type ChangeTimelineRow,
    type SpecTimelineRow,
    type TimelineMarker,
    type TimelineMode,
    type TimelineScale,
  } from '$lib/timelineCore';
  import { FIXED_LABELS } from '$lib/uiText';
  import { cn, formatChangeName } from '$lib/utils';

  interface TimelineViewState {
    projectId: string | null;
    mode: TimelineMode;
    scales: Record<TimelineMode, TimelineScale>;
    scroll: Partial<Record<TimelineMode, { left: number; top: number }>>;
  }

  // Kept with the tab, so returning from a change shows the same place. The
  // view is created anew for each project, and a place belongs to one project.
  const projectId = untrack(() => projectStore.activeProjectId);
  const saved = untrack(() => tabStore.getViewerState<TimelineViewState>(TIMELINE_TAB_ID));
  const scroll: TimelineViewState['scroll'] = saved?.projectId === projectId ? { ...saved.scroll } : {};

  let mode = $state<TimelineMode>(saved?.mode ?? 'specs');
  let scales = $state<Record<TimelineMode, TimelineScale>>({ specs: 'month', changes: 'day', ...saved?.scales });
  let scale = $derived(scales[mode]);
  let specsSortMode = $derived(sortPreferencesStore.get('timelineSpecs'));
  let changesSortMode = $derived(sortPreferencesStore.get('timelineChanges'));

  let container = $state<HTMLDivElement | null>(null);
  let scrollLeft = $state(0);
  let containerWidth = $state(0);
  let nameWidth = $state(0);
  let visible = $derived({ left: scrollLeft, width: containerWidth - nameWidth });

  // Asked again whenever the changes refresh, so an open tab does not stay on yesterday.
  let today = $derived.by(() => {
    void activeChanges.value;
    void archivedChanges.value;
    return localDay(new Date().toISOString());
  });

  let specRows = $derived(
    buildSpecRows(specs.value.map((spec) => spec.name), archivedChanges.value, scales.specs, specsSortMode),
  );
  let changeRows = $derived(buildChangeRows(activeChanges.value, archivedChanges.value, today, changesSortMode));
  let rowCount = $derived(mode === 'specs' ? specRows.length : changeRows.length);
  let axis = $derived(
    buildTimelineAxis(mode === 'specs' ? specRowDays(specRows) : changeRowDays(changeRows), today, scale, visible.width),
  );
  let todayCenter = $derived(dayCenter(axis, axis.today));

  let stepLabel = $derived.by(() => {
    const format = new Intl.DateTimeFormat(localeStore.value, { month: 'short', timeZone: 'UTC' });
    return (key: string) => (key.length === 7 ? format.format(new Date(`${key}-01`)) : String(Number(key.slice(8))));
  });
  let spanLabel = $derived.by(() => {
    const format = new Intl.DateTimeFormat(localeStore.value, { year: 'numeric', month: 'long', timeZone: 'UTC' });
    return (key: string) => (key.length === 7 ? format.format(new Date(`${key}-01`)) : key);
  });

  let modeLabel = $derived(mode === 'specs' ? FIXED_LABELS.common.specs : FIXED_LABELS.timeline.changes);
  let modeTabs = $derived([
    { id: 'specs', label: FIXED_LABELS.common.specs, badge: specRows.length },
    { id: 'changes', label: FIXED_LABELS.timeline.changes, badge: changeRows.length },
  ]);
  const SCALES: { id: TimelineScale; label: string }[] = [
    { id: 'month', label: FIXED_LABELS.timeline.month },
    { id: 'day', label: FIXED_LABELS.timeline.day },
  ];

  // Remembered while scrolling: an element that is being removed reports 0.
  function rememberPlace(element: HTMLElement) {
    scrollLeft = element.scrollLeft;
    scroll[mode] = { left: element.scrollLeft, top: element.scrollTop };
  }

  /** Go to the place a mode was left at, or to today. */
  function showPlace(place: { left: number; top: number } | undefined) {
    container?.scrollTo({ left: place?.left ?? container.scrollWidth, top: place?.top ?? 0 });
  }

  // Once the room for the axis is known, because the month scale depends on it.
  let placed: HTMLDivElement | null = null;
  $effect(() => {
    if (container && visible.width > 0 && placed !== container) {
      placed = container;
      const place = scroll[untrack(() => mode)];
      void tick().then(() => showPlace(place));
    }
  });

  onDestroy(() => {
    // A closed tab starts over.
    if (tabStore.tabs.some((tab) => tab.id === TIMELINE_TAB_ID)) {
      tabStore.setViewerState(TIMELINE_TAB_ID, {
        projectId,
        mode,
        scales: { ...scales },
        scroll,
      } satisfies TimelineViewState);
    }
  });

  async function selectMode(next: TimelineMode) {
    if (next === mode) {
      return;
    }
    // Read first: the shorter or longer content can scroll before the place is set.
    const place = scroll[next];
    mode = next;
    await tick();
    showPlace(place);
  }

  /** Switch the scale around today when it is in view, else around the middle of the view. */
  async function selectScale(next: TimelineScale) {
    if (next === scale) {
      return;
    }
    const todayVisible = todayCenter >= visible.left && todayCenter <= visible.left + visible.width;
    const offset = todayVisible ? todayCenter - visible.left : visible.width / 2;
    const day = dayAt(axis, visible.left + offset);
    scales[mode] = next;
    await tick();
    if (container) {
      container.scrollLeft = (day - axis.start) * axis.dayWidth - offset;
    }
  }

  /** Sort the rows and start at the first one, with its bar in view. */
  async function selectSortMode(next: ExplorerSortMode) {
    sortPreferencesStore.set(mode === 'specs' ? 'timelineSpecs' : 'timelineChanges', next);
    await tick();
    container?.scrollTo({ top: 0 });
    revealRow(0);
  }

  // The Outline Panel lists the months (or first letters) of the rows.
  const groupId = (start: number) => `timeline-rows-${start}`;
  let groups = $derived(
    mode === 'specs' ? groupSpecRows(specRows, specsSortMode) : groupChangeRows(changeRows, changesSortMode),
  );
  let groupIdByRow = $derived(new Map(groups.map((group) => [group.start, groupId(group.start)])));
  $effect(() => {
    outlineStore.publish(TIMELINE_TAB_ID, {
      entries: groups.map((group) => ({
        id: groupId(group.start),
        label: `${group.key === 'active' ? FIXED_LABELS.common.active : spanLabel(group.key)} (${group.count})`,
        level: 1,
        reveal: () => revealRow(group.start),
      })),
    });
  });
  $effect(() => (container ? outlineStore.attachScrollRoot(container) : undefined));

  // The axis can be dragged sideways, but not the names, the sort button, the scrollbars, or an open menu.
  $effect(() => {
    const element = container;
    return element
      ? attachDragScroll(element, (event) => {
          const area = element.getBoundingClientRect();
          const x = event.clientX - area.left;
          const inMenu = event.target instanceof Element && event.target.closest('[role=menu]');
          return !inMenu && x > nameWidth && x < element.clientWidth && event.clientY - area.top < element.clientHeight;
        })
      : undefined;
  });

  /** Scroll sideways so that the bar of a change row is in view. */
  function revealRow(index: number) {
    const row = mode === 'changes' ? changeRows[index] : undefined;
    if (!row || !container) {
      return;
    }
    const bar = barPosition(axis, row);
    if (barSide(bar, { left: container.scrollLeft, width: visible.width })) {
      container.scrollLeft = bar.left + bar.width / 2 - visible.width / 2;
    }
  }

  function showBar(event: MouseEvent, row: ChangeTimelineRow) {
    const bar = barPosition(axis, row);
    // The control disappears with the scroll, so hand the focus to the bar.
    (event.currentTarget as HTMLElement).parentElement
      ?.querySelector<HTMLElement>('[data-timeline-bar]')
      ?.focus({ preventScroll: true });
    container?.scrollTo({ left: bar.left + bar.width / 2 - visible.width / 2, behavior: 'smooth' });
  }

  function openChange(name: string) {
    tabStore.open(`/changes/${encodeURIComponent(name)}`);
  }

  function markerLabel(row: SpecTimelineRow, marker: TimelineMarker) {
    return marker.changes.length === 1
      ? `${row.spec}, ${marker.changes[0].archivedDate}: ${formatChangeName(marker.changes[0].name)}`
      : t(m.timeline_marker_changes, { spec: row.spec, date: marker.key, count: marker.changes.length });
  }

  function dateRange(row: ChangeTimelineRow) {
    if (!row.change.isArchived) {
      return row.startDate ? `${row.startDate} → ${t(m.timeline_today)}` : FIXED_LABELS.common.active;
    }
    return row.startDate && row.startDate !== row.endDate ? `${row.startDate} → ${row.endDate}` : (row.endDate ?? '');
  }

  // Put together once: merging classes for each of many hundred rows takes noticeable time.
  const focusClass = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';
  const nameCellClass = cn(
    'sticky left-0 z-10 flex w-(--timeline-name) shrink-0 cursor-pointer items-center gap-2 border-r border-border bg-background px-3 text-left transition-colors group-hover:bg-secondary',
    focusClass,
  );
  const markerClass = cn('flex cursor-pointer h-7 w-10 items-center justify-center gap-0 rounded-md transition-transform hover:scale-110', focusClass);
  const singleMarkerClass = cn(markerClass, 'absolute top-1');
  const barClass = cn('absolute cursor-pointer top-1/2 h-5 -translate-y-1/2 transition-opacity hover:opacity-80', focusClass);
  const archivedBarClass = cn(barClass, 'rounded bg-muted-foreground');
  const activeBarClass = cn(barClass, 'rounded-l border-2 border-r-0 border-info bg-info-bg');
  const edgeClass = cn(
    'sticky z-5 flex cursor-pointer h-6 w-6 shrink-0 items-center justify-center rounded-full border border-border bg-card text-xs text-muted-foreground shadow-sm transition-colors hover:text-foreground',
    focusClass,
  );
  const edgeClasses = {
    before: cn(edgeClass, 'left-[calc(var(--timeline-name)+0.25rem)]'),
    after: cn(edgeClass, 'right-1 ml-auto'),
  };
</script>

{#snippet markerFace(marker: TimelineMarker)}
  {#if marker.isFirst}
    <span class="inline-flex h-5 items-center gap-0.5 rounded-full bg-success px-1 text-[11px] font-semibold tabular-nums text-background">
      <Star class="h-3 w-3 fill-current" />
      {#if marker.changes.length > 1}{marker.changes.length}{/if}
    </span>
  {:else if marker.changes.length > 1}
    <span class="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-success px-1 text-[11px] font-semibold tabular-nums text-background">
      {marker.changes.length}
    </span>
  {:else}
    <span class="h-3 w-3 rounded-full bg-success"></span>
  {/if}
{/snippet}

{#snippet specRow(row: SpecTimelineRow, id: string | undefined)}
  {const lineStart = $derived(markerCenter(axis, row.markers[0]))}
  <li {id} class="group flex h-9 hover:bg-secondary/40" data-testid="timeline-spec-row">
    <button type="button" class={nameCellClass} title={row.spec} onclick={() => openSpecTab(row.spec)}>
      <TypeIndicator kind="spec" format="icon-box" size="sm" />
      <span class="min-w-0 flex-1 truncate text-sm text-foreground">{row.spec}</span>
    </button>
    <div class="relative shrink-0" style:width="{axis.width}px">
      <span
        aria-hidden="true"
        class="absolute top-1/2 h-0.5 -translate-y-1/2 bg-success"
        style:left="{lineStart}px"
        style:width="{Math.max(todayCenter - lineStart, 0)}px"
      ></span>
      {#each row.markers as marker (marker.key)}
        {const label = $derived(markerLabel(row, marker))}
        {#if marker.changes.length === 1}
          <button
            type="button"
            class={singleMarkerClass}
            style:left="{markerCenter(axis, marker) - 20}px"
            title={label}
            aria-label={label}
            data-timeline-marker={marker.key}
            onclick={() => openChangeAtDelta(marker.changes[0].name, row.spec)}
          >
            {@render markerFace(marker)}
          </button>
        {:else}
          <DropdownMenu.Root class="absolute top-1" style="left: {markerCenter(axis, marker) - 20}px">
            <DropdownMenu.Trigger class={markerClass} title={label} aria-label={label} data-timeline-marker={marker.key}>
              {@render markerFace(marker)}
            </DropdownMenu.Trigger>
            <DropdownMenu.Content class="max-h-80 max-w-96 overflow-y-auto">
              {#each marker.changes as change (change.name)}
                <DropdownMenu.Item class="gap-3" onSelect={() => openChangeAtDelta(change.name, row.spec)}>
                  <span class="shrink-0 text-xs tabular-nums text-muted-foreground">{change.archivedDate}</span>
                  <span class="min-w-0 truncate text-sm" title={change.name}>{formatChangeName(change.name)}</span>
                </DropdownMenu.Item>
              {/each}
            </DropdownMenu.Content>
          </DropdownMenu.Root>
        {/if}
      {/each}
    </div>
  </li>
{/snippet}

{#snippet changeRow(row: ChangeTimelineRow, id: string | undefined)}
  {const name = $derived(formatChangeName(row.change.name))}
  {const dates = $derived(dateRange(row))}
  {const label = $derived(`${name}, ${dates}`)}
  {const bar = $derived(barPosition(axis, row))}
  {const side = $derived(barSide(bar, visible))}
  <!-- There can be thousands of these, so the browser skips the ones out of view. Not for
       spec rows: it would also move their menus, which are placed in the window. -->
  <li {id} class="group flex h-12 hover:bg-secondary/40 [content-visibility:auto] [contain-intrinsic-height:3rem]" data-testid="timeline-change-row">
    <button type="button" class={nameCellClass} title={row.change.name} onclick={() => openChange(row.change.name)}>
      <TypeIndicator kind={row.change.isArchived ? 'archived-change' : 'active-change'} format="icon-box" size="sm" />
      <span class="flex min-w-0 flex-1 flex-col">
        <span class="truncate text-sm text-foreground">{name}</span>
        <span class="truncate text-xs tabular-nums text-muted-foreground">{dates}</span>
      </span>
    </button>
    <div class="relative flex shrink-0 items-center" style:width="{axis.width}px">
      <button
        type="button"
        class={row.change.isArchived ? archivedBarClass : activeBarClass}
        style:left="{bar.left}px"
        style:width="{bar.width}px"
        title={label}
        aria-label={label}
        data-timeline-bar
        onclick={() => openChange(row.change.name)}
      ></button>
      {#if side}
        {const edgeLabel = $derived(t(m.timeline_show_bar, { change: name }))}
        <button
          type="button"
          class={edgeClasses[side]}
          title={edgeLabel}
          aria-label={edgeLabel}
          data-timeline-edge={side}
          onclick={(event) => showBar(event, row)}
        >{side === 'before' ? '←' : '→'}</button>
      {/if}
    </div>
  </li>
{/snippet}

<div class="flex h-full min-h-80 flex-col" data-testid="timeline">
  <div class="shrink-0 px-4 pt-6 lg:px-6">
    <h1 class="flex items-center gap-2 text-2xl font-bold text-foreground">
      <IconBox icon={ChartGantt} variant="info" size="lg" />
      {FIXED_LABELS.common.timeline}
    </h1>
  </div>

  {#if !projectStore.activeProjectId}
    <EmptyState message={t(m.timeline_no_project)} icon={ChartGantt} />
  {:else if activeChanges.value.length === 0 && archivedChanges.value.length === 0}
    <EmptyState message={t(m.timeline_empty)} icon={ChartGantt} data-testid="timeline-empty" />
  {:else}
    <div class="shrink-0 space-y-3 px-4 pb-3 pt-3 lg:px-6">
      <div class="flex flex-wrap items-end justify-between gap-3">
        <UnderlineTabs tabs={modeTabs} activeId={mode} onSelect={(id) => void selectMode(id as TimelineMode)} />
        <div role="group" aria-label={FIXED_LABELS.timeline.scale} class="flex rounded-md border border-border p-0.5">
          {#each SCALES as option (option.id)}
            <button
              type="button"
              aria-pressed={scale === option.id}
              class={cn(
                'rounded px-3 py-1 text-xs font-medium transition-colors',
                scale === option.id ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground',
                focusClass,
              )}
              onclick={() => void selectScale(option.id)}
            >{option.label}</button>
          {/each}
        </div>
      </div>
      <p class="text-sm text-muted-foreground">
        {mode === 'specs' ? t(m.timeline_specs_description) : t(m.timeline_changes_description)}
      </p>
    </div>

    {#if rowCount === 0}
      <EmptyState message={t(m.timeline_specs_empty)} icon={ChartGantt} data-testid="timeline-specs-empty" />
    {:else}
      <!-- One scroll area: the axis sticks to its top and the names to its left. -->
      <div
        bind:this={container}
        bind:clientWidth={containerWidth}
        onscroll={(event) => rememberPlace(event.currentTarget)}
        class={cn(
          'min-h-0 flex-1 scroll-pt-12 overflow-auto border-t border-border scroll-pl-(--timeline-name) select-none [--timeline-name:9rem] md:[--timeline-name:17rem]',
          // A hand only where there is something to drag, and not for a fraction of a pixel.
          axis.width > visible.width + 1 && 'cursor-grab data-dragging:cursor-grabbing',
        )}
        data-testid="timeline-scroll"
      >
        <div style="width: calc(var(--timeline-name) + {axis.width}px)">
          <div class="sticky top-0 z-20 flex h-12 border-b border-border bg-card">
            <div
              bind:offsetWidth={nameWidth}
              class="sticky left-0 z-10 flex w-(--timeline-name) shrink-0 cursor-default items-center gap-2 border-r border-border bg-card px-3"
            >
              <span class="min-w-0 flex-1 truncate text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">{modeLabel}</span>
              <ExplorerSortControl
                value={mode === 'specs' ? specsSortMode : changesSortMode}
                onValueChange={(value) => void selectSortMode(value)}
                ariaLabel={`${modeLabel} ${FIXED_LABELS.explorer.sortBy}`}
              />
            </div>
            <div class="relative shrink-0 text-xs text-muted-foreground" style:width="{axis.width}px" aria-hidden="true">
              {#each axis.spans as span (span.key)}
                <div class="absolute top-0 h-6 border-l border-border" style:left="{span.left}px" style:width="{span.width}px">
                  <span class="sticky left-(--timeline-name) inline-block whitespace-nowrap px-1.5 leading-6 font-medium text-foreground">{spanLabel(span.key)}</span>
                </div>
              {/each}
              {#each axis.steps as step (step.key)}
                <div
                  class={cn(
                    'absolute bottom-0 flex h-6 items-center justify-center tabular-nums',
                    scale === 'month' && 'border-l border-border',
                  )}
                  style:left="{step.left}px"
                  style:width="{step.width}px"
                  data-timeline-step={step.key}
                >
                  <span
                    class={cn('rounded px-1 leading-5', isCurrentStep(axis, step) && 'bg-primary font-semibold text-primary-foreground')}
                    title={isCurrentStep(axis, step) ? t(m.timeline_today) : undefined}
                  >{stepLabel(step.key)}</span>
                </div>
              {/each}
            </div>
          </div>

          <div class="relative">
            <div class="pointer-events-none absolute inset-y-0 left-(--timeline-name)" style:width="{axis.width}px" aria-hidden="true">
              {#each axis.monthLines as left (left)}
                <span class="absolute inset-y-0 w-px bg-border" style:left="{left}px"></span>
              {/each}
              <span class="absolute inset-y-0 w-0.5 -translate-x-1/2 bg-primary" style:left="{todayCenter}px" data-testid="timeline-today"></span>
            </div>
            <ul class="relative divide-y divide-border/50">
              {#if mode === 'specs'}
                {#each specRows as row, index (row.spec)}
                  {@render specRow(row, groupIdByRow.get(index))}
                {/each}
              {:else}
                {#each changeRows as row, index (row.change.name)}
                  {@render changeRow(row, groupIdByRow.get(index))}
                {/each}
              {/if}
            </ul>
          </div>
        </div>
      </div>
    {/if}
  {/if}
</div>
