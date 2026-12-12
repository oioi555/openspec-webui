<script lang="ts">
  import { ChevronDown, ChevronRight, Copy, FilePenLine } from '@lucide/svelte';
  import { Badge } from '$lib/components/ui/badge';
  import { Button } from '$lib/components/ui/button';
  import * as Collapsible from '$lib/components/ui/collapsible';
  import { Callout } from '$lib/components/shared/callout';
  import { InsetPanel } from '$lib/components/shared/surface';
  import MarkdownRenderer from '$lib/components/shared/MarkdownRenderer.svelte';
  import { project } from '$lib/state/appData.svelte.ts';
  import { localeStore } from '$lib/state/locale.svelte.ts';
  import { uiPreferencesStore } from '$lib/state/uiPreferences.svelte.ts';
  import {
    getPlanningConfigTarget,
    getPlanningContextNotice,
    isInvalidPlanningContext,
    isParsedPlanningContext,
    type LifecycleSectionState,
    type PlanningConfigTarget,
  } from '$lib/projectPlanningContext';
  import { localFileAction } from '$lib/localFiles';
  import { openLocalFile, openLocalFileLabel } from '$lib/localFileActions';
  import { planningSubsectionId } from '$lib/outlineEntries';
  import { t } from '$lib/i18n';
  import * as m from '$lib/paraglide/messages.js';
  import { FIXED_LABELS, getWorkflowSchemaFallbackLabel } from '$lib/uiText';

  // The active project's planning context: what its OpenSpec config gives the
  // AI and the workflow. Read-only; each section opens the config in the editor.
  interface Props {
    lifecycleSection: LifecycleSectionState;
    /**
     * Set for a project that plans in a Store (`store:`). Its own config holds
     * little more than the pointer, so AI Context, Artifact Rules, and Workflow
     * Schema give way to a note naming the Store. `storeId` is null for a
     * declaration without a usable id.
     */
    planningStore?: { storeId: string | null } | null;
  }

  let { lifecycleSection, planningStore = null }: Props = $props();

  let legacyProjectDocOpen = $state(false);

  let planningContext = $derived(project.value?.planningContext ?? null);
  let parsedPlanningContext = $derived.by(() =>
    isParsedPlanningContext(planningContext) ? planningContext : null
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
  let hasArtifactRules = $derived((parsedPlanningContext?.artifactRules.length ?? 0) > 0);
  let planningContextNotice = $derived(
    project.value
      ? getPlanningContextNotice(
          { migrationState, planningContext: project.value.planningContext },
          localeStore.version,
        )
      : { variant: null, title: '' }
  );
</script>

{#if planningContext}
  <div class="space-y-6">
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

    {#if parsedPlanningContext}
      {#if planningStore}
        <!-- Planning runs in the Store: its config, not this project's, holds these. -->
        <InsetPanel class="text-sm text-muted-foreground" data-testid="planning-in-store">
          {planningStore.storeId
            ? t(m.project_setup_planning_in_store, { storeId: planningStore.storeId })
            : t(m.project_setup_planning_in_store_no_id)}
        </InsetPanel>
      {:else}
        <section id={planningSubsectionId('aiContext')} class="space-y-3 scroll-mt-4">
          <div class="flex items-start justify-between gap-3">
            <div>
              <h3 class="text-sm font-semibold uppercase tracking-[0.14em] text-muted-foreground">{FIXED_LABELS.dashboard.aiContext}</h3>
              <p class="mt-1 text-sm text-muted-foreground">{t(m.dashboard_ai_context_description)}</p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              class="h-7 w-7 shrink-0 p-0"
              title={openConfigLabel}
              aria-label={`${openConfigLabel}: ${FIXED_LABELS.dashboard.aiContext}`}
              onclick={() => openConfigAt(getPlanningConfigTarget(parsedPlanningContext, 'context'))}
            >
              {#if openConfigOpensEditor}<FilePenLine class="h-4 w-4" />{:else}<Copy class="h-4 w-4" />{/if}
            </Button>
          </div>

          {#if parsedPlanningContext.aiContext}
            <InsetPanel>
              <MarkdownRenderer content={parsedPlanningContext.aiContext} sourcePath={parsedPlanningContext.source.path} />
            </InsetPanel>
          {:else}
            <InsetPanel dashed class="text-sm text-muted-foreground">
              {t(m.dashboard_no_ai_context)}
            </InsetPanel>
          {/if}
        </section>

        <section id={planningSubsectionId('artifactRules')} class="space-y-3 scroll-mt-4">
          <div class="flex items-start justify-between gap-3">
            <div>
              <h3 class="text-sm font-semibold uppercase tracking-[0.14em] text-muted-foreground">{FIXED_LABELS.dashboard.artifactRules}</h3>
              <p class="mt-1 text-sm text-muted-foreground">{t(m.dashboard_artifact_rules_description)}</p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              class="h-7 w-7 shrink-0 p-0"
              title={openConfigLabel}
              aria-label={`${openConfigLabel}: ${FIXED_LABELS.dashboard.artifactRules}`}
              onclick={() => openConfigAt(getPlanningConfigTarget(parsedPlanningContext, 'rules'))}
            >
              {#if openConfigOpensEditor}<FilePenLine class="h-4 w-4" />{:else}<Copy class="h-4 w-4" />{/if}
            </Button>
          </div>

          {#if hasArtifactRules}
            <div class="space-y-3">
              {#each parsedPlanningContext.artifactRules as ruleSection}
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
          {:else}
            <InsetPanel dashed class="text-sm text-muted-foreground">
              {t(m.dashboard_no_artifact_rules)}
            </InsetPanel>
          {/if}
        </section>

        <section id={planningSubsectionId('workflowSchema')} class="space-y-3 scroll-mt-4">
          <div class="flex items-start justify-between gap-3">
            <div>
              <h3 class="text-sm font-semibold uppercase tracking-[0.14em] text-muted-foreground">{FIXED_LABELS.dashboard.workflowSchema}</h3>
              <p class="mt-1 text-sm text-muted-foreground">{t(m.dashboard_workflow_schema_description)}</p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              class="h-7 w-7 shrink-0 p-0"
              title={openConfigLabel}
              aria-label={`${openConfigLabel}: ${FIXED_LABELS.dashboard.workflowSchema}`}
              onclick={() => openConfigAt(getPlanningConfigTarget(parsedPlanningContext, 'schema'))}
            >
              {#if openConfigOpensEditor}<FilePenLine class="h-4 w-4" />{:else}<Copy class="h-4 w-4" />{/if}
            </Button>
          </div>

          <InsetPanel class="py-3">
            <span class="font-medium text-foreground">{parsedPlanningContext.workflowSchema || getWorkflowSchemaFallbackLabel()}</span>
          </InsetPanel>
        </section>
      {/if}

    {#if lifecycleSection.kind !== 'hidden'}
        <section id={planningSubsectionId('lifecycleActions')} class="space-y-3 scroll-mt-4" data-testid="lifecycle-actions">
          <div class="flex items-start justify-between gap-3">
            <div>
              <h3 class="text-sm font-semibold uppercase tracking-[0.14em] text-muted-foreground">{FIXED_LABELS.dashboard.lifecycleActions}</h3>
              <p class="mt-1 text-sm text-muted-foreground">{t(m.dashboard_lifecycle_actions_description)}</p>
            </div>
            <Button
            variant="ghost"
            size="sm"
            class="h-7 w-7 shrink-0 p-0"
            title={openConfigLabel}
            aria-label={`${openConfigLabel}: ${FIXED_LABELS.dashboard.lifecycleActions}`}
            onclick={() => openConfigAt(lifecycleSection.target)}
          >
            {#if openConfigOpensEditor}<FilePenLine class="h-4 w-4" />{:else}<Copy class="h-4 w-4" />{/if}
          </Button>
          </div>

          {#if lifecycleSection.kind === 'invalid'}
            <Callout variant="error">
              <p class="text-sm">{t(m.dashboard_lifecycle_invalid_description)}</p>
              <ul class="mt-2 list-disc space-y-1 pl-5 text-sm">
                {#each lifecycleSection.issues as issue}
                  <li class="whitespace-pre-wrap">{issue}</li>
                {/each}
              </ul>
            </Callout>
          {:else if lifecycleSection.kind === 'list'}
            <div class="space-y-3">
              {#each lifecycleSection.hooks as hookEntry (hookEntry.hook)}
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
            </div>
          {:else}
            <InsetPanel dashed class="text-sm text-muted-foreground">
              {t(m.dashboard_no_lifecycle_actions)}
            </InsetPanel>
          {/if}
        </section>
      {/if}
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
{/if}
