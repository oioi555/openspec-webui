import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';

const viewSource = () => readFile(new URL('./ProjectSetup.svelte', import.meta.url), 'utf8');
const planningSectionsSource = readFile(
  new URL('../components/project-setup/PlanningContextSections.svelte', import.meta.url),
  'utf8',
);

test('Main Viewer routes the project-setup tab to the Project Setup view with its section request', async () => {
  const source = await readFile(new URL('../components/layout/MainViewer.svelte', import.meta.url), 'utf8');
  assert.match(source, /\{:else if activeTab\.type === 'project-setup'\}/);
  assert.match(source, /<ProjectSetup\s+initialSection=\{projectSetupState\?\.initialSection\}\s+requestKey=\{projectSetupState\?\.requestKey\}/);
});

test('Project Setup header names the fixed label and the active project, and points to Settings for the rest', async () => {
  const source = await viewSource();
  assert.match(source, /<IconBox icon=\{FolderCog\}/);
  assert.match(source, /\{FIXED_LABELS\.common\.projectSetup\}/);
  assert.match(source, /t\(m\.project_setup_scope, \{ project: projectName \}\)/);
  const en = JSON.parse(await readFile(new URL('../../../messages/en.json', import.meta.url), 'utf8'));
  assert.match(en.project_setup_scope, /\{project\} only/);
  assert.match(en.project_setup_scope, /Settings/);
});

test('Project Setup shows empty states without a project or without a config', async () => {
  const source = await viewSource();
  assert.match(source, /\{#if !activeRegistryProject\}\s*<EmptyState message=\{t\(m\.project_setup_no_project\)\}/);
  assert.match(source, /\{:else if !project\.value\}/);
  assert.match(source, /t\(m\.project_setup_no_config\)/);
  assert.match(source, /href=\{OPENSPEC_SETUP_DOCS_URL\}/);
});

test('Project Setup is read-only: it calls no API that writes or runs a changing command', async () => {
  const source = await viewSource();
  assert.doesNotMatch(source, /method: '(POST|PUT|PATCH|DELETE)'/);
  assert.doesNotMatch(source, /\bfetch\(/);
});

test('Planning context Lifecycle Actions section renders hidden, empty, invalid, and list states', async () => {
  const source = await planningSectionsSource;

  assert.match(source, /\{#if parsedPlanningContext && lifecycleSection\.kind !== 'hidden'\}/);
  assert.match(source, /\{#if lifecycleSection\.kind === 'invalid'\}[\s\S]*\{#each lifecycleSection\.issues as issue\}/);
  assert.match(source, /\{:else if lifecycleSection\.kind === 'list'\}[\s\S]*\{@render hookList\(lifecycleSection\.hooks\)\}/);
  assert.match(source, /\{#snippet hookList\(hooks: LifecycleHookActions\[\]\)\}\s*\{#each hooks as hookEntry/);
  assert.match(source, /\{action\.title\}[\s\S]*\{action\.mode\}[\s\S]*\{#if action\.description\}[\s\S]*\{action\.instructions\}/);
  assert.match(source, /t\(m\.dashboard_no_lifecycle_actions\)/);
});

test('Planning context sections open config.yaml at their key line', async () => {
  const source = await planningSectionsSource;

  // Each config item card hands its target to the shared header, whose button opens it.
  for (const key of ['context', 'rules', 'schema']) {
    assert.match(source, new RegExp(`getPlanningConfigTarget\\(itemsContext, '${key}'\\),\\s*\\)\\}`));
  }
  assert.match(source, /t\(m\.project_setup_docs_lifecycle\),\s*lifecycleSection\.target,\s*\)\}/);
  assert.match(source, /onclick=\{\(\) => openConfigAt\(openTarget\)\}/);
  assert.match(source, /openConfigAt\(getPlanningConfigTarget\(invalidPlanningContext, null\)\)/);
  assert.match(source, /openLocalFile\(target\.path, target\.line\)/);
  assert.match(source, /title=\{openConfigLabel\}/);
});

test('Project Setup Store section: always shown with a config, a sentence for a Store root, the shared line for a pointer or references', async () => {
  const source = await viewSource();
  assert.match(source, /resolveActiveStoreRelationship\(project\.value, activeRegistryProject\?\.path \?\? null, storeDiscoveryStore\.stores\)/);
  // The section shows for any project with a config, relationship or not.
  assert.match(source, /\{:else\}\s*<!--[\s\S]*?-->\s*<StoreGuide relationship=\{storeRelationship\} discoveryStatus=\{storeDiscoveryStore\.status\}>/);
  assert.match(source, /hasStore: Boolean\(project\.value && activeRegistryProject\)/);
  assert.match(source, /\{#if storeRelationship\?\.isStoreRoot\}\s*<p[^>]*>\{t\(m\.project_setup_store_root\)\}<\/p>/);
  // A pointer of any checkout, or references, get the same line as the Dashboard, references expanded.
  assert.match(source, /storeRelationship\.pointerStoreCheckout !== null \|\| storeRelationship\.referenceStoreIds\.length > 0/);
  assert.match(source, /\{#if hasStoreLine\}\s*<StoreRelationshipLine references="expanded" \/>/);
  const dashboard = await readFile(new URL('./Dashboard.svelte', import.meta.url), 'utf8');
  assert.match(dashboard, /<StoreRelationshipLine references="collapsed" lead=\{projectSetupLead\} \/>/);
});

test('Project Setup shows the planning context with lifecycle actions refreshed on every project refresh', async () => {
  const source = await viewSource();
  assert.match(source, /\{#if planningContext\}\s*<PlanningContextSections\s*\{lifecycleSection\}\s*\{planningStore\}\s*\{presetProblems\}/);
  assert.match(source, /createLifecycleActionsLoader\(getLifecycleActions,/);
  assert.match(source, /const current = project\.value;\s*untrack\(\(\) => \(current \? void lifecycleLoader\.load\(\) : lifecycleLoader\.clear\(\)\)\);/);
  // The planning context body keeps its notices, config path, and every subsection.
  const sections = await planningSectionsSource;
  assert.match(sections, /\{#if planningContext\}[\s\S]*<SurfaceCard id=\{PROJECT_SETUP_OUTLINE_IDS\.planningContext\}/);
  assert.match(sections, /\{FIXED_LABELS\.dashboard\.planningContext\}/);
  assert.match(sections, /t\(m\.dashboard_planning_uses, \{ path: planningContext\.source\.path \}\)/);
  for (const id of ['aiContext', 'artifactRules', 'workflowSchema', 'lifecycleActions', 'parseErrors', 'rawConfig', 'legacyProjectDoc']) {
    assert.match(sections, new RegExp(`planningSubsectionId\\('${id}'\\)`));
  }
  assert.match(sections, /planningContextNotice\.variant === 'error'/);
});

test('Project Setup Store root message exists in every locale', async () => {
  for (const locale of ['en', 'ja', 'de', 'es', 'fr', 'pt-BR', 'zh-CN']) {
    const catalog = JSON.parse(await readFile(new URL(`../../../messages/${locale}.json`, import.meta.url), 'utf8'));
    for (const key of ['project_setup_scope', 'project_setup_no_project', 'project_setup_no_config', 'project_setup_store_root']) {
      assert.ok(catalog[key], `${locale} has ${key}`);
    }
  }
});

test('Only Settings is called settings: the Outline Project Setup title avoids the word in ja and zh-CN', async () => {
  const ja = JSON.parse(await readFile(new URL('../../../messages/ja.json', import.meta.url), 'utf8'));
  const zh = JSON.parse(await readFile(new URL('../../../messages/zh-CN.json', import.meta.url), 'utf8'));
  assert.equal(ja.project_status_title, 'プロジェクト構成');
  assert.equal(zh.project_status_title, '项目配置');
  assert.doesNotMatch(ja.project_status_title, /設定/);
  assert.doesNotMatch(zh.project_status_title, /设置/);
});

test('A pointer project shows its Store config, or a note naming the Store when the CLI cannot resolve it', async () => {
  const view = await viewSource();
  assert.match(view, /isPointerProject\(project\.value\) \? \{ storeId: project\.value\?\.pointerStoreId \?\? null \} : null/);
  assert.match(view, /getShownPlanningSubsections\(\s*planningContext,\s*lifecycleSection,\s*Boolean\(project\.value\?\.legacyProjectDoc\),\s*(\/\/[^\n]*\s*)?planningStore !== null && storeConfig === null,\s*\)/);
  // The Store config is asked only for a pointer project, on every refresh.
  assert.match(view, /createLatestAnswerLoader<PlanningRootConfigResult>\(\s*getPlanningRootConfig,/);
  assert.match(view, /const wanted = Boolean\(current && isPointerProject\(current\)\);\s*untrack\(\(\) => \(wanted \? void planningRootLoader\.load\(\) : planningRootLoader\.clear\(\)\)\);/);
  assert.match(view, /let storeConfig = \$derived\(planningStore && planningRoot\?\.status === 'ok' \? planningRoot : null\);/);
  assert.match(view, /let storeProblem = \$derived\(planningStore && planningRoot\?\.status === 'error' \? planningRoot : null\);/);
  assert.match(view, /\{storeConfig\}\s*\{storeProblem\}/);

  const sections = await planningSectionsSource;
  // The note sits in the Planning Context card; the three item cards show only without a pointer;
  // Lifecycle Actions stay, as the CLI resolves them for the project.
  const note = sections.indexOf('{#if parsedPlanningContext && planningStore}');
  // The last such block wraps the item cards; the first only shows the intro.
  const items = sections.lastIndexOf('{#if itemsContext}');
  const lifecycle = sections.indexOf("{#if parsedPlanningContext && lifecycleSection.kind !== 'hidden'}");
  assert.ok(note >= 0 && note < items && items < lifecycle);
  assert.match(sections.slice(note, items), /t\(m\.project_setup_planning_in_store, \{ storeId: planningStore\.storeId \}\)[\s\S]*t\(m\.project_setup_planning_in_store_no_id\)/);
  // With the Store's config, the note names its file; without, the CLI's reason follows the Store name.
  assert.match(sections.slice(note, items), /\{#if storeConfig\}[\s\S]*project_setup_planning_from_store, \{[\s\S]*path: storeConfig\.planningContext\.source\.path,[\s\S]*\{:else\}[\s\S]*\{#if storeProblem\}[\s\S]*\{storeProblem\.message\}/);
  // The cards show the Store's config for a pointer project, each marked as the Store's.
  assert.match(sections, /let itemsContext = \$derived\(planningStore \? \(storeConfig\?\.planningContext \?\? null\) : parsedPlanningContext\);/);
  assert.match(sections, /\{#if storeSourceLabel\}\s*<Badge variant="outline" data-item-source>\{storeSourceLabel\}<\/Badge>/);
  assert.doesNotMatch(sections.slice(items, lifecycle), /parsedPlanningContext/);
  const itemCards = sections.slice(items, lifecycle);
  for (const id of ['aiContext', 'artifactRules', 'workflowSchema']) {
    assert.match(itemCards, new RegExp(`<SurfaceCard id=\\{planningSubsectionId\\('${id}'\\)\\}`));
  }
  // The schema's not-set text sits inside the non-pointer cards.
  assert.match(itemCards, /t\(m\.project_setup_workflow_schema_unset\)/);
  assert.equal(sections.indexOf('project_setup_workflow_schema_unset'), sections.indexOf('project_setup_workflow_schema_unset', items));

  for (const locale of ['en', 'ja', 'de', 'es', 'fr', 'pt-BR', 'zh-CN']) {
    const catalog = JSON.parse(await readFile(new URL(`../../../messages/${locale}.json`, import.meta.url), 'utf8'));
    assert.match(catalog.project_setup_planning_in_store, /\{storeId\}/, `${locale} names the Store`);
    assert.ok(catalog.project_setup_planning_in_store_no_id, `${locale} has the no-id note`);
  }
});

test('Skills & Tools says which skills the project uses before its list and commands', async () => {
  const source = await readFile(new URL('../components/project-setup/SkillsAndTools.svelte', import.meta.url), 'utf8');
  assert.match(source, /<SurfaceCard id=\{PROJECT_SETUP_OUTLINE_IDS\.skillsAndTools\}/);
  assert.match(source, /\{FIXED_LABELS\.common\.skillsAndTools\}/);
  assert.match(source, /let skills = \$derived\(deriveSkillsStatus\(projectVersionStatusStore\.snapshot, activeRepositoryPath\)\);/);
  assert.match(source, /\{skillsVersionText\(skills\)\}/);
  const order = [
    't(m.settings_tools_no_integrations)',
    'data-testid="project-setup-skills-status"',
    'data-tools-group="repository"',
    't(m.settings_tools_actions_heading)',
  ].map((marker) => source.indexOf(marker));
  assert.ok(order.every((index, i) => index > 0 && (i === 0 || index > order[i - 1])), `order: ${order.join(', ')}`);
  // The mode: a badge and a sentence, machine-shared or project-specific
  assert.match(source, /mode === 'project' \? t\(m\.project_setup_skills_badge_project\) : t\(m\.project_setup_skills_badge_shared\)/);
  assert.match(source, /mode === 'project' \? t\(m\.project_setup_skills_mode_project\) : t\(m\.project_setup_skills_mode_shared\)/);
  assert.match(source, /mode === 'project' \? t\(m\.project_setup_skills_mode_project_hint\) : t\(m\.project_setup_skills_mode_shared_hint\)/);
  assert.match(source, /<IntegrationRows rows=\{toolGroups\.repository\}/);
  assert.match(source, /commandPreferencesStore\.refreshAvailability\(\)/);
});

test('Machine-shared skills point to Settings; only project files are updated here', async () => {
  const source = await readFile(new URL('../components/project-setup/SkillsAndTools.svelte', import.meta.url), 'utf8');
  // Machine-shared: a link to Settings Tools, or to Versions when they need an update
  assert.match(source, /sharedOutdated = \$derived\(mode === 'shared' && skills\.kind === 'outdated'\)/);
  assert.match(source, /\{#if mode === 'shared'\}[\s\S]*\{#if sharedOutdated\}[\s\S]*project_setup_skills_shared_outdated[\s\S]*tabStore\.openSettings\(\{ initialSection: sharedOutdated \? 'versions' : 'tools' \}\)/);
  // The project's own update: its project-specific skills, or leftover 1.x files
  assert.match(source, /if \(skills\.kind === 'legacy-cleanup' \|\| mode === 'project'\) return skillsUpdateCommand\(skills, activeRepositoryPath\);/);
  assert.equal(source.includes('project_setup_skills_update_shared'), false);
});

test('Skills & Tools explains the two kinds and the steps of each switch', async () => {
  const source = await readFile(new URL('../components/project-setup/SkillsAndTools.svelte', import.meta.url), 'utf8');
  // A closed-by-default comparison of both kinds, marking the one this project uses
  assert.match(source, /let kindsOpen = \$state\(false\)/);
  assert.match(source, /data-testid="project-setup-skills-kinds"[\s\S]*project_setup_skills_kinds_toggle[\s\S]*column\.kind === mode[\s\S]*project_setup_skills_kinds_current/);
  // Each switch command is followed by what to do after running it
  assert.match(source, /data-switch-steps="project">[\s\S]*'--scope', 'project'[\s\S]*switchSteps\(toProjectSteps\)/);
  assert.match(source, /data-switch-steps="shared">[\s\S]*'--scope', 'global'[\s\S]*switchSteps\(toSharedSteps\)/);
  assert.match(source, /toSharedSteps = \[m\.project_setup_skills_to_shared_step_1, m\.project_setup_skills_to_shared_step_2, m\.project_setup_skills_to_shared_step_3\]/);
});

test('Skills & Tools messages exist in every locale', async () => {
  for (const locale of ['en', 'ja', 'de', 'es', 'fr', 'pt-BR', 'zh-CN']) {
    const catalog = JSON.parse(await readFile(new URL(`../../../messages/${locale}.json`, import.meta.url), 'utf8'));
    for (const key of [
      'project_setup_skills_description',
      'project_setup_skills_copy_note',
      'project_setup_skills_badge_shared',
      'project_setup_skills_badge_project',
      'project_setup_skills_mode_shared',
      'project_setup_skills_mode_shared_hint',
      'project_setup_skills_mode_project',
      'project_setup_skills_mode_project_hint',
      'project_setup_skills_shared_outdated',
      'project_setup_skills_open_settings_tools',
      'project_setup_skills_open_settings_versions',
      'project_setup_skills_update_project',
      'project_setup_skills_update_legacy',
      'project_setup_skills_kinds_toggle',
      'project_setup_skills_kinds_current',
      'project_setup_skills_kinds_shared_1',
      'project_setup_skills_kinds_shared_2',
      'project_setup_skills_kinds_shared_3',
      'project_setup_skills_kinds_project_1',
      'project_setup_skills_kinds_project_2',
      'project_setup_skills_kinds_project_3',
      'project_setup_skills_to_project_step_1',
      'project_setup_skills_to_project_step_2',
      'project_setup_skills_to_shared_step_1',
      'project_setup_skills_to_shared_step_2',
      'project_setup_skills_to_shared_step_3',
    ]) {
      assert.ok(catalog[key], `${locale} has ${key}`);
    }
    assert.equal(catalog.project_setup_skills_update_shared, undefined, `${locale} drops project_setup_skills_update_shared`);
  }
});

test('Project Setup renders Skills & Tools first, then Store, then the planning context', async () => {
  const source = await viewSource();
  const skills = source.indexOf('<SkillsAndTools />');
  const store = source.indexOf('<StoreGuide ');
  const planning = source.indexOf('<PlanningContextSections');
  assert.ok(skills > 0 && skills < store && store < planning);
  // Shown for any active project, even before a config exists, since it carries `openspec init`.
  assert.match(source, /\{#if activeRegistryProject\}\s*<SkillsAndTools \/>\s*\{\/if\}\s*\{#if !activeRegistryProject\}/);
  assert.match(source, /hasSkillsAndTools: Boolean\(activeRegistryProject\)/);
});

test('The AI Context section of a project own config carries the artifact-language guidance', async () => {
  const sections = await planningSectionsSource;
  const aiContextCard = sections.slice(sections.indexOf("<SurfaceCard id={planningSubsectionId('aiContext')}"), sections.indexOf("<SurfaceCard id={planningSubsectionId('artifactRules')}"));
  assert.match(aiContextCard, /data-testid="artifact-language-hint">\s*<p>\{t\(m\.project_setup_artifact_language\)\}<\/p>\s*<p>\{t\(m\.settings_language_structural_keywords\)\}<\/p>/);
  // Only there: a pointer project's context is the Store's.
  assert.equal(sections.split('artifact-language-hint').length, 2);
});

test('Each config item is a card saying whether it is set, how to use it, and where the official docs explain it', async () => {
  const sections = await planningSectionsSource;
  const cards = [
    ['presets', 'statuses.presets', 'OPENSPEC_PRESETS_DOCS_URL', 'project_setup_presets_how'],
    ['aiContext', 'statuses.aiContext', 'OPENSPEC_CONFIG_CONTEXT_DOCS_URL', 'project_setup_ai_context_how'],
    ['artifactRules', 'statuses.artifactRules', 'OPENSPEC_CONFIG_RULES_DOCS_URL', 'project_setup_artifact_rules_how'],
    ['workflowSchema', 'statuses.workflowSchema', 'OPENSPEC_SCHEMAS_DOCS_URL', 'project_setup_workflow_schema_how'],
    ['lifecycleActions', 'statuses.lifecycleActions', 'OPENSPEC_LIFECYCLE_ACTIONS_DOCS_URL', 'project_setup_lifecycle_how'],
  ];
  for (const [id, status, docs, how] of cards) {
    const start = sections.indexOf(`<SurfaceCard id={planningSubsectionId('${id}')}`);
    assert.ok(start > 0, id);
    const card = sections.slice(start, sections.indexOf('</SurfaceCard>', start));
    assert.match(card, /\{@render itemHeader\(/, id);
    assert.ok(card.includes(status) && card.includes(docs) && card.includes(`m.${how}`), id);
  }
  // Not-set items read so in the header badge and show how to start.
  assert.match(sections, /<Badge variant=\{status\.variant\} data-item-status>\{status\.label\}<\/Badge>/);
  assert.match(sections, /if \(!set\) return \{ label: t\(m\.project_setup_status_unset\), variant: 'outline' \};/);
  assert.match(sections, /\{#snippet notSet\(message: string, how: string\)\}/);
  for (const key of ['dashboard_no_ai_context', 'dashboard_no_artifact_rules', 'dashboard_no_lifecycle_actions']) {
    assert.match(sections, new RegExp(`\\{@render notSet\\(t\\(m\\.${key}\\)`));
  }
  // The Planning Context card introduces the items and links the customize overview.
  assert.match(sections, /t\(m\.project_setup_planning_intro\)[\s\S]*docsLink\(OPENSPEC_CUSTOMIZE_DOCS_URL, t\(m\.project_setup_docs_customize\)\)/);

  for (const locale of ['en', 'ja', 'de', 'es', 'fr', 'pt-BR', 'zh-CN']) {
    const catalog = JSON.parse(await readFile(new URL(`../../../messages/${locale}.json`, import.meta.url), 'utf8'));
    for (const key of [
      'project_setup_planning_intro', 'project_setup_docs_customize', 'project_setup_docs_project_config',
      'project_setup_docs_schemas', 'project_setup_docs_lifecycle', 'project_setup_status_set',
      'project_setup_status_unset', 'project_setup_status_count', 'project_setup_status_invalid',
      'project_setup_ai_context_how', 'project_setup_artifact_rules_how', 'project_setup_workflow_schema_unset',
      'project_setup_workflow_schema_how', 'project_setup_lifecycle_how',
    ]) {
      assert.ok(catalog[key], `${locale} has ${key}`);
    }
    assert.match(catalog.project_setup_status_count, /\{count\}/, locale);
  }
});

test('The Store card names the setup type, says what it means for the team, explains Stores, and lists the team steps', async () => {
  const guide = await readFile(new URL('../components/project-setup/StoreGuide.svelte', import.meta.url), 'utf8');
  assert.match(guide, /<SurfaceCard id=\{PROJECT_SETUP_OUTLINE_IDS\.store\}[^>]*data-testid="project-setup-store">/);
  // Type badge from the pure helper; no badge when the type cannot be told.
  assert.match(guide, /let setupType = \$derived\(storeSetupType\(relationship, discoveryStatus\)\);/);
  assert.match(guide, /\{#if setupType\}\s*<Badge[^>]*data-store-setup-type=\{setupType\}>\{t\(TYPE_LABELS\[setupType\]\)\}<\/Badge>/);
  assert.match(guide, /\{#if hasReferences\}\s*<Badge[^>]*>\{t\(m\.project_setup_store_references_badge\)\}<\/Badge>/);
  // Like the other cards, the header holds a one-line summary and the docs line; the body
  // starts with the relationship lines, then the note, when a Store helps, and the steps.
  const order = ['data-testid="store-summary"', 'docsLink(OPENSPEC_STORES_WHEN_URL', '</SectionHeader>', '{@render children?.()}', 'data-testid="store-type-note"', 'data-testid="store-explanation"', 'data-testid="store-team-steps"'];
  const positions = order.map((marker) => guide.indexOf(marker));
  assert.ok(positions.every((p, i) => p > 0 && (i === 0 || p > positions[i - 1])), positions.join(','));
  // A store-only note depends on the checkout.
  assert.match(guide, /pointerStoreCheckout === 'dedicated'\s*\? t\(m\.project_setup_store_note_store_only_dedicated\)\s*: t\(m\.project_setup_store_note_store_only_shared\)/);
  assert.match(guide, /\{t\(m\.docs_intro\)\}\s*\{@render docsLink\(OPENSPEC_STORES_WHEN_URL, t\(m\.project_setup_store_docs_when\)\)\}\s*·\s*\{@render docsLink\(OPENSPEC_STORES_TYPES_URL, t\(m\.project_setup_store_docs_types\)\)\}\s*·\s*\{@render docsLink\(OPENSPEC_STORES_SETUP_URL, t\(m\.project_setup_store_docs_setup\)\)\}/);
  // Steps start closed and keep commands in English; docs links stay in the header only.
  assert.match(guide, /let stepsOpen = \$state\(false\);/);
  assert.match(guide, /command: 'openspec store setup' \}/);
  assert.match(guide, /command: 'openspec store register <path>' \}/);
  assert.equal(guide.split('{@render docsLink(').length - 1, 3);

  const keys = [
    'project_setup_store_type_repo_local', 'project_setup_store_type_store_only', 'project_setup_store_type_store',
    'project_setup_store_references_badge', 'project_setup_store_summary', 'project_setup_store_when', 'project_setup_store_most_stay',
    'project_setup_store_docs_when', 'project_setup_store_docs_types', 'project_setup_store_docs_setup', 'project_setup_store_note_repo_local',
    'project_setup_store_note_store_only_shared', 'project_setup_store_note_store_only_dedicated',
    'project_setup_store_note_store', 'project_setup_store_note_references', 'project_setup_store_steps_toggle',
    'project_setup_store_step_create', 'project_setup_store_step_join', 'project_setup_store_step_connect',
    'project_setup_store_step_references', 'project_setup_store_step_worktrees',
  ];
  for (const locale of ['en', 'ja', 'de', 'es', 'fr', 'pt-BR', 'zh-CN']) {
    const catalog = JSON.parse(await readFile(new URL(`../../../messages/${locale}.json`, import.meta.url), 'utf8'));
    for (const key of keys) {
      assert.ok(catalog[key], `${locale} has ${key}`);
      // Literal braces would be read as message placeholders.
      assert.doesNotMatch(catalog[key], /[{}]/, `${locale} ${key}`);
    }
    // Type names stay the official docs terms.
    assert.equal(catalog.project_setup_store_type_repo_local, 'repo-local');
    assert.equal(catalog.project_setup_store_type_store_only, 'store-only');
  }
});

test('Section headers keep a one-line summary; details sit in the body', async () => {
  const skills = await readFile(new URL('../components/project-setup/SkillsAndTools.svelte', import.meta.url), 'utf8');
  const header = skills.slice(skills.indexOf('<SectionHeader>'), skills.indexOf('</SectionHeader>'));
  assert.match(header, /\{t\(m\.project_setup_skills_description\)\}/);
  assert.doesNotMatch(header, /project_setup_skills_copy_note/);
  // The copy note sits with the commands it is about.
  assert.match(skills, /\{t\(m\.settings_tools_actions_heading\)\}<\/div>\s*<p[^>]*data-testid="skills-copy-note">\{t\(m\.project_setup_skills_copy_note\)\}<\/p>/);
  for (const locale of ['en', 'ja', 'de', 'es', 'fr', 'pt-BR', 'zh-CN']) {
    const catalog = JSON.parse(await readFile(new URL(`../../../messages/${locale}.json`, import.meta.url), 'utf8'));
    for (const key of ['project_setup_skills_description', 'project_setup_store_summary', 'project_setup_presets_description', 'project_setup_operations_description']) {
      // One short sentence: no second sentence in the header.
      assert.ok(catalog[key].length <= (locale === 'ja' || locale === 'zh-CN' ? 50 : 120), `${locale} ${key} is short`);
    }
  }
});

const PRESET_KEYS = [
  'dashboard_preset_problem_description',
  'project_setup_presets_description',
  'project_setup_docs_presets',
  'project_setup_docs_presets_combine',
  'project_setup_presets_default',
  'project_setup_presets_combine',
  'project_setup_presets_team',
  'project_setup_presets_unset',
  'project_setup_presets_how',
  'project_setup_presets_problem',
  'project_setup_presets_problem_named',
  'project_setup_presets_fix',
  'project_setup_status_unknown',
  'project_setup_lifecycle_from_preset',
  'project_setup_lifecycle_preset_error',
  'project_setup_workflow_schema_preset',
  'project_setup_status_from_preset',
  'project_setup_status_in_preset',
  'project_setup_ai_context_own',
  'project_setup_rules_in_preset',
  'project_setup_rules_preset_first',
];

test('The Presets card comes first among the config items and lists the linked presets, the default, and how they combine', async () => {
  const sections = await planningSectionsSource;
  const items = sections.lastIndexOf('{#if itemsContext}');
  const presets = sections.indexOf("<SurfaceCard id={planningSubsectionId('presets')}");
  const aiContext = sections.indexOf("<SurfaceCard id={planningSubsectionId('aiContext')}");
  // Hidden for a pointer project, and before AI Context.
  assert.ok(items >= 0 && items < presets && presets < aiContext);
  const card = sections.slice(presets, aiContext);

  // Header: the Presets guide and its combine section; opens config.yaml at presets:.
  assert.match(card, /OPENSPEC_PRESETS_DOCS_URL,\s*t\(m\.project_setup_docs_presets\),\s*getPlanningConfigTarget\(itemsContext, 'presets'\),\s*\[\{ href: OPENSPEC_PRESETS_COMBINE_URL, label: t\(m\.project_setup_docs_presets_combine\) \}\],/);
  assert.match(sections, /presets: presetProblems\.length > 0 \? errorStatus : setStatus\(presetLinks\.length > 0, presetNames\.length\)/);

  // Body: problems first, then each link (repo with short sha, or path) with its names and the default.
  assert.match(card, /\{#if presetProblems\.length > 0\}\s*\{@render presetProblemsCallout\(\)\}/);
  assert.match(card, /link\.kind === 'repo' \? link\.repo : link\.path/);
  assert.match(card, /link\.sha\.slice\(0, 7\)/);
  assert.match(card, /\{#each link\.use as name \(name\)\}/);
  assert.match(card, /name === defaultPreset\}[\s\S]*t\(m\.project_setup_presets_default\)/);
  assert.match(card, /t\(m\.project_setup_presets_combine\)[\s\S]*t\(m\.project_setup_presets_team\)/);
  assert.match(card, /\{@render notSet\(t\(m\.project_setup_presets_unset\), t\(m\.project_setup_presets_how\)\)\}/);

  // Each problem shows its preset (when known), the CLI's messages, and its fix.
  const callout = sections.slice(sections.indexOf('{#snippet presetProblemsCallout()}'), sections.indexOf('{/snippet}', sections.indexOf('{#snippet presetProblemsCallout()}')));
  assert.match(callout, /\{#if problem\.name\}[\s\S]*project_setup_presets_problem_named, \{ name: problem\.name \}[\s\S]*\{#each problem\.issues as issue\}[\s\S]*\{#if problem\.fix\}/);

  const view = await viewSource();
  assert.match(view, /let presetProblems = \$derived\(getPresetProblems\(lifecycleActions\)\);/);
  assert.match(view, /<PlanningContextSections\s*\{lifecycleSection\}\s*\{planningStore\}\s*\{presetProblems\}/);
});

test('Lifecycle Actions list preset actions under each preset and wait on presets that cannot load', async () => {
  const sections = await planningSectionsSource;
  const start = sections.indexOf("<SurfaceCard id={planningSubsectionId('lifecycleActions')}");
  const card = sections.slice(start, sections.indexOf('</SurfaceCard>', start));

  assert.match(card, /\{@render hookList\(lifecycleSection\.hooks\)\}\s*\{#each lifecycleSection\.presets as preset \(preset\.name\)\}[\s\S]*project_setup_lifecycle_from_preset, \{ name: preset\.name \}[\s\S]*\{@render hookList\(preset\.hooks\)\}/);
  assert.match(card, /\{:else if lifecycleSection\.kind === 'preset-error'\}[\s\S]*t\(m\.project_setup_lifecycle_preset_error\)/);
  // A pointer project has no Presets card, so its preset problems show here.
  assert.match(card, /\{#if planningStore && !itemsContext && presetProblems\.length > 0\}\s*(<!--[^>]*-->\s*)?\{@render presetProblemsCallout\(\)\}/);
  // The badge counts preset actions too, and reads "Unknown" while presets cannot load.
  assert.match(sections, /lifecycleSection\.kind === 'preset-error'\s*\? \(\{ label: t\(m\.project_setup_status_unknown\), variant: 'outline' \}/);
  assert.match(sections, /setStatus\(lifecycleSection\.kind === 'list', countLifecycleActions\(lifecycleSection\) \?\? 0\)/);
});

test('Workflow Schema names the default preset whose schema new changes use', async () => {
  const sections = await planningSectionsSource;
  const start = sections.indexOf("<SurfaceCard id={planningSubsectionId('workflowSchema')}");
  const card = sections.slice(start, sections.indexOf('</SurfaceCard>', start));
  assert.match(card, /\{#if defaultPreset\}[\s\S]*t\(m\.project_setup_workflow_schema_preset, \{ name: defaultPreset \}\)/);
});

test('Preset messages exist in every locale, keep their placeholders, and use no other braces', async () => {
  const placeholders: Record<string, string[]> = {
    project_setup_presets_problem_named: ['name'],
    project_setup_lifecycle_from_preset: ['name'],
    project_setup_workflow_schema_preset: ['name'],
    project_setup_rules_in_preset: ['name'],
    project_setup_rules_preset_first: ['name'],
  };
  for (const locale of ['en', 'ja', 'de', 'es', 'fr', 'pt-BR', 'zh-CN']) {
    const catalog = JSON.parse(await readFile(new URL(`../../../messages/${locale}.json`, import.meta.url), 'utf8'));
    for (const key of PRESET_KEYS) {
      assert.ok(catalog[key], `${locale} has ${key}`);
      const found = [...catalog[key].matchAll(/\{([^}]*)\}/g)].map((match) => match[1]);
      assert.deepEqual(found, placeholders[key] ?? [], `${locale} ${key} braces`);
    }
  }
});

test('The Dashboard shows a preset problem notice that opens the section explaining it', async () => {
  const dashboard = await readFile(new URL('./Dashboard.svelte', import.meta.url), 'utf8');
  assert.match(dashboard, /getProjectSetupNotices\(\s*project\.value,\s*lifecycleSection,\s*getPresetProblems\(lifecycleActions\),\s*isPointerProject\(project\.value\),\s*\)/);
  assert.match(dashboard, /case 'preset-problem':\s*return FIXED_LABELS\.dashboard\.presetProblem;/);
  assert.match(dashboard, /case 'preset-problem':\s*return t\(m\.dashboard_preset_problem_description\);/);
});

test('Project Setup asks for the preset context when the shown config links presets, on every refresh', async () => {
  const view = await viewSource();
  assert.match(view, /createLatestAnswerLoader<PresetContextResult>\(\s*getPresetContext,/);
  assert.match(view, /let shownConfig = \$derived\(planningStore \? \(storeConfig\?\.planningContext \?\? null\) : planningContext\);/);
  assert.match(view, /void project\.value;\s*const wanted = getPresetLinks\(shownConfig\)\.length > 0;\s*untrack\(\(\) => \(wanted \? void presetContextLoader\.load\(\) : presetContextLoader\.clear\(\)\)\);/);
  assert.match(view, /presetContext=\{presetContext\?\.status === 'ok' \? presetContext : null\}/);
});

test('Item cards show what the default preset adds', async () => {
  const sections = await planningSectionsSource;
  const card = (id: string) => {
    const start = sections.indexOf(`<SurfaceCard id={planningSubsectionId('${id}')}`);
    return sections.slice(start, sections.indexOf('</SurfaceCard>', start));
  };
  assert.match(sections, /let defaultPreset = \$derived\(presetContext\?\.preset \?\? presetNames\[0\] \?\? null\);/);
  assert.match(sections, /splitPresetContext\(presetContext\.context, itemsContext\.aiContext\)/);

  // AI Context: the preset's part first, then the project's own; "Not set" only without either.
  const ai = card('aiContext');
  assert.match(ai, /\{#if presetContextPart\}[\s\S]*project_setup_lifecycle_from_preset[\s\S]*content=\{presetContextPart\}[\s\S]*\{#if itemsContext\.aiContext\}[\s\S]*\{:else if !presetContextPart\}\s*\{@render notSet\(t\(m\.dashboard_no_ai_context\)/);
  assert.match(sections, /aiContext: !itemsContext\?\.aiContext && presetContextPart\s*\? fromPreset/);

  // Rules and schema: "In preset" instead of "Not set", and no built-in spec-driven line with a preset.
  const rules = card('artifactRules');
  assert.match(rules, /\{:else if defaultPreset\}[\s\S]*project_setup_rules_in_preset, \{ name: defaultPreset \}[\s\S]*\{:else\}\s*\{@render notSet\(t\(m\.dashboard_no_artifact_rules\)/);
  assert.match(rules, /project_setup_rules_preset_first, \{ name: defaultPreset \}/);
  assert.match(card('workflowSchema'), /\{:else if !defaultPreset\}\s*(<!--[^>]*-->\s*)?\{@render notSet\(t\(m\.project_setup_workflow_schema_unset\)/);
  assert.match(sections, /artifactRules: rulesCount === 0 && inPreset \? inPreset/);
  assert.match(sections, /workflowSchema: !itemsContext\?\.workflowSchema && inPreset\s*\? inPreset/);
});

test('Both skills switches say to commit openspec/config.yaml, where OpenSpec 2.4.1 records skillsScope', async () => {
  for (const locale of ['en', 'ja', 'de', 'es', 'fr', 'pt-BR', 'zh-CN']) {
    const catalog = JSON.parse(await readFile(new URL(`../../../messages/${locale}.json`, import.meta.url), 'utf8'));
    for (const key of ['project_setup_skills_to_project_step_2', 'project_setup_skills_to_shared_step_2']) {
      assert.match(catalog[key], /openspec\/config\.yaml/, `${locale} ${key}`);
      assert.match(catalog[key], /skillsScope: project/, `${locale} ${key}`);
    }
    assert.match(catalog.project_setup_skills_to_project_step_2, /`openspec update`/, locale);
  }
});

test('Operation Guidance sits after Artifact Rules and lists apply and archive guidance with its docs', async () => {
  const sections = await planningSectionsSource;
  const items = sections.lastIndexOf('{#if itemsContext}');
  const rules = sections.indexOf("<SurfaceCard id={planningSubsectionId('artifactRules')}");
  const start = sections.indexOf("<SurfaceCard id={planningSubsectionId('operationGuidance')}");
  const schema = sections.indexOf("<SurfaceCard id={planningSubsectionId('workflowSchema')}");
  // Hidden for a pointer project, between Artifact Rules and Workflow Schema.
  assert.ok(items >= 0 && items < rules && rules < start && start < schema);
  const card = sections.slice(start, schema);

  assert.match(card, /Signpost,\s*FIXED_LABELS\.dashboard\.operationGuidance,\s*t\(m\.project_setup_operations_description\),\s*statuses\.operationGuidance,\s*OPENSPEC_CONFIG_OPERATIONS_DOCS_URL,\s*`\$\{t\(m\.project_setup_docs_project_config\)\} › operations`,\s*getPlanningConfigTarget\(itemsContext, 'operations'\),/);
  assert.match(sections, /let operationGuidance = \$derived\(getOperationGuidance\(itemsContext\)\);/);
  assert.match(sections, /operationGuidance: operationGuidanceCount === 0 && inPreset\s*\? inPreset\s*: setStatus\(operationGuidanceCount > 0, operationGuidanceCount\),/);
  // Each operation as a badge with its lines; the preset notes; then how to start.
  assert.match(card, /\{#each operationGuidance as entry \(entry\.operation\)\}[\s\S]*\{entry\.operation\}[\s\S]*\{#each entry\.guidance as line, index \(index\)\}/);
  assert.match(card, /\{#if defaultPreset\}[\s\S]*project_setup_operations_preset_first, \{ name: defaultPreset \}/);
  assert.match(card, /\{:else if defaultPreset\}[\s\S]*project_setup_operations_in_preset, \{ name: defaultPreset \}/);
  assert.match(card, /\{@render notSet\(t\(m\.project_setup_operations_unset\), t\(m\.project_setup_operations_how\)\)\}/);

  const placeholders: Record<string, string[]> = {
    project_setup_operations_in_preset: ['name'],
    project_setup_operations_preset_first: ['name'],
  };
  for (const locale of ['en', 'ja', 'de', 'es', 'fr', 'pt-BR', 'zh-CN']) {
    const catalog = JSON.parse(await readFile(new URL(`../../../messages/${locale}.json`, import.meta.url), 'utf8'));
    for (const key of [
      'project_setup_operations_description',
      'project_setup_operations_unset',
      'project_setup_operations_how',
      'project_setup_operations_in_preset',
      'project_setup_operations_preset_first',
    ]) {
      assert.ok(catalog[key], `${locale} has ${key}`);
      const found = [...catalog[key].matchAll(/\{([^}]*)\}/g)].map((match) => match[1]);
      assert.deepEqual(found, placeholders[key] ?? [], `${locale} ${key} braces`);
    }
    // The how-to names the keys OpenSpec reads.
    assert.match(catalog.project_setup_operations_how, /apply\.guidance/, locale);
    assert.match(catalog.project_setup_operations_how, /archive\.guidance/, locale);
  }
});

test('Store config messages exist in every locale with their placeholders only', async () => {
  const placeholders: Record<string, string[]> = {
    project_setup_from_store: ['storeId'],
    project_setup_planning_from_store: ['storeId', 'path'],
  };
  for (const locale of ['en', 'ja', 'de', 'es', 'fr', 'pt-BR', 'zh-CN']) {
    const catalog = JSON.parse(await readFile(new URL(`../../../messages/${locale}.json`, import.meta.url), 'utf8'));
    for (const [key, expected] of Object.entries(placeholders)) {
      assert.ok(catalog[key], `${locale} has ${key}`);
      const found = [...catalog[key].matchAll(/\{([^}]*)\}/g)].map((match) => match[1]);
      assert.deepEqual(found, expected, `${locale} ${key} braces`);
    }
  }
});
