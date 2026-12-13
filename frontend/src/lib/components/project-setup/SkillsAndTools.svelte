<script lang="ts">
  import { ChevronDown, ChevronRight, ExternalLink, Info, RefreshCw, Settings, Wrench } from '@lucide/svelte';
  import { Callout } from '$lib/components/shared/callout';
  import CopyCommandBlock from '$lib/components/shared/CopyCommandBlock.svelte';
  import { SectionHeader, SurfaceCard } from '$lib/components/shared/surface';
  import { Badge } from '$lib/components/ui/badge';
  import { Button } from '$lib/components/ui/button';
  import * as Collapsible from '$lib/components/ui/collapsible';
  import AddToolCommand from './AddToolCommand.svelte';
  import IntegrationRows from './IntegrationRows.svelte';
  import { t } from '$lib/i18n';
  import * as m from '$lib/paraglide/messages.js';
  import { OPENSPEC_INIT_DOCS_URL, OPENSPEC_SUPPORTED_TOOLS_DOCS_URL } from '$lib/openspecDocs';
  import { PROJECT_SETUP_OUTLINE_IDS } from '$lib/outlineEntries';
  import { deriveSkillsStatus, skillsUpdateCommand } from '$lib/projectStatusCore';
  import { skillsVersionText } from '$lib/projectStatusText';
  import { commandPreferencesStore } from '$lib/state/commandPreferences.svelte.ts';
  import { localeStore } from '$lib/state/locale.svelte.ts';
  import { projectStore } from '$lib/state/projects.svelte.ts';
  import { projectVersionStatusStore } from '$lib/state/projectVersionStatus.svelte.ts';
  import { tabStore } from '$lib/state/tabs.svelte.ts';
  import { toolReferenceStore } from '$lib/state/toolReference.svelte.ts';
  import {
    buildInitCommand,
    formatToolList,
    groupIntegrationsByScope,
    projectSkillsMode,
    resolveToolCommandState,
  } from '$lib/toolsGuidance';
  import { FIXED_LABELS } from '$lib/uiText';

  // The active project's OpenSpec skills. A project either uses the
  // machine-shared skills, which Settings lists and updates for every project,
  // or keeps project-specific skills in its repository, which are managed here.
  // Every command takes the project's path; copying never runs it.

  let activeRepositoryPath = $derived(
    projectStore.projects.find((p) => p.id === projectStore.activeProjectId)?.path ?? null,
  );

  let skills = $derived(deriveSkillsStatus(projectVersionStatusStore.snapshot, activeRepositoryPath));

  let availabilityReady = $derived(commandPreferencesStore.availability.status === 'ready');
  let integrations = $derived(commandPreferencesStore.availability.integrations);
  let skillsScope = $derived(commandPreferencesStore.availability.skillsScope);
  const toolReference = $derived(toolReferenceStore.reference);
  let toolNames = $derived(toolReferenceStore.toolNames);
  let toolGroups = $derived(groupIntegrationsByScope(integrations));
  let mode = $derived(projectSkillsMode(integrations));
  let toolCommandState = $derived(resolveToolCommandState({
    integrations,
    copilotCloud: commandPreferencesStore.availability.copilotCloud,
    toolNames,
    scopeSupport: toolReference?.scopeSupport,
  }));

  // Machine-shared skills are updated once from Settings; only a project's own
  // files (its skills, or leftover 1.x files) are updated from here.
  let projectUpdateCommand = $derived.by(() => {
    if (!activeRepositoryPath) return null;
    if (skills.kind === 'legacy-cleanup' || mode === 'project') return skillsUpdateCommand(skills, activeRepositoryPath);
    return null;
  });
  let sharedOutdated = $derived(mode === 'shared' && skills.kind === 'outdated');

  // What each kind means, and what a switch does: the CLI changes the files,
  // but committing them and setting up teammates' machines is left to people.
  let kindsOpen = $state(false);
  const sharedPoints = [m.project_setup_skills_kinds_shared_1, m.project_setup_skills_kinds_shared_2, m.project_setup_skills_kinds_shared_3];
  const projectPoints = [m.project_setup_skills_kinds_project_1, m.project_setup_skills_kinds_project_2, m.project_setup_skills_kinds_project_3];
  const toProjectSteps = [m.project_setup_skills_to_project_step_1, m.project_setup_skills_to_project_step_2];
  const toSharedSteps = [m.project_setup_skills_to_shared_step_1, m.project_setup_skills_to_shared_step_2, m.project_setup_skills_to_shared_step_3];

  // Scope support and display names come from the served tool reference.
  $effect(() => {
    void toolReferenceStore.load();
  });
</script>

{#snippet switchSteps(steps: typeof toSharedSteps)}
  <ol class="list-decimal space-y-1 pl-5 text-sm text-muted-foreground">
    {#each steps as step}
      <li>{t(step)}</li>
    {/each}
  </ol>
{/snippet}

<SurfaceCard id={PROJECT_SETUP_OUTLINE_IDS.skillsAndTools} shadow="sm" class="scroll-mt-4" data-testid="project-setup-skills-and-tools">
  <SectionHeader>
    <div class="flex flex-col gap-2 md:flex-row md:items-start md:justify-between">
      <div>
        <h2 class="flex items-center gap-2 text-lg font-semibold text-foreground">
          <Wrench class="h-5 w-5 text-muted-foreground" />
          {FIXED_LABELS.common.skillsAndTools}
        </h2>
        <p class="mt-1 text-sm text-muted-foreground">{t(m.project_setup_skills_description)}</p>
        <p class="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          <Info class="h-5 w-5 shrink-0 text-info" />
          {t(m.docs_intro)}
          <a
            href={OPENSPEC_SUPPORTED_TOOLS_DOCS_URL}
            target="_blank"
            rel="noopener noreferrer"
            class="inline-flex items-center gap-1 underline hover:text-foreground"
          >
            {t(m.settings_docs_supported_tools)}
            <ExternalLink class="h-3.5 w-3.5" />
          </a>
          ·
          <a
            href={OPENSPEC_INIT_DOCS_URL}
            target="_blank"
            rel="noopener noreferrer"
            class="inline-flex items-center gap-1 underline hover:text-foreground"
          >
            {t(m.settings_docs_init_command)}
            <ExternalLink class="h-3.5 w-3.5" />
          </a>
        </p>
      </div>
      <Button
        variant="ghost"
        size="icon"
        class="size-8 shrink-0 text-muted-foreground hover:text-foreground"
        disabled={commandPreferencesStore.availabilityLoading}
        aria-label={commandPreferencesStore.availabilityLoading ? t(m.settings_tools_refreshing) : t(m.settings_tools_refresh)}
        onclick={() => commandPreferencesStore.refreshAvailability()}
      >
        <RefreshCw class={`h-4 w-4 ${commandPreferencesStore.availabilityLoading ? 'animate-spin' : ''}`} />
      </Button>
    </div>
  </SectionHeader>

  <div class="space-y-4 p-4">
    {#if commandPreferencesStore.availabilityLoading && !availabilityReady}
      <Callout variant="info">
        {t(m.settings_commands_checking)}
      </Callout>
    {:else if !activeRepositoryPath}
      <p class="text-xs text-muted-foreground">{t(m.settings_tools_no_active_project)}</p>
    {:else if mode === 'none'}
      <Callout variant="warning">
        {t(m.settings_tools_no_integrations)}
      </Callout>
      <CopyCommandBlock caption={t(m.settings_tools_cmd_init)} command={buildInitCommand(activeRepositoryPath)} title={activeRepositoryPath} />
    {:else}
      <!-- Which skills this project uses, and where they are managed -->
      <div class="space-y-2" data-testid="project-setup-skills-status" data-skills-mode={mode}>
        <div class="flex flex-wrap items-center gap-2">
          <Badge variant={mode === 'project' ? 'default' : 'secondary'}>
            {mode === 'project' ? t(m.project_setup_skills_badge_project) : t(m.project_setup_skills_badge_shared)}
          </Badge>
          <span class="text-sm font-medium text-foreground">
            {mode === 'project' ? t(m.project_setup_skills_mode_project) : t(m.project_setup_skills_mode_shared)}
          </span>
          {#if skills.kind !== 'unknown' && skills.kind !== 'none'}
            <span class="text-sm text-muted-foreground">{skillsVersionText(skills)}</span>
          {/if}
        </div>
        <p class="text-sm text-muted-foreground">
          {mode === 'project' ? t(m.project_setup_skills_mode_project_hint) : t(m.project_setup_skills_mode_shared_hint)}
        </p>

        <Collapsible.Root open={kindsOpen} onOpenChange={(open) => (kindsOpen = open)} data-testid="project-setup-skills-kinds">
          <Collapsible.Trigger class="inline-flex items-center gap-1 text-sm text-muted-foreground underline-offset-2 hover:text-foreground hover:underline cursor-pointer">
            {#if kindsOpen}
              <ChevronDown class="h-4 w-4" />
            {:else}
              <ChevronRight class="h-4 w-4" />
            {/if}
            {t(m.project_setup_skills_kinds_toggle)}
          </Collapsible.Trigger>
          <Collapsible.Content>
            <div class="mt-2 grid gap-3 rounded-md border border-border/60 bg-muted/30 p-3 md:grid-cols-2">
              {#each [{ kind: 'shared', label: t(m.project_setup_skills_badge_shared), points: sharedPoints }, { kind: 'project', label: t(m.project_setup_skills_badge_project), points: projectPoints }] as column (column.kind)}
                <div data-skills-kind={column.kind}>
                  <div class="flex items-center gap-2">
                    <Badge variant={column.kind === 'project' ? 'default' : 'secondary'}>{column.label}</Badge>
                    {#if column.kind === mode}
                      <span class="text-xs text-muted-foreground">{t(m.project_setup_skills_kinds_current)}</span>
                    {/if}
                  </div>
                  <ul class="mt-1.5 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
                    {#each column.points as point}
                      <li>{t(point)}</li>
                    {/each}
                  </ul>
                </div>
              {/each}
            </div>
          </Collapsible.Content>
        </Collapsible.Root>

        {#if mode === 'shared'}
          {#if sharedOutdated}
            <Callout variant="warning">
              {t(m.project_setup_skills_shared_outdated)}
            </Callout>
          {/if}
          <div class="flex flex-wrap gap-2">
            <Button
              variant="outline"
              size="sm"
              data-testid="project-setup-skills-open-settings"
              onclick={() => tabStore.openSettings({ initialSection: sharedOutdated ? 'versions' : 'tools' })}
            >
              <Settings class="h-4 w-4" />
              {sharedOutdated ? t(m.project_setup_skills_open_settings_versions) : t(m.project_setup_skills_open_settings_tools)}
            </Button>
          </div>
        {/if}

        {#if projectUpdateCommand}
          <CopyCommandBlock
            caption={skills.kind === 'legacy-cleanup' ? t(m.project_setup_skills_update_legacy) : t(m.project_setup_skills_update_project)}
            command={projectUpdateCommand}
            title={activeRepositoryPath}
          />
        {/if}
      </div>

      {#if mode === 'project'}
        <!-- The project-specific skills kept in this repository -->
        <div data-tools-group="repository">
          <h3 class="text-sm font-semibold text-foreground">{t(m.settings_tools_group_repository)}</h3>
          <p class="mt-0.5 text-xs text-muted-foreground" data-skills-scope={skillsScope ?? 'none'}>
            {skillsScope === 'project' ? t(m.settings_tools_skills_scope_recorded) : t(m.settings_tools_skills_scope_not_recorded)}
          </p>
          <IntegrationRows rows={toolGroups.repository} {toolNames} scopeSupport={toolReference?.scopeSupport} />
        </div>
      {/if}

      <!-- Commands that change this project's setup -->
      <div class="space-y-3">
        <div>
          <div class="text-xs uppercase tracking-wide text-muted-foreground">{t(m.settings_tools_actions_heading)}</div>
          <p class="mt-1 text-xs text-muted-foreground" data-testid="skills-copy-note">{t(m.project_setup_skills_copy_note)}</p>
        </div>

        {#if mode === 'project'}
          <AddToolCommand projectPath={activeRepositoryPath} target="repository" />
        {/if}

        {#if toolCommandState.keepInRepository}
          <div class="space-y-2" data-switch-steps="project">
            <CopyCommandBlock caption={t(m.settings_tools_cmd_keep_in_repository)} command={buildInitCommand(activeRepositoryPath, ['--scope', 'project'])} title={activeRepositoryPath} />
            {@render switchSteps(toProjectSteps)}
          </div>
        {/if}

        {#if toolCommandState.moveToGlobal}
          {#if toolCommandState.moveToGlobal.offered}
            <div class="space-y-2" data-switch-steps="shared">
              <CopyCommandBlock caption={t(m.settings_tools_cmd_move_to_global)} command={buildInitCommand(activeRepositoryPath, ['--scope', 'global'])} title={activeRepositoryPath} />
              {@render switchSteps(toSharedSteps)}
            </div>
          {/if}
          {#if toolCommandState.moveToGlobal.blockingTools.length > 0}
            <Callout variant="info">
              {t(m.settings_tools_cmd_move_blocked_tools, { tools: formatToolList(toolCommandState.moveToGlobal.blockingTools, localeStore.value) })}
            </Callout>
          {/if}
          {#if toolCommandState.moveToGlobal.copilotCloud}
            <Callout variant="info">
              {t(m.settings_tools_cmd_move_blocked_copilot)}
            </Callout>
          {/if}
        {/if}
      </div>
    {/if}
  </div>
</SurfaceCard>
