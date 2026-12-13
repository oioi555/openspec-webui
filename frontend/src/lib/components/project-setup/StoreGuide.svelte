<script lang="ts">
  import type { Snippet } from 'svelte';
  import { ChevronDown, ChevronRight, ExternalLink, Info, Store } from '@lucide/svelte';
  import { Badge } from '$lib/components/ui/badge';
  import * as Collapsible from '$lib/components/ui/collapsible';
  import { SectionHeader, SurfaceCard } from '$lib/components/shared/surface';
  import CopyCommandBlock from '$lib/components/shared/CopyCommandBlock.svelte';
  import { PROJECT_SETUP_OUTLINE_IDS } from '$lib/outlineEntries';
  import { OPENSPEC_STORES_SETUP_URL, OPENSPEC_STORES_TYPES_URL, OPENSPEC_STORES_WHEN_URL } from '$lib/openspecDocs';
  import { storeSetupType, type StoreSetupType } from '$lib/storeSetupType';
  import type { PointerStoreCheckout, StoreDiscoveryStatus } from '$lib/types/api';
  import { localeStore } from '$lib/state/locale.svelte.ts';
  import { t } from '$lib/i18n';
  import * as m from '$lib/paraglide/messages.js';
  import { FIXED_LABELS } from '$lib/uiText';

  // Project Setup's Store card for any project with a config: which Store setup
  // the project has (in the official guide's terms), what a Store is, what the
  // setup means for the team, and the team steps. Like the other Project Setup
  // cards, the header carries the description and the "See OpenSpec docs:"
  // line. The project's own relationship lines render as `children`, first.
  interface Props {
    relationship: {
      isStoreRoot: boolean;
      pointerStoreId: string | null;
      pointerStoreCheckout: PointerStoreCheckout | null;
      referenceStoreIds: string[];
    } | null;
    discoveryStatus: StoreDiscoveryStatus;
    children?: Snippet;
  }

  let { relationship, discoveryStatus, children }: Props = $props();

  let stepsOpen = $state(false);

  let setupType = $derived(storeSetupType(relationship, discoveryStatus));
  let hasReferences = $derived((relationship?.referenceStoreIds.length ?? 0) > 0);

  const TYPE_LABELS: Record<StoreSetupType, () => string> = {
    store: m.project_setup_store_type_store,
    'store-only': m.project_setup_store_type_store_only,
    'repo-local': m.project_setup_store_type_repo_local,
  };

  // One line on what the shown setup means for the team.
  let typeNote = $derived.by(() => {
    void localeStore.version;
    if (setupType === 'store') return t(m.project_setup_store_note_store);
    if (setupType === 'store-only') {
      return relationship?.pointerStoreCheckout === 'dedicated'
        ? t(m.project_setup_store_note_store_only_dedicated)
        : t(m.project_setup_store_note_store_only_shared);
    }
    if (setupType === 'repo-local') return t(m.project_setup_store_note_repo_local);
    return null;
  });

  // The team steps, in the Stores guide's order. Commands stay in English.
  const teamSteps: { text: () => string; command?: string }[] = [
    { text: m.project_setup_store_step_create, command: 'openspec store setup' },
    { text: m.project_setup_store_step_join, command: 'openspec store register <path>' },
    { text: m.project_setup_store_step_connect },
    { text: m.project_setup_store_step_references },
    { text: m.project_setup_store_step_worktrees },
  ];
</script>

{#snippet docsLink(href: string, label: string)}
  <a
    href={href}
    target="_blank"
    rel="noopener noreferrer"
    class="inline-flex items-center gap-1 underline hover:text-foreground"
  >
    {label}
    <ExternalLink class="h-3.5 w-3.5" />
  </a>
{/snippet}

<SurfaceCard id={PROJECT_SETUP_OUTLINE_IDS.store} shadow="sm" class="scroll-mt-4" data-testid="project-setup-store">
  <SectionHeader>
    <h2 class="flex flex-wrap items-center gap-2 text-lg font-semibold text-foreground">
      <Store class="h-5 w-5 text-muted-foreground" />
      {FIXED_LABELS.dashboard.storeRelationship}
      {#if setupType}
        <Badge variant="outline" class="font-mono" data-store-setup-type={setupType}>{t(TYPE_LABELS[setupType])}</Badge>
      {/if}
      {#if hasReferences}
        <Badge variant="secondary" data-store-references>{t(m.project_setup_store_references_badge)}</Badge>
      {/if}
    </h2>
    <!-- A one-line summary, then the docs line, as on the other cards -->
    <p class="mt-1 text-sm text-muted-foreground" data-testid="store-summary">{t(m.project_setup_store_summary)}</p>
    <p class="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
      <Info class="h-5 w-5 shrink-0 text-info" />
      {t(m.docs_intro)}
      {@render docsLink(OPENSPEC_STORES_WHEN_URL, t(m.project_setup_store_docs_when))}
      ·
      {@render docsLink(OPENSPEC_STORES_TYPES_URL, t(m.project_setup_store_docs_types))}
      ·
      {@render docsLink(OPENSPEC_STORES_SETUP_URL, t(m.project_setup_store_docs_setup))}
    </p>
  </SectionHeader>

  <div class="space-y-3 px-6 py-4">
    {@render children?.()}

    {#if typeNote || hasReferences}
      <div class="space-y-1 text-sm text-muted-foreground" data-testid="store-type-note">
        {#if typeNote}<p>{typeNote}</p>{/if}
        {#if hasReferences}<p>{t(m.project_setup_store_note_references)}</p>{/if}
      </div>
    {/if}

    <!-- When a Store helps; most projects never need one -->
    <div class="space-y-1 text-sm text-muted-foreground" data-testid="store-explanation">
      <p>{t(m.project_setup_store_when)}</p>
      <p>{t(m.project_setup_store_most_stay)}</p>
    </div>

    <Collapsible.Root
      open={stepsOpen}
      onOpenChange={(open) => {
        stepsOpen = open;
      }}
      data-testid="store-team-steps"
    >
      <Collapsible.Trigger class="flex items-center gap-1 text-sm font-medium text-foreground hover:underline">
        {#if stepsOpen}
          <ChevronDown class="h-4 w-4 text-muted-foreground" />
        {:else}
          <ChevronRight class="h-4 w-4 text-muted-foreground" />
        {/if}
        {t(m.project_setup_store_steps_toggle)}
      </Collapsible.Trigger>
      <Collapsible.Content>
        <ol class="mt-3 list-decimal space-y-3 pl-5 text-sm text-muted-foreground">
          {#each teamSteps as step}
            <li class="space-y-1">
              <p>{t(step.text)}</p>
              {#if step.command}
                <CopyCommandBlock caption={null} command={step.command} />
              {/if}
            </li>
          {/each}
        </ol>
      </Collapsible.Content>
    </Collapsible.Root>
  </div>
</SurfaceCard>
