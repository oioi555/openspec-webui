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

  assert.match(source, /\{#if lifecycleSection\.kind !== 'hidden'\}/);
  assert.match(source, /\{#if lifecycleSection\.kind === 'invalid'\}[\s\S]*\{#each lifecycleSection\.issues as issue\}/);
  assert.match(source, /\{:else if lifecycleSection\.kind === 'list'\}[\s\S]*\{#each lifecycleSection\.hooks as hookEntry/);
  assert.match(source, /\{action\.title\}[\s\S]*\{action\.mode\}[\s\S]*\{#if action\.description\}[\s\S]*\{action\.instructions\}/);
  assert.match(source, /t\(m\.dashboard_no_lifecycle_actions\)/);
});

test('Planning context sections open config.yaml at their key line', async () => {
  const source = await planningSectionsSource;

  for (const key of ['context', 'rules', 'schema']) {
    assert.match(source, new RegExp(`openConfigAt\\(getPlanningConfigTarget\\(parsedPlanningContext, '${key}'\\)\\)`));
  }
  assert.match(source, /openConfigAt\(lifecycleSection\.target\)/);
  assert.match(source, /openConfigAt\(getPlanningConfigTarget\(invalidPlanningContext, null\)\)/);
  assert.match(source, /openLocalFile\(target\.path, target\.line\)/);
  assert.match(source, /title=\{openConfigLabel\}/);
});

test('Project Setup Store section: a sentence for a Store root, the shared line for a pointer or references, nothing otherwise', async () => {
  const source = await viewSource();
  assert.match(source, /resolveActiveStoreRelationship\(project\.value, activeRegistryProject\?\.path \?\? null, storeDiscoveryStore\.stores\)/);
  // The section exists only with a relationship.
  assert.match(source, /\{#if storeRelationship\}\s*<SurfaceCard id=\{PROJECT_SETUP_OUTLINE_IDS\.store\}/);
  assert.match(source, /\{#if storeRelationship\.isStoreRoot\}\s*<p[^>]*>\{t\(m\.project_setup_store_root\)\}<\/p>/);
  // A pointer of any checkout, or references, get the same line as the Dashboard, references expanded.
  assert.match(source, /storeRelationship\.pointerStoreCheckout !== null \|\| storeRelationship\.referenceStoreIds\.length > 0/);
  assert.match(source, /\{#if hasStoreLine\}\s*<StoreRelationshipLine references="expanded" \/>/);
  const dashboard = await readFile(new URL('./Dashboard.svelte', import.meta.url), 'utf8');
  assert.match(dashboard, /<StoreRelationshipLine references="collapsed" lead=\{projectSetupLead\} \/>/);
});

test('Project Setup shows the planning context with lifecycle actions refreshed on every project refresh', async () => {
  const source = await viewSource();
  assert.match(source, /\{#if planningContext\}\s*<SurfaceCard id=\{PROJECT_SETUP_OUTLINE_IDS\.planningContext\}/);
  assert.match(source, /\{FIXED_LABELS\.dashboard\.planningContext\}/);
  assert.match(source, /<PlanningContextSections \{lifecycleSection\} \{planningStore\} \/>/);
  assert.match(source, /createLifecycleActionsLoader\(getLifecycleActions,/);
  assert.match(source, /const current = project\.value;\s*untrack\(\(\) => \(current \? void lifecycleLoader\.load\(\) : lifecycleLoader\.clear\(\)\)\);/);
  // The planning context body keeps its notices, config path, and every subsection.
  const sections = await planningSectionsSource;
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

test('A pointer project shows a note naming its Store instead of its own AI Context, Artifact Rules, and Workflow Schema', async () => {
  const view = await viewSource();
  assert.match(view, /isPointerProject\(project\.value\) \? \{ storeId: project\.value\?\.pointerStoreId \?\? null \} : null/);
  assert.match(view, /getShownPlanningSubsections\(\s*planningContext,\s*lifecycleSection,\s*Boolean\(project\.value\?\.legacyProjectDoc\),\s*planningStore !== null,\s*\)/);

  const sections = await planningSectionsSource;
  const parsedBranch = sections.slice(sections.indexOf('{#if parsedPlanningContext}'), sections.indexOf('{:else if invalidPlanningContext}'));
  // The note replaces the three sections; Lifecycle Actions stay, as the CLI resolves them for the project.
  const note = parsedBranch.indexOf('{#if planningStore}');
  const aiContext = parsedBranch.indexOf("planningSubsectionId('aiContext')");
  const lifecycle = parsedBranch.indexOf("{#if lifecycleSection.kind !== 'hidden'}");
  assert.ok(note >= 0 && note < aiContext && aiContext < lifecycle);
  assert.match(parsedBranch, /\{#if planningStore\}[\s\S]*t\(m\.project_setup_planning_in_store, \{ storeId: planningStore\.storeId \}\)[\s\S]*t\(m\.project_setup_planning_in_store_no_id\)[\s\S]*\{:else\}\s*<section id=\{planningSubsectionId\('aiContext'\)\}/);
  // The schema section and its fallback sit inside the non-pointer branch.
  const elseBranch = parsedBranch.slice(parsedBranch.indexOf('{:else}'), lifecycle);
  assert.match(elseBranch, /getWorkflowSchemaFallbackLabel\(\)/);

  for (const locale of ['en', 'ja', 'de', 'es', 'fr', 'pt-BR', 'zh-CN']) {
    const catalog = JSON.parse(await readFile(new URL(`../../../messages/${locale}.json`, import.meta.url), 'utf8'));
    assert.match(catalog.project_setup_planning_in_store, /\{storeId\}/, `${locale} names the Store`);
    assert.ok(catalog.project_setup_planning_in_store_no_id, `${locale} has the no-id note`);
  }
});
