<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import { ChevronDown, ChevronRight, ExternalLink, Store } from '@lucide/svelte';
  import { toast } from 'svelte-sonner';
  import { Badge } from '$lib/components/ui/badge';
  import { Button } from '$lib/components/ui/button';
  import * as Collapsible from '$lib/components/ui/collapsible';
  import { SurfaceCard } from '$lib/components/shared/surface';
  import { getStoreCheckout } from '$lib/api';
  import type { StoreCheckoutResult } from '$lib/types/api';
  import { project } from '$lib/state/appData.svelte.ts';
  import { projectStore } from '$lib/state/projects.svelte.ts';
  import { storeDiscoveryStore } from '$lib/state/storeDiscovery.svelte.ts';
  import { mergeUnifiedProjectList, resolveActiveStoreRelationship, resolveStoreRoot } from '$lib/storeHelpers';
  import {
    createStoreCheckoutLoader,
    deriveDedicatedStoreLine,
    needsStoreCheckout,
    resolvePlanningStoreTarget,
  } from '$lib/storeCheckoutCore';
  import { OPENSPEC_STORES_GUIDE_URL } from '$lib/openspecDocs';
  import { t } from '$lib/i18n';
  import * as m from '$lib/paraglide/messages.js';
  import { FIXED_LABELS } from '$lib/uiText';

  // The active project's Store pointer and references in one compact line, for
  // the Dashboard (references collapsed) and Project Setup (expanded). The
  // Dashboard passes its Project Setup summary as `lead`, which renders first in
  // the same row, so a Store project still gets a single line; with a lead the
  // line renders even without a Store relationship.
  interface Props {
    references?: 'collapsed' | 'expanded';
    lead?: Snippet;
  }

  let { references = 'collapsed', lead = undefined }: Props = $props();

  let referencesOpen = $state(untrack(() => references === 'expanded'));

  // Use the active registry project's path (the project root), not the config file path
  let activeRegistryProject = $derived(
    projectStore.projects.find((p) => p.id === projectStore.activeProjectId) ?? null
  );

  let storeRelationship = $derived(
    resolveActiveStoreRelationship(project.value, activeRegistryProject?.path ?? null, storeDiscoveryStore.stores)
  );

  // Dedicated store checkouts (OpenSpec 2.4.0+): only the CLI knows where the
  // project's own checkout is. Shared pointers never ask.
  let storeCheckoutAnswer = $state<StoreCheckoutResult | null>(null);
  const storeCheckoutLoader = createStoreCheckoutLoader(getStoreCheckout, (answer) => {
    storeCheckoutAnswer = answer;
  });
  let pointerStoreCheckout = $derived(storeRelationship?.pointerStoreCheckout ?? null);
  let dedicatedStoreLine = $derived(deriveDedicatedStoreLine(pointerStoreCheckout, storeCheckoutAnswer));
  // Store content for the line: a pointer (resolved or not) or references. A pure
  // Store root has none and keeps only the Dashboard header badge.
  let hasStoreContent = $derived(
    Boolean(storeRelationship && (storeRelationship.pointerStoreId || dedicatedStoreLine || storeRelationship.referenceStoreIds.length > 0))
  );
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
</script>

<!-- Store Relationship Bar (compact single-line, only for pointer/references, not pure Store root) -->
{#if lead || hasStoreContent}
  <SurfaceCard
    shadow="sm"
    class="p-0 overflow-hidden"
    role="navigation"
    aria-label={lead ? FIXED_LABELS.common.projectSetup : FIXED_LABELS.dashboard.storeRelationship}
  >
    <Collapsible.Root open={referencesOpen} onOpenChange={(open) => (referencesOpen = open)}>
      <div class="flex flex-wrap items-center gap-3 px-4 py-3">
        {#if lead}
          {@render lead()}
          {#if hasStoreContent}
            <span class="h-5 w-px shrink-0 bg-border" aria-hidden="true"></span>
          {/if}
        {/if}
        <!-- Pointer store segment -->
        {#if dedicatedStoreLine}
          <!-- Dedicated checkout or invalid declaration: resolved by the CLI, never the registered checkout -->
          {const declaredStoreId = $derived(storeRelationship?.pointerStoreId ?? null)}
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
        {:else if storeRelationship?.pointerStoreId}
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
        {#if storeRelationship && storeRelationship.referenceStoreIds.length > 0}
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
      {#if storeRelationship && storeRelationship.referenceStoreIds.length > 0}
        <Collapsible.Content>
          <div class="border-t border-border/50 px-4 py-3 space-y-2">
            {#each storeRelationship.referenceStoreIds as refStoreId}
              {const refRow = $derived(mergedRows.find((r) => r.storeId === refStoreId) ?? null)}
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
