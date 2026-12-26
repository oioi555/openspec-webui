<script lang="ts">
  import { untrack } from 'svelte';
  import { CircleOff, Copy, ExternalLink, FolderCog, Info, Monitor, Moon, Network, RefreshCw, Sun } from '@lucide/svelte';
  import { toolReferenceStore } from '$lib/state/toolReference.svelte.ts';
  import {
    PROJECT_UPDATE_COMMAND,
    buildProjectForceUpdateCommand,
    buildProjectUpdateCommand,
    isOpenSpecV2OrLater,
  } from '$lib/state/projectVersionStatusCore';
  import { projectVersionStatusStore } from '$lib/state/projectVersionStatus.svelte.ts';
  import { Callout } from '$lib/components/shared/callout';
  import ToolCompatibilityDialog from './ToolCompatibilityDialog.svelte';
  import IntegrationRows from '$lib/components/project-setup/IntegrationRows.svelte';
  import AddToolCommand from '$lib/components/project-setup/AddToolCommand.svelte';
  import { OptionCard } from '$lib/components/shared/option-card';
  import { InsetPanel, SectionHeader, SurfaceCard } from '$lib/components/shared/surface';
  import { Badge } from '$lib/components/ui/badge';
  import { Button } from '$lib/components/ui/button';
  import * as Select from '$lib/components/ui/select';
  import { Input } from '$lib/components/ui/input';
  import { isValidEditorTemplate, OPEN_FILES_WITH_OPTIONS, type OpenFilesWith } from '$lib/markdownLinks';
  import { t } from '$lib/i18n';
  import {
    OPENSPEC_COMMANDS_DOCS_URL,
    OPENSPEC_INIT_DOCS_URL,
    OPENSPEC_INSTALL_DOCS_URL,
    OPENSPEC_MULTI_LANGUAGE_DOCS_URL,
    OPENSPEC_SUPPORTED_TOOLS_DOCS_URL,
    OPENSPEC_WORKFLOWS_DOCS_URL,
  } from '$lib/openspecDocs';
  import { projectStore } from '$lib/state/projects.svelte.ts';
  import { groupIntegrationsByScope, projectSkillsMode } from '$lib/toolsGuidance';
  import { buildArtifactLanguageInitCommand } from '$lib/locale';
  import { LOCALE_LABELS, localeStore, type AppLocale } from '$lib/state/locale.svelte.ts';
  import * as m from '$lib/paraglide/messages.js';
  import { getWorkflowMetadata } from '$lib/workflowMetadata';
  import { copyToClipboard } from '$lib/utils';
  import { versionStatusStore } from '$lib/state/versionStatus.svelte.ts';
  import { RELEASE_PAGE_URLS, resolveUpdateCommand, UPDATE_COMMANDS, type VersionedToolId } from '$lib/state/versionStatusCore';
  import type { MachineSkillsStatus, ProjectVersionUpdateStatus, ToolVersionStatus } from '$lib/types/api';
  import type { WorkflowCommand } from '$lib/types/commandTypes';
  import {
    CORE_COMMANDS,
    EXPANDED_COMMANDS,
  } from '$lib/types/commandTypes';
  import { commandPreferencesStore } from '$lib/state/commandPreferences.svelte.ts';
  import { tabStore } from '$lib/state/tabs.svelte.ts';
  import { outlineStore } from '$lib/state/outline.svelte.ts';
  import { PROJECT_SETUP_OUTLINE_IDS } from '$lib/outlineEntries';
  import { themeStore, type Theme } from '$lib/state/theme.svelte.ts';
  import { uiPreferencesStore } from '$lib/state/uiPreferences.svelte.ts';
  import { validationPreferencesStore } from '$lib/state/validationPreferences.svelte.ts';

  type Section = 'general' | 'language' | 'tools' | 'commands' | 'validation' | 'versions';

  interface Props {
    initialSection?: Section;
    requestKey?: number;
  }

  let { initialSection = 'general', requestKey = 0 }: Props = $props();

  /** Edited machine skill paths listed before "and N more". */
  const MACHINE_SKILL_EDITS_SHOWN = 5;

  const SECTION_IDS: Record<Section, string> = {
    general: 'settings-general',
    language: 'settings-language',
    tools: 'settings-tools',
    commands: 'settings-commands',
    validation: 'settings-validation',
    versions: 'settings-versions',
  };

  let sections = $derived([
    {
      id: 'general' as const,
      label: t(m.settings_section_general)
    },
    {
      id: 'language' as const,
      label: t(m.settings_section_language)
    },
    {
      id: 'tools' as const,
      label: t(m.settings_section_tools)
    },
    {
      id: 'commands' as const,
      label: t(m.settings_section_commands)
    },
    {
      id: 'validation' as const,
      label: t(m.settings_section_validation)
    },
    {
      id: 'versions' as const,
      label: t(m.settings_section_versions)
    }
  ]);

  let contentEl: HTMLDivElement | undefined = $state();
  let toolReferenceOpen = $state(false);
  const toolReference = $derived(toolReferenceStore.reference);
  const toolReferenceLoading = $derived(toolReferenceStore.loading);
  const toolReferenceError = $derived(toolReferenceStore.error);

  function openToolReference() {
    toolReferenceOpen = true;
    void toolReferenceStore.load();
  }

  function retryToolReference() {
    void toolReferenceStore.retry();
  }

  function setTheme(theme: Theme) {
    themeStore.setTheme(theme);
  }

  function setLocale(locale: AppLocale) {
    void localeStore.setLocale(locale);
  }

  const EDITOR_LABELS: Record<Exclude<OpenFilesWith, 'copy' | 'custom'>, string> = {
    vscode: 'VS Code',
    cursor: 'Grok Build (formerly Cursor)',
    windsurf: 'Devin Desktop (formerly Windsurf)',
    vscodium: 'VSCodium',
    antigravity: 'Antigravity IDE',
    zed: 'Zed',
  };

  function openFilesWithLabel(option: OpenFilesWith) {
    if (option === 'copy') {
      return t(m.settings_open_files_copy);
    }

    if (option === 'custom') {
      return t(m.settings_open_files_custom);
    }

    return EDITOR_LABELS[option];
  }

  let customEditorTemplateInvalid = $derived(
    uiPreferencesStore.openFilesWith === 'custom' && !isValidEditorTemplate(uiPreferencesStore.customEditorTemplate),
  );

  function togglePreviewTabs(event: Event) {
    const target = event.currentTarget as HTMLInputElement;
    uiPreferencesStore.setPreviewTabsEnabled(target.checked);

    if (!target.checked) {
      tabStore.confirmAllPreviewTabs();
    }
  }

  let validationConcurrencyInput = $state<string>(
    validationPreferencesStore.concurrency !== null
      ? String(validationPreferencesStore.concurrency)
      : ''
  );

  let validationCommandPreview = $derived.by(() => {
    const parts = ['openspec validate --all'];
    if (validationPreferencesStore.strict) {
      parts.push('--strict');
    }
    if (validationPreferencesStore.concurrency !== null) {
      parts.push(`--concurrency ${validationPreferencesStore.concurrency}`);
    }
    parts.push('--json');
    return parts.join(' ');
  });

  function toggleValidationStrict(event: Event) {
    const target = event.currentTarget as HTMLInputElement;
    validationPreferencesStore.setStrict(target.checked);
  }

  function toggleValidationAutoRun(event: Event) {
    const target = event.currentTarget as HTMLInputElement;
    validationPreferencesStore.setAutoRun(target.checked);
  }

  function toggleValidationArtifactAutoRun(event: Event) {
    const target = event.currentTarget as HTMLInputElement;
    validationPreferencesStore.setAutoRunOnArtifactChange(target.checked);
  }

  function handleValidationConcurrencyInput(value: string) {
    validationConcurrencyInput = value;
    const parsed = parseInt(value, 10);
    if (value.trim() === '' || Number.isNaN(parsed) || parsed < 1) {
      validationPreferencesStore.setConcurrency(null);
      return;
    }

    validationPreferencesStore.setConcurrency(parsed);
  }

  let availabilityReady = $derived(commandPreferencesStore.availability.status === 'ready');
  let artifactLanguageCommand = $derived(buildArtifactLanguageInitCommand(localeStore.value));
  let integrations = $derived(commandPreferencesStore.availability.integrations);
  let toolNames = $derived(toolReferenceStore.toolNames);
  let toolGroups = $derived(groupIntegrationsByScope(integrations));
  let activeSkillsMode = $derived(projectSkillsMode(integrations));

  // Scope support and display names come from the served tool reference.
  $effect(() => {
    void toolReferenceStore.load();
  });
  let versionSnapshot = $derived(versionStatusStore.snapshot);
  let projectVersionSnapshot = $derived(projectVersionStatusStore.snapshot);
  let usesMachineSkills = $derived(isOpenSpecV2OrLater(projectVersionSnapshot?.currentCliVersion));

  let activeRepositoryPath = $derived(
    projectStore.projects.find((p) => p.id === projectStore.activeProjectId)?.path ?? null,
  );

  let checkedAtLabel = $derived.by(() => {
    const iso = versionSnapshot?.checkedAt ?? null;
    if (!iso) return t(m.settings_versions_never_checked);
    return t(m.settings_versions_last_checked, { time: new Date(iso).toLocaleString() });
  });

  function getVersionStatusLabel(status: ToolVersionStatus) {
    if (status.notInstalled) {
      return t(m.settings_versions_status_not_installed);
    }

    switch (status.status) {
      case 'up-to-date':
        return t(m.settings_versions_status_up_to_date);
      case 'update-available':
        return t(m.settings_versions_status_update_available);
      case 'unavailable':
        return t(m.settings_versions_status_unavailable);
      case 'unknown':
      default:
        return t(m.settings_versions_status_unknown);
    }
  }

  function getVersionStatusVariant(status: ToolVersionStatus): 'success' | 'warning' | 'secondary' {
    if (status.status === 'up-to-date') {
      return 'success';
    }

    if (status.status === 'update-available') {
      return 'warning';
    }

    return 'secondary';
  }

  function getProjectStatusDotClass(status: ProjectVersionUpdateStatus | MachineSkillsStatus): string {
    switch (status) {
      case 'up-to-date':
        return 'bg-emerald-500';
      case 'update-available':
      case 'legacy-cleanup':
        return 'bg-amber-500';
      case 'unknown':
      default:
        return 'bg-muted-foreground/50';
    }
  }

  function getProjectStatusLabel(status: ProjectVersionUpdateStatus | MachineSkillsStatus): string {
    switch (status) {
      case 'up-to-date':
        return t(m.settings_versions_project_up_to_date);
      case 'update-available':
        return t(m.settings_versions_project_update_available);
      case 'legacy-cleanup':
        return t(m.settings_versions_project_legacy_cleanup);
      case 'unknown':
      default:
        return t(m.settings_versions_project_unknown);
    }
  }

  /** 2.x: only repositories with their own changes or leftover 1.x files get a command. */
  function getProjectCommand(path: string, status: ProjectVersionUpdateStatus): string | null {
    if (status === 'update-available') return buildProjectUpdateCommand(path);
    if (status === 'legacy-cleanup') return buildProjectForceUpdateCommand(path);
    return null;
  }

  function getReleasePageUrl(toolId: VersionedToolId) {
    return RELEASE_PAGE_URLS[toolId];
  }

  function getUpdateCommand(toolId: VersionedToolId, status: ToolVersionStatus) {
    return resolveUpdateCommand(toolId, status);
  }

  async function handleCopyCommand(command: string, label: string) {
    await copyToClipboard(command, label);
  }

  async function handleRefreshVersions() {
    await versionStatusStore.manualRefresh();
    await projectVersionStatusStore.manualRefresh();
  }

  // Settings sections are navigated from the Outline Panel.
  const settingsTabId = untrack(() => tabStore.activeTab.id);
  $effect(() => {
    outlineStore.publish(settingsTabId, {
      entries: sections.map((section) => ({ id: SECTION_IDS[section.id], label: section.label, level: 1 })),
    });
  });

  // Scroll to requested section once per request key
  $effect(() => {
    if (!contentEl || !requestKey) return;

    const section = initialSection;
    untrack(() => {
      requestAnimationFrame(() => {
        outlineStore.scrollTo(SECTION_IDS[section], 'auto');
        tabStore.setViewerState(settingsTabId, { initialSection: section });
      });
    });
  });
</script>

<div>
  <div bind:this={contentEl} class="min-w-0 space-y-6">
    <!-- general section -->
    <SurfaceCard id="settings-general" data-settings-section="general">
      <SectionHeader>
        <h2 class="text-lg font-semibold text-foreground">{t(m.settings_section_general)}</h2>
      </SectionHeader>

      <div class="space-y-6 p-4">
        <div>
          <h2 class="text-sm font-semibold uppercase tracking-wide text-muted-foreground">{t(m.settings_heading_theme)}</h2>
          <p class="mt-1 text-sm text-muted-foreground">{t(m.settings_theme_description)}</p>
        </div>

        <div class="grid gap-3 md:grid-cols-3">
          <OptionCard
            icon={Sun}
            label={t(m.settings_theme_light)}
            selected={themeStore.value === 'light'}
            name="theme"
            value="light"
            onchange={() => setTheme('light')}
          >
            {#snippet description()}
              {t(m.settings_theme_light_description)}
            {/snippet}
          </OptionCard>

          <OptionCard
            icon={Moon}
            label={t(m.settings_theme_dark)}
            selected={themeStore.value === 'dark'}
            name="theme"
            value="dark"
            onchange={() => setTheme('dark')}
          >
            {#snippet description()}
              {t(m.settings_theme_dark_description)}
            {/snippet}
          </OptionCard>

          <OptionCard
            icon={Monitor}
            label={t(m.settings_theme_system)}
            selected={themeStore.value === 'system'}
            name="theme"
            value="system"
            onchange={() => setTheme('system')}
          >
            {#snippet description()}
              {t(m.settings_theme_system_description)}
            {/snippet}
          </OptionCard>
        </div>

        <div>
          <h2 class="text-sm font-semibold uppercase tracking-wide text-muted-foreground">{t(m.settings_heading_explorer)}</h2>
          <p class="mt-1 text-sm text-muted-foreground">{t(m.settings_explorer_description)}</p>
        </div>

        <label class="flex items-start justify-between gap-4 rounded-md border border-border bg-secondary/50 p-4 text-sm text-card-foreground">
          <div>
            <div class="font-medium text-foreground">{t(m.settings_enable_preview_tabs)}</div>
            <div class="mt-1 text-muted-foreground">{t(m.settings_enable_preview_tabs_description)}</div>
          </div>

          <input
            type="checkbox"
            checked={uiPreferencesStore.previewTabsEnabled}
            aria-label={t(m.settings_enable_preview_tabs)}
            onchange={togglePreviewTabs}
          />
        </label>

        <div>
          <h2 class="text-sm font-semibold uppercase tracking-wide text-muted-foreground">{t(m.settings_heading_links)}</h2>
          <p class="mt-1 text-sm text-muted-foreground">{t(m.settings_links_description)}</p>
        </div>

        <div class="space-y-3 rounded-md border border-border bg-secondary/50 p-4 text-sm text-card-foreground" data-settings-open-files-with>
          <div class="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div class="font-medium text-foreground">{t(m.settings_open_files_with)}</div>
              <div class="mt-1 text-muted-foreground">{t(m.settings_open_files_with_description)}</div>
            </div>

            <Select.Root
              value={uiPreferencesStore.openFilesWith}
              onValueChange={(value) => uiPreferencesStore.setOpenFilesWith(value as OpenFilesWith)}
            >
              <Select.Trigger class="w-full sm:w-64" aria-label={t(m.settings_open_files_with)}>
                {openFilesWithLabel(uiPreferencesStore.openFilesWith)}
              </Select.Trigger>
              <Select.Content>
                {#each OPEN_FILES_WITH_OPTIONS as option}
                  <Select.Item value={option}>{openFilesWithLabel(option)}</Select.Item>
                {/each}
              </Select.Content>
            </Select.Root>
          </div>

          {#if uiPreferencesStore.openFilesWith === 'custom'}
            <div class="space-y-1">
              <Input
                value={uiPreferencesStore.customEditorTemplate}
                placeholder="myeditor://open?file={'{path}'}&line={'{line}'}"
                aria-label={t(m.settings_open_files_custom)}
                aria-invalid={customEditorTemplateInvalid}
                class="font-mono"
                oninput={(event: Event) => uiPreferencesStore.setCustomEditorTemplate((event.currentTarget as HTMLInputElement).value)}
              />
              <p class="text-muted-foreground">
                {t(m.settings_open_files_custom_hint, { pathToken: '{path}', lineToken: '{line}' })}
              </p>
              {#if customEditorTemplateInvalid}
                <p class="text-destructive" role="alert">
                  {t(m.settings_open_files_custom_invalid, { pathToken: '{path}' })}
                </p>
              {/if}
            </div>
          {/if}

          {#if uiPreferencesStore.openFilesWith !== 'copy'}
            <p class="flex items-start gap-2 text-muted-foreground">
              <Info class="mt-0.5 h-4 w-4 shrink-0 text-info" />
              {t(m.settings_open_files_editor_note)}
            </p>
          {/if}
        </div>
      </div>
    </SurfaceCard>

    <!-- language section -->
    <SurfaceCard id="settings-language" data-settings-section="language">
      <SectionHeader>
        <h2 class="text-lg font-semibold text-foreground">{t(m.settings_section_language)}</h2>
        <p class="flex flex-wrap items-center gap-2 mt-1 text-sm text-muted-foreground">
          <Info class="h-5 w-5 shrink-0 text-info" />
          {t(m.docs_intro)}
          <a
            href={OPENSPEC_MULTI_LANGUAGE_DOCS_URL}
            target="_blank"
            rel="noopener noreferrer"
            class="inline-flex items-center gap-1 underline hover:text-foreground"
          >
            {t(m.settings_language_docs)}
            <ExternalLink class="h-3.5 w-3.5" />
          </a>
        </p>
      </SectionHeader>

      <div class="space-y-6 p-4">
        <div class="space-y-3">
          <div>
            <div class="flex items-center justify-between gap-4">
              <h3 class="text-sm font-semibold uppercase tracking-wide text-muted-foreground">{t(m.settings_language_display_heading)}</h3>
              <Select.Root value={localeStore.value} onValueChange={(value) => setLocale(value as AppLocale)}>
                <Select.Trigger class="w-full sm:w-64" aria-label={t(m.settings_language_display_heading)}>
                  {LOCALE_LABELS[localeStore.value]}
                </Select.Trigger>
                <Select.Content>
                  {#each localeStore.supportedLocales as locale}
                    <Select.Item value={locale}>{LOCALE_LABELS[locale]}</Select.Item>
                  {/each}
                </Select.Content>
              </Select.Root>
            </div>
            <p class="mt-1 text-sm text-muted-foreground">{t(m.settings_language_description)}</p>
          </div>
        </div>

        <div class="space-y-3 border-t border-border pt-5">
          <div>
            <h3 class="text-sm font-semibold uppercase tracking-wide text-muted-foreground">{t(m.settings_language_artifact_heading)}</h3>
            <p class="mt-1 text-sm text-muted-foreground">{t(m.settings_language_artifact_description)}</p>
          </div>
        </div>

        <div>
          <div class="text-xs uppercase tracking-wide text-muted-foreground">{t(m.settings_language_new_project_caption)}</div>
          <div class="mt-1 flex items-center gap-2 rounded-sm border border-border bg-background px-3 py-2">
            <code class="min-w-0 flex-1 overflow-x-auto text-xs text-primary">{artifactLanguageCommand}</code>
            <Button
              variant="ghost"
              size="icon"
              class="size-8 shrink-0 text-muted-foreground hover:text-foreground"
              aria-label={t(m.settings_language_command_aria)}
              onclick={() => handleCopyCommand(artifactLanguageCommand, artifactLanguageCommand)}
            >
              <Copy class="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>
    </SurfaceCard>

    <!-- tools section -->
    <SurfaceCard id="settings-tools" data-settings-section="tools">
      <SectionHeader>
        <div class="flex flex-col gap-2 md:flex-row md:items-start md:justify-between">
          <div>
            <h2 class="text-lg font-semibold text-foreground">{t(m.settings_heading_tools)}</h2>
            <p class="mt-1 text-sm text-muted-foreground">{t(m.settings_tools_description)}</p>
            <p class="flex flex-wrap items-center gap-2 mt-1 text-sm text-muted-foreground">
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

          <div class="flex shrink-0 items-center gap-2 pt-0.5">
            <Button variant="outline" size="sm" aria-label={t(m.settings_tools_reference_button)} onclick={openToolReference}>
              <Network class="h-4 w-4" />
              <span class="hidden sm:inline">{t(m.settings_tools_reference_button)}</span>
            </Button>
            <Button
              variant="ghost"
              size="icon"
              class="size-8 text-muted-foreground hover:text-foreground"
              disabled={commandPreferencesStore.availabilityLoading}
              aria-label={commandPreferencesStore.availabilityLoading ? t(m.settings_tools_refreshing) : t(m.settings_tools_refresh)}
              onclick={() => commandPreferencesStore.refreshAvailability()}
            >
              <RefreshCw class={`h-4 w-4 ${commandPreferencesStore.availabilityLoading ? 'animate-spin' : ''}`} />
            </Button>
          </div>
        </div>
      </SectionHeader>

      <div class="space-y-4 p-4">
        {#if commandPreferencesStore.availabilityLoading && !availabilityReady}
          <Callout variant="info">
            {t(m.settings_commands_checking)}
          </Callout>
        {:else if activeRepositoryPath}
          <!-- machine group: the only skills that do not belong to one project -->
          <div data-tools-group="machine">
            <h3 class="text-sm font-semibold text-foreground">{t(m.settings_tools_group_machine)}</h3>
            <p class="mt-0.5 text-xs text-muted-foreground">{t(m.settings_tools_group_machine_description)}</p>
            {#if toolGroups.machine.length > 0}
              <IntegrationRows rows={toolGroups.machine} {toolNames} scopeSupport={toolReference?.scopeSupport} />
            {:else}
              <p class="mt-2 text-xs text-muted-foreground">{t(m.settings_tools_group_machine_empty)}</p>
            {/if}
          </div>

          <!-- Adding a machine-shared tool goes through a project that uses the machine-shared skills -->
          {#if activeSkillsMode === 'shared'}
            <AddToolCommand projectPath={activeRepositoryPath} target="machine" />
          {/if}

          <!-- The project's own skills, its skillsScope, and every init command are in Project Setup -->
          <button
            type="button"
            class="inline-flex items-center gap-1.5 text-sm font-medium text-primary underline-offset-2 hover:underline"
            data-testid="settings-tools-open-project-setup"
            onclick={() => tabStore.openProjectSetup({ initialSection: PROJECT_SETUP_OUTLINE_IDS.skillsAndTools })}
          >
            <FolderCog class="h-4 w-4" />
            {t(m.settings_tools_open_project_setup)}
          </button>
        {:else}
          <p class="text-xs text-muted-foreground">{t(m.settings_tools_no_active_project)}</p>
        {/if}
      </div>
    </SurfaceCard>

    <!-- commands section -->
    <SurfaceCard id="settings-commands" data-settings-section="commands">
      <SectionHeader>
        <div class="flex flex-col gap-2 md:flex-row md:items-start md:justify-between">
        <div>
          <h2 class="text-lg font-semibold text-foreground">{t(m.settings_section_commands)}</h2>
          <p class="mt-1 text-sm text-muted-foreground">{t(m.settings_commands_description)}</p>
          <p class="flex flex-wrap items-center gap-2 mt-1 text-sm text-muted-foreground">
            <Info class="h-5 w-5 shrink-0 text-info" />
            {t(m.docs_intro)}
            <a href={OPENSPEC_COMMANDS_DOCS_URL} target="_blank" class="inline-flex items-center gap-1 underline hover:text-foreground">{t(m.settings_docs_commands)}<ExternalLink class="h-3.5 w-3.5" /></a> ·
            <a href={OPENSPEC_WORKFLOWS_DOCS_URL} target="_blank" class="inline-flex items-center gap-1 underline hover:text-foreground">{t(m.settings_docs_workflows)}<ExternalLink class="h-3.5 w-3.5" /></a>
          </p>
        </div>

        <div class="flex shrink-0 flex-col items-end gap-2 pt-0.5">
          <Button
            variant="ghost"
            size="icon"
            class="size-8 text-muted-foreground hover:text-foreground"
            disabled={commandPreferencesStore.availabilityLoading}
            aria-label={commandPreferencesStore.availabilityLoading ? t(m.settings_commands_checking) : t(m.settings_commands_refresh_aria)}
            onclick={() => commandPreferencesStore.refreshAvailability()}
          >
            <RefreshCw class={`h-4 w-4 ${commandPreferencesStore.availabilityLoading ? 'animate-spin' : ''}`} />
          </Button>

          <div class="text-right text-sm text-muted-foreground">
            {#if commandPreferencesStore.availabilityLoading}
              <div>{t(m.settings_commands_checking)}</div>
            {:else if availabilityReady}
              <div>{t(m.settings_commands_profile, { profile: commandPreferencesStore.availability.profile || t(m.settings_profile_unknown) })}</div>
            {:else}
              <div class="text-warning">{t(m.settings_commands_unavailable)}</div>
            {/if}
          </div>
        </div>
      </div>
      </SectionHeader>

      <div class="space-y-4 p-4">
        {#snippet commandRow(command: WorkflowCommand)}
          {const isAvailable = $derived(availabilityReady && commandPreferencesStore.availability.workflows.includes(command))}
          {const meta = $derived(getWorkflowMetadata(command))}
          <div class="flex items-center justify-between gap-4 px-4 py-3 text-sm">
            <div>
              <div class="font-medium text-foreground">{t((m as unknown as Record<string, () => string>)[meta.labelMessageId])}</div>
              {#if meta.descriptionMessageId}
                <div class="mt-1 text-xs text-muted-foreground">{t((m as unknown as Record<string, () => string>)[meta.descriptionMessageId])}</div>
              {/if}
            </div>

            {#if !isAvailable}
              <CircleOff class="h-4 w-4 shrink-0 text-muted-foreground" aria-label={t(m.settings_commands_icon_unavailable_aria)} />
            {:else}
              <input
                type="checkbox"
                checked={commandPreferencesStore.commandVisibility[command]}
                disabled={commandPreferencesStore.availabilityLoading}
                onchange={(event) => commandPreferencesStore.setCommandVisibility(command, (event.currentTarget as HTMLInputElement).checked)}
              />
            {/if}
          </div>
        {/snippet}

        <div class="space-y-2">
          <div>
            <h4 class="text-sm font-semibold text-foreground">{t(m.settings_heading_core_commands)}</h4>
          </div>

          <div class="divide-y divide-border overflow-hidden rounded-md border border-border bg-secondary/50">
            {#each CORE_COMMANDS as command}
              {@render commandRow(command)}
            {/each}
          </div>
        </div>

        {#if !availabilityReady}
          <Callout variant="warning">
            {t(m.settings_expanded_commands_disabled)}
            {#if commandPreferencesStore.availability.error}
              <div class="mt-1 text-xs text-warning">{commandPreferencesStore.availability.error}</div>
            {/if}
          </Callout>
        {/if}

        <div class="space-y-2">
          <div>
            <h4 class="text-sm font-semibold text-foreground">{t(m.settings_heading_expanded_commands)}</h4>
          </div>

          <div class="divide-y divide-border overflow-hidden rounded-md border border-border bg-secondary/50">
            {#each EXPANDED_COMMANDS as command}
              {@render commandRow(command)}
            {/each}
          </div>
        </div>

        <div>
          <div class="text-sm text-muted-foreground">{t(m.settings_commands_config_profile_caption)}</div>
          <div class="mt-1 flex items-center gap-2 rounded-sm border border-border bg-background px-3 py-2">
            <code class="min-w-0 flex-1 overflow-x-auto text-xs text-primary">openspec config profile</code>
            <Button
              variant="ghost"
              size="icon"
              class="size-8 shrink-0 text-muted-foreground hover:text-foreground"
              aria-label={t(m.settings_commands_config_profile_aria)}
              onclick={() => handleCopyCommand('openspec config profile', 'openspec config profile')}
            >
              <Copy class="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>
    </SurfaceCard>

    <!-- validation section -->
    <SurfaceCard id="settings-validation" data-settings-section="validation">
      <SectionHeader>
        <h2 class="text-lg font-semibold text-foreground">{t(m.settings_section_validation)}</h2>
        <p class="mt-1 text-sm text-muted-foreground">{t(m.settings_validation_description)}</p>
      </SectionHeader>

      <div class="space-y-4 p-4">
        <div class="divide-y divide-border overflow-hidden rounded-md border border-border bg-secondary/50">
          <label class="flex items-start justify-between gap-4 px-4 py-3 text-sm text-card-foreground">
            <div>
              <div class="font-medium text-foreground">{t(m.validation_strict)}</div>
              <div class="mt-1 text-xs text-muted-foreground">{t(m.settings_validation_strict_description)}</div>
            </div>

            <input
              type="checkbox"
              checked={validationPreferencesStore.strict}
              aria-label={t(m.validation_strict)}
              onchange={toggleValidationStrict}
            />
          </label>

          <label class="flex items-start justify-between gap-4 px-4 py-3 text-sm text-card-foreground">
            <div>
              <div class="font-medium text-foreground">{t(m.validation_auto_run)}</div>
              <div class="mt-1 text-xs text-muted-foreground">{t(m.settings_validation_auto_run_description)}</div>
            </div>

            <input
              type="checkbox"
              checked={validationPreferencesStore.autoRun}
              aria-label={t(m.validation_auto_run)}
              onchange={toggleValidationAutoRun}
            />
          </label>

          <label class="flex items-start justify-between gap-4 px-4 py-3 text-sm text-card-foreground">
            <div>
              <div class="font-medium text-foreground">{t(m.validation_auto_run_on_artifact_change)}</div>
              <div class="mt-1 text-xs text-muted-foreground">{t(m.settings_validation_auto_run_on_artifact_change_description)}</div>
            </div>

            <input
              type="checkbox"
              checked={validationPreferencesStore.autoRunOnArtifactChange}
              aria-label={t(m.validation_auto_run_on_artifact_change)}
              onchange={toggleValidationArtifactAutoRun}
            />
          </label>

          <label class="grid gap-3 px-4 py-3 text-sm text-card-foreground sm:grid-cols-[minmax(0,1fr)_8rem] sm:items-start">
            <div>
              <div class="font-medium text-foreground">{t(m.validation_concurrency)}</div>
              <div class="mt-1 text-xs text-muted-foreground">{t(m.settings_validation_concurrency_description)}</div>
            </div>

            <input
              type="number"
              min="1"
              value={validationConcurrencyInput}
              aria-label={t(m.validation_concurrency)}
              oninput={(event) => handleValidationConcurrencyInput((event.currentTarget as HTMLInputElement).value)}
              placeholder="—"
              class="w-full rounded border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground/60"
            />
          </label>
        </div>

        <Callout variant="info">
          <div class="space-y-1 text-sm">
            <div class="font-medium text-foreground">{t(m.settings_validation_command_preview)}</div>
            <code class="block overflow-x-auto rounded-sm bg-background px-3 py-2 text-xs text-primary">{validationCommandPreview}</code>
          </div>
        </Callout>
      </div>
    </SurfaceCard>

    <!-- versions section -->
    <SurfaceCard id="settings-versions" data-settings-section="versions">
      <SectionHeader>
        <div class="flex items-start justify-between gap-4">
          <div>
            <h2 class="text-lg font-semibold text-foreground">{t(m.settings_section_versions)}</h2>
            <p class="mt-1 text-sm text-muted-foreground">{t(m.settings_versions_description)}</p>
          </div>
          <div class="flex shrink-0 items-center gap-2 pt-0.5">
            <span class="text-xs text-muted-foreground">{checkedAtLabel}</span>
            <Button
              variant="ghost"
              size="icon"
              class="size-8 text-muted-foreground hover:text-foreground"
              disabled={versionStatusStore.loading || projectVersionStatusStore.loading}
              aria-label={t(m.settings_versions_refresh_aria)}
              onclick={() => handleRefreshVersions()}
            >
              <RefreshCw class={`h-4 w-4 ${versionStatusStore.loading || projectVersionStatusStore.loading ? 'animate-spin' : ''}`} />
            </Button>
          </div>
        </div>
      </SectionHeader>

      <div class="space-y-4 p-4">
        {#if versionStatusStore.loading && !versionSnapshot}
          <Callout variant="info">{t(m.settings_versions_checking)}</Callout>
        {/if}

        {#if versionStatusStore.error}
          <Callout variant="warning">{versionStatusStore.error}</Callout>
        {/if}

        {#if versionSnapshot}
          <div class="space-y-4">
            {#each [
              {
                id: 'webui' as const,
                title: t(m.settings_versions_webui_label),
                description: t(m.settings_versions_webui_description),
                status: versionSnapshot.tools.webui,
              },
              {
                id: 'openspec' as const,
                title: t(m.settings_versions_openspec_label),
                description: resolveUpdateCommand('openspec', versionSnapshot.tools.openspec) === UPDATE_COMMANDS.openspec
                  ? t(m.settings_versions_openspec_description)
                  : t(m.settings_versions_openspec_description_install_aware),
                status: versionSnapshot.tools.openspec,
              },
            ] as const as Array<{
              id: VersionedToolId;
              title: string;
              description: string;
              status: ToolVersionStatus;
            }> as tool}
              <InsetPanel class="space-y-3">
              <div class="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <div class="flex items-center gap-2">
                    <h4 class="font-medium text-foreground">{tool.title}</h4>
                    <Badge variant={getVersionStatusVariant(tool.status)}>{getVersionStatusLabel(tool.status)}</Badge>
                  </div>
                  <p class="mt-1 text-sm text-muted-foreground">{tool.description}</p>
                  {#if tool.status.error}
                    <p class="mt-1 text-xs text-warning">{tool.status.error}</p>
                  {/if}
                </div>

                <a
                  href={getReleasePageUrl(tool.id)}
                  target="_blank"
                  rel="noreferrer"
                  class="inline-flex items-center gap-1 text-sm text-muted-foreground underline hover:text-foreground"
                >
                  {t(m.settings_versions_releases)}
                  <ExternalLink class="h-3.5 w-3.5" />
                </a>
              </div>

              <dl class="grid gap-3 sm:grid-cols-3">
                <div>
                  <dt class="text-xs uppercase tracking-wide text-muted-foreground">{t(m.settings_versions_current)}</dt>
                  <dd class="mt-1 text-sm text-foreground">{tool.status.currentVersion ?? '—'}</dd>
                </div>
                <div>
                  <dt class="text-xs uppercase tracking-wide text-muted-foreground">{t(m.settings_versions_latest)}</dt>
                  <dd class="mt-1 text-sm text-foreground">{tool.status.latestVersion ?? '—'}</dd>
                </div>
                <div>
                  <dt class="text-xs uppercase tracking-wide text-muted-foreground">{t(m.settings_versions_status_label)}</dt>
                  <dd class="mt-1 text-sm text-foreground">{getVersionStatusLabel(tool.status)}</dd>
                </div>
              </dl>

              {const updateCommand = $derived(getUpdateCommand(tool.id, tool.status))}
              <div>
                <div class="text-xs uppercase tracking-wide text-muted-foreground">{t(m.settings_versions_update_command)}</div>
                {#if updateCommand}
                <div class="mt-1 flex items-center gap-2 rounded-sm border border-border bg-background px-3 py-2">
                  <code class="min-w-0 flex-1 overflow-x-auto text-xs text-primary">{updateCommand}</code>
                  <Button
                    variant="ghost"
                    size="icon"
                    class="size-8 shrink-0 text-muted-foreground hover:text-foreground"
                    aria-label={`${t(m.common_copy)} ${tool.title}`}
                    onclick={() => handleCopyCommand(updateCommand, tool.title)}
                  >
                    <Copy class="h-4 w-4" />
                  </Button>
                </div>
                {:else}
                <p class="mt-1 text-sm text-muted-foreground">
                  {t(m.settings_versions_update_manager_hint, { manager: tool.status.installManager ?? '' })}
                  <a
                    href={OPENSPEC_INSTALL_DOCS_URL}
                    target="_blank"
                    rel="noreferrer"
                    class="ml-1 inline-flex items-center gap-1 underline hover:text-foreground"
                  >
                    {t(m.settings_versions_install_docs)}
                    <ExternalLink class="h-3.5 w-3.5" />
                  </a>
                </p>
                {/if}
              </div>
              </InsetPanel>
            {/each}
          </div>

          <InsetPanel class="space-y-3">
          {#if usesMachineSkills}
          {const machineStatus = $derived(projectVersionSnapshot?.machineSkills.status ?? 'unknown')}
          {const machineEdits = $derived({
            edited: projectVersionSnapshot?.machineSkills.editedFiles ?? [],
            unverified: projectVersionSnapshot?.machineSkills.unverifiedFiles ?? [],
          })}
          <div>
            <h4 class="font-medium text-foreground">{t(m.settings_versions_after_updating)}</h4>
            <p class="mt-1 text-sm text-muted-foreground">{t(m.settings_versions_post_update_description_v2)}</p>
            <p class="mt-1 text-xs text-muted-foreground">{t(m.settings_versions_project_unknown_hint_v2)}</p>
          </div>

          <div>
            <div class="text-xs uppercase tracking-wide text-muted-foreground">{t(m.settings_versions_machine_skills_label)}</div>
            <div class="mt-2 flex items-center gap-2 rounded-md border border-border bg-secondary/50 px-4 py-3 text-sm">
              <span class={`h-2 w-2 shrink-0 rounded-full ${getProjectStatusDotClass(machineStatus)}`} aria-hidden="true"></span>
              <code class="min-w-0 flex-1 overflow-x-auto text-xs text-primary">{PROJECT_UPDATE_COMMAND}</code>
              <span class="shrink-0 text-xs text-muted-foreground">{getProjectStatusLabel(machineStatus)}</span>
              <Button
                variant="ghost"
                size="icon"
                class="size-7 shrink-0 text-muted-foreground hover:text-foreground"
                aria-label={`${t(m.common_copy)} ${t(m.settings_versions_machine_skills_label)}`}
                onclick={() => handleCopyCommand(PROJECT_UPDATE_COMMAND, t(m.settings_versions_machine_skills_label))}
              >
                <Copy class="h-3.5 w-3.5" />
              </Button>
            </div>
            {#if machineEdits.edited.length > 0 || machineEdits.unverified.length > 0}
              <!-- OpenSpec 2.4.1+: machine skill files the update would replace or delete that hold edits -->
              <Callout variant="warning" class="mt-2 space-y-2 text-sm" data-testid="machine-skill-edits">
                {#each [
                  { intro: m.settings_versions_machine_skills_edited, list: machineEdits.edited, kind: 'edited' },
                  { intro: m.settings_versions_machine_skills_unverified, list: machineEdits.unverified, kind: 'unverified' },
                ] as group (group.kind)}
                  {#if group.list.length > 0}
                    <div data-skill-edit-kind={group.kind}>
                      <p>{t(group.intro)}</p>
                      <ul class="mt-1 space-y-0.5">
                        {#each group.list.slice(0, MACHINE_SKILL_EDITS_SHOWN) as path (path)}
                          <li><code class="text-xs">{path}</code></li>
                        {/each}
                        {#if group.list.length > MACHINE_SKILL_EDITS_SHOWN}
                          <li class="text-xs">{t(m.settings_versions_machine_skills_more, { count: String(group.list.length - MACHINE_SKILL_EDITS_SHOWN) })}</li>
                        {/if}
                      </ul>
                    </div>
                  {/if}
                {/each}
                <p>{t(m.settings_versions_machine_skills_edits_note)}</p>
              </Callout>
            {/if}
          </div>

          <div>
            <div class="text-xs uppercase tracking-wide text-muted-foreground">{t(m.settings_versions_projects_to_update)}</div>
            {#if projectStore.projects.length > 0}
              <ul class="mt-2 divide-y divide-border overflow-hidden rounded-md border border-border bg-secondary/50">
                {#each projectStore.projects as project (project.path)}
                  {const entry = $derived(projectVersionSnapshot?.projects.find((p: { path: string }) => p.path === project.path))}
                  {const status = $derived(entry?.status ?? 'unknown')}
                  {const command = $derived(getProjectCommand(project.path, status))}
                  <li class="px-4 py-3 text-sm" title={project.path}>
                    <div class="flex items-center gap-2">
                      <span class={`h-2 w-2 shrink-0 rounded-full ${getProjectStatusDotClass(status)}`} aria-hidden="true"></span>
                      <span class="min-w-0 flex-1 truncate text-foreground">{project.path}</span>
                      <span class="shrink-0 text-xs text-muted-foreground">
                        {#if status === 'update-available' && entry?.changedFiles !== undefined}
                          {t(m.settings_versions_project_changed_files, { count: String(entry.changedFiles) })} · {getProjectStatusLabel(status)}
                        {:else}
                          {getProjectStatusLabel(status)}
                        {/if}
                      </span>
                      {#if command}
                        <Button
                          variant="ghost"
                          size="icon"
                          class="size-7 shrink-0 text-muted-foreground hover:text-foreground"
                          aria-label={`${t(m.common_copy)} ${t(m.settings_versions_update_command)} ${project.path}`}
                          onclick={() => handleCopyCommand(command, project.path)}
                        >
                          <Copy class="h-3.5 w-3.5" />
                        </Button>
                      {/if}
                    </div>
                    {#if status === 'legacy-cleanup'}
                      <p class="mt-1 pl-4 text-xs text-muted-foreground">{t(m.settings_versions_legacy_cleanup_hint)}</p>
                    {/if}
                  </li>
                {/each}
              </ul>
            {:else}
              <p class="mt-2 text-sm text-muted-foreground">{t(m.settings_versions_no_registered_projects)}</p>
            {/if}
          </div>
          {:else}
          <div>
            <h4 class="font-medium text-foreground">{t(m.settings_versions_after_updating)}</h4>
            <p class="mt-1 text-sm text-muted-foreground">{t(m.settings_versions_post_update_description)}</p>
            <p class="mt-1 text-xs text-muted-foreground">{t(m.settings_versions_project_unknown_hint)}</p>
          </div>

          <div>
            <div class="text-xs uppercase tracking-wide text-muted-foreground">{t(m.settings_versions_projects_to_update)}</div>
            {#if projectStore.projects.length > 0}
              <ul class="mt-2 divide-y divide-border overflow-hidden rounded-md border border-border bg-secondary/50">
                {#each projectStore.projects as project (project.path)}
                  {const entry = $derived(projectVersionSnapshot?.projects.find((p: { path: string }) => p.path === project.path))}
                  {const status = $derived(entry?.status ?? 'unknown')}
                  {const generationVersion = $derived(entry?.generationVersion ?? null)}
                  <li class="flex items-center gap-2 px-4 py-3 text-sm" title={project.path}>
                    <span class={`h-2 w-2 shrink-0 rounded-full ${getProjectStatusDotClass(status)}`} aria-hidden="true"></span>
                    <span class="min-w-0 flex-1 truncate text-foreground">{project.path}</span>
                    <span class="shrink-0 text-xs text-muted-foreground">
                      {#if generationVersion}
                        {generationVersion} · {getProjectStatusLabel(status)}
                      {:else}
                        {getProjectStatusLabel(status)}
                      {/if}
                    </span>
                    <Button
                      variant="ghost"
                      size="icon"
                      class="size-7 shrink-0 text-muted-foreground hover:text-foreground"
                      aria-label={`${t(m.common_copy)} ${t(m.settings_versions_update_command)} ${project.path}`}
                      onclick={() => handleCopyCommand(buildProjectUpdateCommand(project.path), project.path)}
                    >
                      <Copy class="h-3.5 w-3.5" />
                    </Button>
                  </li>
                {/each}
              </ul>
            {:else}
              <p class="mt-2 text-sm text-muted-foreground">{t(m.settings_versions_no_registered_projects)}</p>
            {/if}
          </div>
          {/if}
          </InsetPanel>
        {/if}
      </div>
    </SurfaceCard>
  </div>
</div>

<ToolCompatibilityDialog
  open={toolReferenceOpen}
  reference={toolReference}
  loading={toolReferenceLoading}
  error={toolReferenceError}
  onClose={() => toolReferenceOpen = false}
  onRetry={retryToolReference}
/>
