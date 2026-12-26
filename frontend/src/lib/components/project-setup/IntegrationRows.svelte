<script lang="ts">
  import { Badge } from '$lib/components/ui/badge';
  import { t } from '$lib/i18n';
  import * as m from '$lib/paraglide/messages.js';
  import { localeStore } from '$lib/state/locale.svelte.ts';
  import { formatToolList, integrationScopeKind, isLegacyCommandOnly, sharedTargetNames } from '$lib/toolsGuidance';
  import type { DetectedIntegration, ToolScopeKind } from '$lib/types/api';

  // Detected OpenSpec integrations, one row each, for the Settings machine list
  // and Project Setup's Skills & Tools groups.
  interface Props {
    rows: DetectedIntegration[];
    toolNames: Readonly<Record<string, string>>;
    scopeSupport?: Parameters<typeof integrationScopeKind>[2];
  }

  let { rows, toolNames, scopeSupport = undefined }: Props = $props();

  function getDeliveryLabel(integration: DetectedIntegration): string {
    switch (integration.delivery) {
      case 'commands':
        return t(m.settings_tools_delivery_commands);
      case 'skills':
        return t(m.settings_tools_delivery_skills);
      case 'both':
        return t(m.settings_tools_delivery_both);
    }
  }
  function getScopeKindLabel(kind: ToolScopeKind): string {
    switch (kind) {
      case 'universal':
        return t(m.settings_tools_scope_kind_universal);
      case 'linked':
        return t(m.settings_tools_scope_kind_linked);
      case 'project-only':
        return t(m.settings_tools_scope_kind_project_only);
    }
  }
  function getIntegrationLabel(integration: DetectedIntegration): string {
    const targetNames = sharedTargetNames(integration, toolNames);
    if (targetNames) {
      return t(m.settings_tools_shared_targets, { tools: formatToolList(targetNames, localeStore.value) });
    }
    switch (integration.sharedSkillTarget) {
      case 'zed':
        return t(m.settings_tools_shared_target_zed);
      case 'agents':
        return t(m.settings_tools_shared_target_agents);
      case 'codex':
        return t(m.settings_tools_shared_target_codex);
      case 'legacy':
        return t(m.settings_tools_shared_target_legacy);
      default:
        return integration.tool;
    }
  }
</script>

<div class="mt-2 divide-y divide-border overflow-hidden rounded-md border border-border bg-secondary/50">
  {#each rows as integration (integration.scope + integration.tool + integration.source)}
    {const scopeKind = $derived(integrationScopeKind(integration, toolNames, scopeSupport))}
    <div class="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-start sm:justify-between">
      <div class="min-w-0 flex-1">
        <div class="flex flex-wrap items-center gap-2">
          <span class="font-medium text-foreground">{getIntegrationLabel(integration)}</span>
          <Badge variant="secondary">{getDeliveryLabel(integration)}</Badge>
          {#if scopeKind}
            <Badge variant="outline" data-scope-kind={scopeKind}>{getScopeKindLabel(scopeKind)}</Badge>
          {/if}
          {#if isLegacyCommandOnly(integration)}
            <Badge variant="warning">{t(m.settings_tools_legacy_label)}</Badge>
          {/if}
        </div>
        <div class="mt-1 text-xs text-muted-foreground">
          {t(m.settings_tools_detected)}: <code class="rounded bg-background px-1 py-0.5">{integration.source}</code>
        </div>
        {#if isLegacyCommandOnly(integration)}
          <p class="mt-1 text-xs text-muted-foreground">{t(m.settings_tools_legacy_hint)}</p>
        {/if}
        {#if scopeKind === 'project-only'}
          <p class="mt-1 text-xs text-muted-foreground">{t(m.settings_tools_scope_kind_project_only_hint)}</p>
        {/if}
      </div>
      <div class="min-w-0 shrink-0 sm:text-right">
        <div class="text-xs uppercase tracking-wide text-muted-foreground">{t(m.settings_tools_example)}</div>
        <code class="mt-0.5 block max-w-full overflow-x-auto rounded bg-background px-1.5 py-0.5 text-xs text-primary">{integration.example}</code>
      </div>
    </div>
  {/each}
</div>
