<script lang="ts">
  import { onMount } from 'svelte';
  import { PackageCheck, Store, Wrench } from '@lucide/svelte';
  import { IconBox } from '$lib/components/shared/icon-box';
  import { t } from '$lib/i18n';
  import * as m from '$lib/paraglide/messages.js';
  import {
    deriveSkillsStatus,
    deriveStoreStatus,
    deriveToolsStatus,
    skillsTone,
    toolsTone,
    type StoreStatus,
    type ToolsStatus,
  } from '$lib/projectStatusCore';
  import { project } from '$lib/state/appData.svelte.ts';
  import { commandPreferencesStore } from '$lib/state/commandPreferences.svelte.ts';
  import { projectStore } from '$lib/state/projects.svelte.ts';
  import { projectVersionStatusStore } from '$lib/state/projectVersionStatus.svelte.ts';
  import { storeDiscoveryStore } from '$lib/state/storeDiscovery.svelte.ts';
  import { tabStore } from '$lib/state/tabs.svelte.ts';
  import { toolReferenceStore } from '$lib/state/toolReference.svelte.ts';
  import { resolveStoreRelationship } from '$lib/storeHelpers';
  import { skillsStatusText } from '$lib/projectStatusText';
  import { PROJECT_SETUP_OUTLINE_IDS } from '$lib/outlineEntries';

  interface Props {
    /** Called after a row was chosen, e.g. to close the narrow overlay. */
    onNavigate?: () => void;
  }

  let { onNavigate }: Props = $props();

  // Tool display names come from the served reference.
  onMount(() => {
    void toolReferenceStore.load();
  });

  const activePath = $derived(
    projectStore.projects.find((entry) => entry.id === projectStore.activeProjectId)?.path ?? null,
  );
  const skills = $derived(deriveSkillsStatus(projectVersionStatusStore.snapshot, activePath));
  const tools = $derived(
    deriveToolsStatus(
      commandPreferencesStore.availability,
      commandPreferencesStore.availabilityLoading,
      toolReferenceStore.toolNames,
    ),
  );
  const store = $derived(
    deriveStoreStatus(
      project.value && activePath
        ? resolveStoreRelationship(
            {
              path: activePath,
              pointerStoreId: project.value.pointerStoreId ?? null,
              referenceStoreIds: project.value.referenceStoreIds ?? [],
            },
            storeDiscoveryStore.stores,
          )
        : null,
    ),
  );

  function toolsText(status: ToolsStatus): string {
    switch (status.kind) {
      case 'detected':
        return status.names.join(', ');
      case 'none':
        return t(m.project_status_tools_none);
      default:
        return t(m.project_status_unknown);
    }
  }

  function storeText(status: StoreStatus): string {
    const parts: string[] = [];
    if (status.isStoreRoot) parts.push(t(m.project_status_store_root));
    if (status.pointerStoreId) parts.push(t(m.project_status_store_pointer, { id: status.pointerStoreId }));
    if (status.referenceCount > 0) parts.push(t(m.project_status_store_references, { count: status.referenceCount }));
    return parts.join(' · ');
  }

  // Each row opens the Project Setup section that shows it in full.
  function openProjectSetupAt(section: string) {
    onNavigate?.();
    tabStore.openProjectSetup({ initialSection: section });
  }

  const rowClass =
    'flex w-full flex-col gap-1 border-b border-border/50 px-3 py-2.5 text-left text-muted-foreground transition-colors hover:bg-secondary/70 hover:text-foreground';
  const valueClass = 'block w-full min-w-0 text-xs leading-snug text-foreground/80';
</script>

<ul data-testid="outline-project-status">
  <li>
    <button type="button" class={rowClass} data-testid="project-status-skills" onclick={() => openProjectSetupAt(PROJECT_SETUP_OUTLINE_IDS.skillsAndTools)}>
      <span class="flex w-full min-w-0 items-center gap-2">
        <IconBox icon={PackageCheck} variant={skillsTone(skills)} size="sm" />
        <span class="min-w-0 flex-1 truncate text-sm font-medium text-foreground">{t(m.project_status_skills)}</span>
      </span>
      <span class={valueClass}>{skillsStatusText(skills)}</span>
    </button>
  </li>

  <li>
    <button type="button" class={rowClass} data-testid="project-status-tools" onclick={() => openProjectSetupAt(PROJECT_SETUP_OUTLINE_IDS.skillsAndTools)}>
      <span class="flex w-full min-w-0 items-center gap-2">
        <IconBox icon={Wrench} variant={toolsTone(tools)} size="sm" />
        <span class="min-w-0 flex-1 truncate text-sm font-medium text-foreground">{t(m.project_status_tools)}</span>
      </span>
      <span class={valueClass}>{toolsText(tools)}</span>
    </button>
  </li>

  {#if store}
    <li>
      <button type="button" class={rowClass} data-testid="project-status-store" onclick={() => openProjectSetupAt(PROJECT_SETUP_OUTLINE_IDS.store)}>
        <span class="flex w-full min-w-0 items-center gap-2">
          <IconBox icon={Store} variant="info" size="sm" />
          <span class="min-w-0 flex-1 truncate text-sm font-medium text-foreground">{t(m.project_status_store)}</span>
        </span>
        <span class={valueClass}>{storeText(store)}</span>
      </button>
    </li>
  {/if}
</ul>
