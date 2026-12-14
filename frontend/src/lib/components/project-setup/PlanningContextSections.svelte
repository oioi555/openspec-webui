<script lang="ts">
  import type { Component } from 'svelte';
  import {
    Bookmark,
    ChevronDown,
    ChevronRight,
    Copy,
    ExternalLink,
    FilePenLine,
    Info,
    Layers,
    ListChecks,
    Signpost,
    Sparkles,
    Workflow,
    Zap,
  } from '@lucide/svelte';
  import { Badge } from '$lib/components/ui/badge';
  import { Button } from '$lib/components/ui/button';
  import * as Collapsible from '$lib/components/ui/collapsible';
  import { Callout } from '$lib/components/shared/callout';
  import { InsetPanel, SectionHeader, SurfaceCard } from '$lib/components/shared/surface';
  import MarkdownRenderer from '$lib/components/shared/MarkdownRenderer.svelte';
  import { project } from '$lib/state/appData.svelte.ts';
  import { localeStore } from '$lib/state/locale.svelte.ts';
  import { uiPreferencesStore } from '$lib/state/uiPreferences.svelte.ts';
  import {
    countLifecycleActions,
    getPlanningConfigTarget,
    getOperationGuidance,
    getPlanningContextNotice,
    getPresetLinks,
    isInvalidPlanningContext,
    isParsedPlanningContext,
    splitPresetContext,
    type LifecycleSectionState,
    type PlanningConfigTarget,
    type PresetProblem,
  } from '$lib/projectPlanningContext';
  import type { LifecycleHookActions, PlanningRootConfigResult } from '$lib/types/api';

  type ParsedPlanningContext = Extract<PlanningRootConfigResult, { status: 'ok' }>['planningContext'];
  import { localFileAction } from '$lib/localFiles';
  import { openLocalFile, openLocalFileLabel } from '$lib/localFileActions';
  import { planningSubsectionId, PROJECT_SETUP_OUTLINE_IDS } from '$lib/outlineEntries';
  import {
    OPENSPEC_CONFIG_CONTEXT_DOCS_URL,
    OPENSPEC_CONFIG_OPERATIONS_DOCS_URL,
    OPENSPEC_CONFIG_RULES_DOCS_URL,
    OPENSPEC_CUSTOMIZE_DOCS_URL,
    OPENSPEC_LIFECYCLE_ACTIONS_DOCS_URL,
    OPENSPEC_PRESETS_COMBINE_URL,
    OPENSPEC_PRESETS_DOCS_URL,
    OPENSPEC_SCHEMAS_DOCS_URL,
  } from '$lib/openspecDocs';
  import { t } from '$lib/i18n';
  import * as m from '$lib/paraglide/messages.js';
  import { FIXED_LABELS } from '$lib/uiText';

  // The active project's planning context: what its OpenSpec config gives the
  // AI and the workflow. The Planning Context card names the config file and
  // its problems; each config item (Presets, AI Context, Artifact Rules,
  // Operation Guidance, Workflow Schema, Lifecycle Actions) is a card of its own that says whether it is
  // set, how to use it, and where the official docs explain it. Read-only;
  // each card opens the config in the editor.
  interface Props {
    lifecycleSection: LifecycleSectionState;
    /**
     * Set for a project that plans in a Store (`store:`). Its own config holds
     * little more than the pointer, so AI Context, Artifact Rules, and Workflow
     * Schema give way to a note naming the Store. `storeId` is null for a
     * declaration without a usable id.
     */
    planningStore?: { storeId: string | null } | null;
    /** Preset problems the CLI reported through the lifecycle lookup. */
    presetProblems?: PresetProblem[];
    /** The context new changes get, with the default preset's merged in; null when not known. */
    presetContext?: { preset: string | null; context: string } | null;
    /** A pointer project's Store config, as the CLI resolves its planning root; null until known or when it cannot be. */
    storeConfig?: { storeId: string | null; rootPath: string; planningContext: ParsedPlanningContext } | null;
    /** Why the Store config could not be read, as the CLI says. */
    storeProblem?: { code: string; message: string } | null;
  }

  let {
    lifecycleSection,
    planningStore = null,
    presetProblems = [],
    presetContext = null,
    storeConfig = null,
    storeProblem = null,
  }: Props = $props();

  let legacyProjectDocOpen = $state(false);

  let planningContext = $derived(project.value?.planningContext ?? null);
  let parsedPlanningContext = $derived.by(() =>
    isParsedPlanningContext(planningContext) ? planningContext : null
  );
  // The config the item cards show: the project's own, or for a pointer
  // project its Store's once the CLI resolved it. Null hides the item cards.
  let itemsContext = $derived(planningStore ? (storeConfig?.planningContext ?? null) : parsedPlanningContext);
  // Marks every item card as the Store's while the Store's config is shown.
  let storeSourceLabel = $derived(
    planningStore && storeConfig ? t(m.project_setup_from_store, { storeId: storeConfig.storeId ?? planningStore.storeId ?? '' }) : null
  );
  let invalidPlanningContext = $derived.by(() =>
    isInvalidPlanningContext(planningContext) ? planningContext : null
  );
  let openConfigLabel = $derived.by(() => {
    void localeStore.version;
    return openLocalFileLabel();
  });
  let openConfigOpensEditor = $derived(localFileAction(uiPreferencesStore) === 'editor');

  function openConfigAt(target: PlanningConfigTarget | null) {
    if (target) {
      openLocalFile(target.path, target.line);
    }
  }

  let legacyProjectDoc = $derived(project.value?.legacyProjectDoc ?? null);
  let migrationState = $derived(project.value?.migrationState ?? 'config-only');
  let hasArtifactRules = $derived((itemsContext?.artifactRules.length ?? 0) > 0);
  let operationGuidance = $derived(getOperationGuidance(itemsContext));
  let operationGuidanceCount = $derived(operationGuidance.reduce((count, entry) => count + entry.guidance.length, 0));
  let presetLinks = $derived(getPresetLinks(itemsContext));
  let presetNames = $derived(presetLinks.flatMap((link) => link.use));
  // The first linked preset is the default for new changes; the CLI names it when it can.
  let defaultPreset = $derived(presetContext?.preset ?? presetNames[0] ?? null);
  // What the default preset adds to the AI context, apart from the project's own.
  let presetContextPart = $derived(
    presetContext && itemsContext ? splitPresetContext(presetContext.context, itemsContext.aiContext) : ''
  );
  // Whether each config item is set, as a header badge: a missing item reads
  // "Not set" so the operator notices it exists and can try it.
  type ItemStatus = { label: string; variant: 'success' | 'outline' | 'info' | 'destructive' };
  function setStatus(set: boolean, count?: number): ItemStatus {
    if (!set) return { label: t(m.project_setup_status_unset), variant: 'outline' };
    return {
      label: count === undefined ? t(m.project_setup_status_set) : t(m.project_setup_status_count, { count }),
      variant: 'success',
    };
  }
  let statuses = $derived.by(() => {
    void localeStore.version;
    const rulesCount = itemsContext?.artifactRules.length ?? 0;
    const errorStatus: ItemStatus = { label: t(m.project_setup_status_invalid), variant: 'destructive' };
    // Not set here, but the default preset sets it, or may.
    const fromPreset: ItemStatus = { label: t(m.project_setup_status_from_preset), variant: 'info' };
    const inPreset: ItemStatus | null = defaultPreset ? { label: t(m.project_setup_status_in_preset), variant: 'info' } : null;
    return {
      presets: presetProblems.length > 0 ? errorStatus : setStatus(presetLinks.length > 0, presetNames.length),
      aiContext: !itemsContext?.aiContext && presetContextPart
        ? fromPreset
        : setStatus(Boolean(itemsContext?.aiContext)),
      artifactRules: rulesCount === 0 && inPreset ? inPreset : setStatus(rulesCount > 0, rulesCount),
      operationGuidance: operationGuidanceCount === 0 && inPreset
        ? inPreset
        : setStatus(operationGuidanceCount > 0, operationGuidanceCount),
      workflowSchema: !itemsContext?.workflowSchema && inPreset
        ? inPreset
        : setStatus(Boolean(itemsContext?.workflowSchema)),
      lifecycleActions:
        lifecycleSection.kind === 'invalid'
          ? errorStatus
          : lifecycleSection.kind === 'preset-error'
            ? ({ label: t(m.project_setup_status_unknown), variant: 'outline' } satisfies ItemStatus)
            : setStatus(lifecycleSection.kind === 'list', countLifecycleActions(lifecycleSection) ?? 0),
    };
  });

  let planningContextNotice = $derived(
    project.value
      ? getPlanningContextNotice(
          { migrationState, planningContext: project.value.planningContext },
          localeStore.version,
        )
      : { variant: null, title: '' }
  );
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

<!-- Header of a config item card: what it is, whether it is set, and its docs -->
{#snippet itemHeader(
  Icon: Component<{ class?: string }>,
  title: string,
  description: string,
  status: ItemStatus,
  docsHref: string,
  docsLabel: string,
  openTarget: PlanningConfigTarget | null,
  moreDocs: Array<{ href: string; label: string }> = [],
)}
  <SectionHeader>
    <div class="flex items-start justify-between gap-3">
      <div>
        <h2 class="flex flex-wrap items-center gap-2 text-lg font-semibold text-foreground">
          <Icon class="h-5 w-5 text-muted-foreground" />
          {title}
          <Badge variant={status.variant} data-item-status>{status.label}</Badge>
          {#if storeSourceLabel}
            <Badge variant="outline" data-item-source>{storeSourceLabel}</Badge>
          {/if}
        </h2>
        <p class="mt-1 text-sm text-muted-foreground">{description}</p>
        <p class="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          <Info class="h-5 w-5 shrink-0 text-info" />
          {t(m.docs_intro)}
          {@render docsLink(docsHref, docsLabel)}
          {#each moreDocs as doc (doc.href)}
            <span aria-hidden="true">·</span>
            {@render docsLink(doc.href, doc.label)}
          {/each}
        </p>
      </div>
      <Button
        variant="ghost"
        size="sm"
        class="h-7 w-7 shrink-0 p-0"
        title={openConfigLabel}
        aria-label={`${openConfigLabel}: ${title}`}
        onclick={() => openConfigAt(openTarget)}
      >
        {#if openConfigOpensEditor}<FilePenLine class="h-4 w-4" />{:else}<Copy class="h-4 w-4" />{/if}
      </Button>
    </div>
  </SectionHeader>
{/snippet}

<!-- Preset problems as the CLI reports them: messages, then how to fix them -->
{#snippet presetProblemsCallout()}
  <Callout variant="error" data-testid="preset-problems">
    <p class="text-sm">{t(m.project_setup_presets_problem)}</p>
    {#each presetProblems as problem, index (`${problem.name ?? ''}:${index}`)}
      <div class="mt-2 text-sm">
        {#if problem.name}
          <p class="font-medium">{t(m.project_setup_presets_problem_named, { name: problem.name })}</p>
        {/if}
        <ul class="list-disc space-y-1 pl-5">
          {#each problem.issues as issue}
            <li class="whitespace-pre-wrap">{issue}</li>
          {/each}
        </ul>
        {#if problem.fix}
          <p class="mt-1 whitespace-pre-wrap"><span class="font-medium">{t(m.project_setup_presets_fix)}</span> {problem.fix}</p>
        {/if}
      </div>
    {/each}
  </Callout>
{/snippet}

<!-- Lifecycle hooks with their actions -->
{#snippet hookList(hooks: LifecycleHookActions[])}
  {#each hooks as hookEntry (hookEntry.hook)}
    <InsetPanel>
      <Badge variant="outline" class="font-mono">{hookEntry.hook}</Badge>
      <div class="mt-3 space-y-3">
        {#each hookEntry.actions as action, index (`${action.id}:${index}`)}
          <div>
            <div class="flex flex-wrap items-center gap-2">
              <span class="text-sm font-medium text-foreground">{action.title}</span>
              <Badge
                variant={action.mode === 'auto' ? 'warning' : 'secondary'}
                title={action.mode === 'auto' ? t(m.dashboard_lifecycle_mode_auto) : t(m.dashboard_lifecycle_mode_suggest)}
              >{action.mode}</Badge>
            </div>
            {#if action.description}
              <p class="mt-1 text-sm text-muted-foreground">{action.description}</p>
            {/if}
            <div class="mt-1 rounded-md bg-secondary/50 px-3 py-2 text-sm whitespace-pre-wrap text-foreground">{action.instructions}</div>
          </div>
        {/each}
      </div>
    </InsetPanel>
  {/each}
{/snippet}

<!-- An unset item: say so, then how to start using it -->
{#snippet notSet(message: string, how: string)}
  <InsetPanel dashed class="space-y-1 text-sm text-muted-foreground" data-item-not-set>
    <p class="font-medium text-foreground">{message}</p>
    <p>{how}</p>
  </InsetPanel>
{/snippet}

{#if planningContext}
  <SurfaceCard id={PROJECT_SETUP_OUTLINE_IDS.planningContext} shadow="sm" class="scroll-mt-4">
    <SectionHeader>
      <h2 class="flex items-center gap-2 text-lg font-semibold text-foreground">
        <Bookmark class="h-5 w-5 text-muted-foreground" />
        {FIXED_LABELS.dashboard.planningContext}
      </h2>
      {#if itemsContext}
        <p class="mt-1 text-sm text-muted-foreground" data-testid="planning-intro">{t(m.project_setup_planning_intro)}</p>
        <p class="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          <Info class="h-5 w-5 shrink-0 text-info" />
          {t(m.docs_intro)}
          {@render docsLink(OPENSPEC_CUSTOMIZE_DOCS_URL, t(m.project_setup_docs_customize))}
        </p>
      {/if}
    </SectionHeader>
    <div class="space-y-6 px-6 py-4">
      <div class="space-y-2">
        <p class="text-sm text-muted-foreground">
          {t(m.dashboard_planning_uses, { path: planningContext.source.path })}
        </p>
        {#if planningContextNotice.variant === 'error'}
          <Callout variant={planningContextNotice.variant}>
            <p class="font-medium">{planningContextNotice.title}</p>
            <p class="mt-1 text-sm">
              {t(m.dashboard_invalid_config_description)}
            </p>
          </Callout>
        {:else if planningContextNotice.variant === 'warning'}
          <Callout variant={planningContextNotice.variant}>
            <p class="font-medium">{planningContextNotice.title}</p>
            <p class="mt-1 text-sm">
              {t(m.dashboard_migration_needed_description)}
            </p>
          </Callout>
        {:else if planningContextNotice.variant === 'info'}
          <Callout variant={planningContextNotice.variant}>
            <p>{t(m.dashboard_legacy_present_description)}</p>
          </Callout>
        {/if}
      </div>

      {#if parsedPlanningContext && planningStore}
        <!-- Planning runs in the Store: its config, not this project's, holds these. -->
        <InsetPanel class="space-y-1 text-sm text-muted-foreground" data-testid="planning-in-store">
          {#if storeConfig}
            <!-- The cards below show the Store's config, as the CLI resolves the planning root -->
            <p data-store-config-shown>
              {t(m.project_setup_planning_from_store, {
                storeId: storeConfig.storeId ?? planningStore.storeId ?? '',
                path: storeConfig.planningContext.source.path,
              })}
            </p>
          {:else}
            <p>
              {planningStore.storeId
                ? t(m.project_setup_planning_in_store, { storeId: planningStore.storeId })
                : t(m.project_setup_planning_in_store_no_id)}
            </p>
            {#if storeProblem}
              <p class="text-warning" data-store-problem={storeProblem.code}>{storeProblem.message}</p>
            {/if}
          {/if}
        </InsetPanel>
      {:else if invalidPlanningContext}
        <section id={planningSubsectionId('parseErrors')} class="space-y-3 scroll-mt-4">
          <div class="flex items-start justify-between gap-3">
            <h3 class="text-sm font-semibold uppercase tracking-[0.14em] text-muted-foreground">{FIXED_LABELS.dashboard.parseErrors}</h3>
            <Button
              variant="ghost"
              size="sm"
              class="h-7 w-7 shrink-0 p-0"
              title={openConfigLabel}
              aria-label={`${openConfigLabel}: ${FIXED_LABELS.dashboard.parseErrors}`}
              onclick={() => openConfigAt(getPlanningConfigTarget(invalidPlanningContext, null))}
            >
              {#if openConfigOpensEditor}<FilePenLine class="h-4 w-4" />{:else}<Copy class="h-4 w-4" />{/if}
            </Button>
          </div>

          <InsetPanel class="space-y-3">
            {#each invalidPlanningContext.parseErrors as parseError}
              <div class="rounded-md bg-danger-bg/50 px-3 py-2 text-sm whitespace-pre-wrap text-foreground">
                {parseError}
              </div>
            {/each}
          </InsetPanel>
        </section>

        <section id={planningSubsectionId('rawConfig')} class="space-y-3 scroll-mt-4">
          <div>
            <h3 class="text-sm font-semibold uppercase tracking-[0.14em] text-muted-foreground">{FIXED_LABELS.dashboard.rawConfig}</h3>
          </div>

          <InsetPanel>
            <pre class="overflow-x-auto text-sm whitespace-pre-wrap text-foreground"><code>{invalidPlanningContext.rawConfig}</code></pre>
          </InsetPanel>
        </section>
      {/if}

      {#if legacyProjectDoc}
        <section id={planningSubsectionId('legacyProjectDoc')} class="space-y-3 scroll-mt-4">
          <InsetPanel class="overflow-hidden px-0 py-0">
            <Collapsible.Root
              open={legacyProjectDocOpen}
              onOpenChange={(open) => {
                legacyProjectDocOpen = open;
              }}
            >
              <div class="border-b border-border/70 px-4 py-3">
                <Collapsible.Trigger class="flex w-full items-center justify-between px-0 py-0 text-left">
                  <span class="flex items-center gap-2">
                    <span class="text-sm font-semibold text-foreground">{FIXED_LABELS.dashboard.legacyProjectDoc}</span>
                    <Badge variant="outline">{FIXED_LABELS.dashboard.badges.legacy}</Badge>
                  </span>
                  {#if legacyProjectDocOpen}
                    <ChevronDown class="h-4 w-4 text-muted-foreground" />
                  {:else}
                    <ChevronRight class="h-4 w-4 text-muted-foreground" />
                  {/if}
                </Collapsible.Trigger>
              </div>

              <Collapsible.Content>
                <div class="space-y-3 px-4 py-4">
                  <p class="text-sm text-muted-foreground">
                    {t(m.dashboard_legacy_doc_description)}
                  </p>
                  <MarkdownRenderer content={legacyProjectDoc.content} sourcePath={legacyProjectDoc.path} />
                </div>
              </Collapsible.Content>
            </Collapsible.Root>
          </InsetPanel>
        </section>
      {/if}
    </div>
  </SurfaceCard>

  {#if itemsContext}
    <!-- Presets feed every item below, so they come first -->
    <SurfaceCard id={planningSubsectionId('presets')} shadow="sm" class="scroll-mt-4" data-testid="planning-item-presets">
      {@render itemHeader(
        Layers,
        FIXED_LABELS.dashboard.presets,
        t(m.project_setup_presets_description),
        statuses.presets,
        OPENSPEC_PRESETS_DOCS_URL,
        t(m.project_setup_docs_presets),
        getPlanningConfigTarget(itemsContext, 'presets'),
        [{ href: OPENSPEC_PRESETS_COMBINE_URL, label: t(m.project_setup_docs_presets_combine) }],
      )}
      <div class="space-y-3 px-6 py-4">
        {#if presetProblems.length > 0}
          {@render presetProblemsCallout()}
        {/if}
        {#if presetLinks.length > 0}
          <div class="space-y-2">
            {#each presetLinks as link, index (index)}
              <InsetPanel class="py-3" data-preset-link={link.kind}>
                <p class="text-sm break-all text-foreground">
                  <span class="font-mono">{link.kind === 'repo' ? link.repo : link.path}</span>
                  {#if link.kind === 'repo'}
                    <span class="font-mono text-muted-foreground" title={link.sha}>@ {link.sha.slice(0, 7)}</span>
                  {/if}
                </p>
                {#if link.use.length > 0}
                  <div class="mt-2 flex flex-wrap items-center gap-2">
                    {#each link.use as name (name)}
                      <Badge variant="outline" class="font-mono">{name}</Badge>
                      {#if index === presetLinks.findIndex((each) => each.use.length > 0) && name === defaultPreset}
                        <Badge variant="info" data-testid="preset-default">{t(m.project_setup_presets_default)}</Badge>
                      {/if}
                    {/each}
                  </div>
                {/if}
              </InsetPanel>
            {/each}
          </div>
          <div class="space-y-1 text-sm text-muted-foreground">
            <p data-testid="presets-combine">{t(m.project_setup_presets_combine)}</p>
            <p data-testid="presets-team">{t(m.project_setup_presets_team)}</p>
          </div>
        {:else}
          {@render notSet(t(m.project_setup_presets_unset), t(m.project_setup_presets_how))}
        {/if}
      </div>
    </SurfaceCard>

    <SurfaceCard id={planningSubsectionId('aiContext')} shadow="sm" class="scroll-mt-4" data-testid="planning-item-ai-context">
      {@render itemHeader(
        Sparkles,
        FIXED_LABELS.dashboard.aiContext,
        t(m.dashboard_ai_context_description),
        statuses.aiContext,
        OPENSPEC_CONFIG_CONTEXT_DOCS_URL,
        `${t(m.project_setup_docs_project_config)} › context`,
        getPlanningConfigTarget(itemsContext, 'context'),
      )}
      <div class="space-y-3 px-6 py-4">
        <!-- Artifact language is per project, so its guidance lives here, not in Settings -->
        <div class="space-y-0.5 text-xs text-muted-foreground" data-testid="artifact-language-hint">
          <p>{t(m.project_setup_artifact_language)}</p>
          <p>{t(m.settings_language_structural_keywords)}</p>
        </div>
        {#if presetContextPart}
          <!-- The default preset's context reaches the AI first -->
          <InsetPanel data-testid="ai-context-from-preset">
            <p class="mb-2 flex items-center gap-2 text-xs font-semibold text-muted-foreground">
              <Layers class="h-4 w-4" />
              {t(m.project_setup_lifecycle_from_preset, { name: defaultPreset ?? '' })}
            </p>
            <MarkdownRenderer content={presetContextPart} sourcePath={itemsContext.source.path} />
          </InsetPanel>
        {/if}
        {#if itemsContext.aiContext}
          <InsetPanel>
            {#if presetContextPart}
              <p class="mb-2 text-xs font-semibold text-muted-foreground">{t(m.project_setup_ai_context_own)}</p>
            {/if}
            <MarkdownRenderer content={itemsContext.aiContext} sourcePath={itemsContext.source.path} />
          </InsetPanel>
        {:else if !presetContextPart}
          {@render notSet(t(m.dashboard_no_ai_context), t(m.project_setup_ai_context_how))}
        {/if}
      </div>
    </SurfaceCard>

    <SurfaceCard id={planningSubsectionId('artifactRules')} shadow="sm" class="scroll-mt-4" data-testid="planning-item-artifact-rules">
      {@render itemHeader(
        ListChecks,
        FIXED_LABELS.dashboard.artifactRules,
        t(m.dashboard_artifact_rules_description),
        statuses.artifactRules,
        OPENSPEC_CONFIG_RULES_DOCS_URL,
        `${t(m.project_setup_docs_project_config)} › rules`,
        getPlanningConfigTarget(itemsContext, 'rules'),
      )}
      <div class="px-6 py-4">
        {#if hasArtifactRules}
          <div class="space-y-3">
            {#each itemsContext.artifactRules as ruleSection}
              <InsetPanel>
                <div class="flex items-center gap-2">
                  <Badge variant="outline">{ruleSection.artifactId}</Badge>
                  <span class="text-sm font-medium text-foreground">{ruleSection.title}</span>
                </div>

                <div class="mt-3 space-y-3">
                  {#each ruleSection.items as item}
                    <div>
                      <div class="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">{item.label}</div>
                      <div class="mt-1 rounded-md bg-secondary/50 px-3 py-2 text-sm whitespace-pre-wrap text-foreground">{item.value}</div>
                    </div>
                  {/each}
                </div>
              </InsetPanel>
            {/each}
          </div>
          {#if defaultPreset}
            <p class="mt-3 text-sm text-muted-foreground" data-testid="rules-preset-first">
              {t(m.project_setup_rules_preset_first, { name: defaultPreset })}
            </p>
          {/if}
        {:else if defaultPreset}
          <!-- No rules here; the preset may set them, in its own file -->
          <InsetPanel dashed class="text-sm text-muted-foreground" data-testid="rules-in-preset">
            {t(m.project_setup_rules_in_preset, { name: defaultPreset })}
          </InsetPanel>
        {:else}
          {@render notSet(t(m.dashboard_no_artifact_rules), t(m.project_setup_artifact_rules_how))}
        {/if}
      </div>
    </SurfaceCard>

    <SurfaceCard id={planningSubsectionId('operationGuidance')} shadow="sm" class="scroll-mt-4" data-testid="planning-item-operation-guidance">
      {@render itemHeader(
        Signpost,
        FIXED_LABELS.dashboard.operationGuidance,
        t(m.project_setup_operations_description),
        statuses.operationGuidance,
        OPENSPEC_CONFIG_OPERATIONS_DOCS_URL,
        `${t(m.project_setup_docs_project_config)} › operations`,
        getPlanningConfigTarget(itemsContext, 'operations'),
      )}
      <div class="px-6 py-4">
        {#if operationGuidance.length > 0}
          <div class="space-y-3">
            {#each operationGuidance as entry (entry.operation)}
              <InsetPanel data-operation={entry.operation}>
                <Badge variant="outline">{entry.operation}</Badge>
                <ul class="mt-3 list-disc space-y-1 pl-5 text-sm text-foreground">
                  {#each entry.guidance as line, index (index)}
                    <li class="whitespace-pre-wrap">{line}</li>
                  {/each}
                </ul>
              </InsetPanel>
            {/each}
          </div>
          {#if defaultPreset}
            <p class="mt-3 text-sm text-muted-foreground" data-testid="operations-preset-first">
              {t(m.project_setup_operations_preset_first, { name: defaultPreset })}
            </p>
          {/if}
        {:else if defaultPreset}
          <!-- No guidance here; the preset may set it, in its own file -->
          <InsetPanel dashed class="text-sm text-muted-foreground" data-testid="operations-in-preset">
            {t(m.project_setup_operations_in_preset, { name: defaultPreset })}
          </InsetPanel>
        {:else}
          {@render notSet(t(m.project_setup_operations_unset), t(m.project_setup_operations_how))}
        {/if}
      </div>
    </SurfaceCard>

    <SurfaceCard id={planningSubsectionId('workflowSchema')} shadow="sm" class="scroll-mt-4" data-testid="planning-item-workflow-schema">
      {@render itemHeader(
        Workflow,
        FIXED_LABELS.dashboard.workflowSchema,
        t(m.dashboard_workflow_schema_description),
        statuses.workflowSchema,
        OPENSPEC_SCHEMAS_DOCS_URL,
        t(m.project_setup_docs_schemas),
        getPlanningConfigTarget(itemsContext, 'schema'),
      )}
      <div class="space-y-3 px-6 py-4">
        {#if itemsContext.workflowSchema}
          <InsetPanel class="py-3">
            <span class="font-medium text-foreground">{itemsContext.workflowSchema}</span>
          </InsetPanel>
          <p class="text-sm text-muted-foreground">{t(m.project_setup_workflow_schema_how)}</p>
        {:else if !defaultPreset}
          <!-- With a preset, the built-in spec-driven schema is not what new changes use -->
          {@render notSet(t(m.project_setup_workflow_schema_unset), t(m.project_setup_workflow_schema_how))}
        {/if}
        {#if defaultPreset}
          <!-- A linked preset brings its own schema for new changes -->
          <p class="flex items-start gap-2 text-sm text-muted-foreground" data-testid="workflow-schema-preset-note">
            <Layers class="mt-0.5 h-4 w-4 shrink-0" />
            {t(m.project_setup_workflow_schema_preset, { name: defaultPreset })}
          </p>
        {/if}
      </div>
    </SurfaceCard>
  {/if}

  {#if parsedPlanningContext && lifecycleSection.kind !== 'hidden'}
    <SurfaceCard id={planningSubsectionId('lifecycleActions')} shadow="sm" class="scroll-mt-4" data-testid="lifecycle-actions">
      {@render itemHeader(
        Zap,
        FIXED_LABELS.dashboard.lifecycleActions,
        t(m.dashboard_lifecycle_actions_description),
        statuses.lifecycleActions,
        OPENSPEC_LIFECYCLE_ACTIONS_DOCS_URL,
        t(m.project_setup_docs_lifecycle),
        lifecycleSection.target,
      )}
      <div class="space-y-3 px-6 py-4">
          {#if planningStore && !itemsContext && presetProblems.length > 0}
            <!-- Without the Store's config there is no Presets card; its presets are the Store's -->
            {@render presetProblemsCallout()}
          {/if}
          {#if lifecycleSection.kind === 'invalid'}
            <Callout variant="error">
              <p class="text-sm">{t(m.dashboard_lifecycle_invalid_description)}</p>
              <ul class="mt-2 list-disc space-y-1 pl-5 text-sm">
                {#each lifecycleSection.issues as issue}
                  <li class="whitespace-pre-wrap">{issue}</li>
                {/each}
              </ul>
            </Callout>
          {:else if lifecycleSection.kind === 'preset-error'}
            <!-- The lookup failed on the presets, so no action can be listed yet -->
            <Callout variant="info" data-testid="lifecycle-preset-error">
              <p class="text-sm">{t(m.project_setup_lifecycle_preset_error)}</p>
            </Callout>
          {:else if lifecycleSection.kind === 'list'}
            <div class="space-y-3">
              {@render hookList(lifecycleSection.hooks)}
              {#each lifecycleSection.presets as preset (preset.name)}
                <section class="space-y-3" data-testid="lifecycle-preset-group">
                  <h3 class="flex items-center gap-2 pt-1 text-sm font-semibold text-foreground">
                    <Layers class="h-4 w-4 text-muted-foreground" />
                    {t(m.project_setup_lifecycle_from_preset, { name: preset.name })}
                  </h3>
                  {@render hookList(preset.hooks)}
                </section>
              {/each}
            </div>
          {:else}
            {@render notSet(t(m.dashboard_no_lifecycle_actions), t(m.project_setup_lifecycle_how))}
          {/if}
      </div>
    </SurfaceCard>
  {/if}
{/if}
