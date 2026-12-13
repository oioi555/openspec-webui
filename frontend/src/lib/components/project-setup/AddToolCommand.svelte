<script lang="ts">
  import { Search } from '@lucide/svelte';
  import CopyCommandBlock from '$lib/components/shared/CopyCommandBlock.svelte';
  import { t } from '$lib/i18n';
  import * as m from '$lib/paraglide/messages.js';
  import { toolReferenceStore } from '$lib/state/toolReference.svelte.ts';
  import { filterOfficialToolDefinitions } from '$lib/toolCompatibilityReference';
  import { buildInitCommand, toolAddChoices } from '$lib/toolsGuidance';

  // The copyable `openspec init <path> --tools <id>` with a tool picker. A
  // machine add leaves out tools that have no global skills folder; a
  // repository add offers every tool.
  interface Props {
    projectPath: string;
    target: 'machine' | 'repository';
  }

  let { projectPath, target }: Props = $props();

  const toolReference = $derived(toolReferenceStore.reference);
  let toolQuery = $state('');
  let toolId = $state('claude');
  let choices = $derived(
    filterOfficialToolDefinitions(
      toolAddChoices(toolReference?.officialDefinitions ?? [], toolReference?.scopeSupport, target),
      toolQuery,
    ),
  );
  let selectedToolId = $derived(
    choices.some((definition) => definition.id === toolId) ? toolId : (choices[0]?.id ?? toolId),
  );
</script>

<div data-tools-command={target === 'repository' ? 'repository-add' : 'machine-add'}>
  <div class="text-xs text-muted-foreground">
    {target === 'repository' ? t(m.settings_tools_cmd_repository_add) : t(m.settings_tools_cmd_machine_add)}
  </div>
  <div class="mt-1 flex flex-wrap items-center gap-2">
    <label class="relative min-w-0 flex-1 sm:max-w-xs">
      <span class="sr-only">{t(m.tool_reference_search_label)}</span>
      <Search class="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
      <input
        type="search"
        value={toolQuery}
        oninput={(event) => toolQuery = event.currentTarget.value}
        placeholder={t(m.tool_reference_search_placeholder)}
        class="h-8 w-full rounded-sm border border-border bg-background pl-8 pr-2 text-xs text-foreground outline-none placeholder:text-muted-foreground focus:ring-2 focus:ring-ring"
      />
    </label>
    <select
      aria-label={t(m.settings_tools_cmd_tool_label)}
      value={toolId}
      onchange={(event) => toolId = event.currentTarget.value}
      class="h-8 min-w-0 rounded-sm border border-border bg-background px-2 text-xs text-foreground"
    >
      {#each choices as definition (definition.id)}
        <option value={definition.id}>{definition.name} ({definition.id})</option>
      {/each}
    </select>
  </div>
  <CopyCommandBlock caption={null} command={buildInitCommand(projectPath, ['--tools', selectedToolId])} title={projectPath} />
</div>
