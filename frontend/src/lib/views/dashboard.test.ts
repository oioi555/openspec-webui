import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';

// ---------------------------------------------------------------------------
// Source-assertion tests for the Dashboard Active Changes panel surface,
// click behaviour, and CommandShortcutBar non-navigation semantics.
//
// These tests read component source at test-time and assert structural
// properties of the Dashboard.svelte and CommandShortcutBar.svelte templates.
// They do NOT mount Svelte components (no DOM/JSDOM), keeping them fast and
// stable across runtime refactors.
// ---------------------------------------------------------------------------

const dashboardSource = readFile(new URL('./Dashboard.svelte', import.meta.url), 'utf8');

// The Store line moved into its own component, shared with Project Setup.
const storeLineSource = readFile(
  new URL('../components/project-setup/StoreRelationshipLine.svelte', import.meta.url),
  'utf8',
);
const commandBarSource = readFile(
  new URL('../components/shared/CommandShortcutBar.svelte', import.meta.url),
  'utf8',
);
const surfaceCardSource = readFile(
  new URL('../components/shared/surface/surface-card.svelte', import.meta.url),
  'utf8',
);

// ---------------------------------------------------------------------------
// 1. Dashboard Active Changes panel shadow treatment
// ---------------------------------------------------------------------------

test('Dashboard Active Changes section uses SurfaceCard with shadow consistent with peer panels', async () => {
  const source = await dashboardSource;

  // SurfaceCard accepts shadow="sm" | shadow="lg" (default "lg").
  // The bug was that Active Changes used shadow="lg" while peers like
  // Recent Activity used shadow="sm". After the fix all peer dashboard
  // section SurfaceCards should share the same shadow value.
  //
  // We verify:
  //   - Active Changes SurfaceCard explicitly specifies a shadow prop
  //   - Recent Activity SurfaceCard uses the same shadow value
  //   - Planning Context SurfaceCard uses the same shadow value

  // Find all SurfaceCard usages in the dashboard to verify consistency
  const surfaceCardUsages = source.match(/<SurfaceCard[^>]*>/g) ?? [];

  assert.ok(surfaceCardUsages.length >= 2, 'Dashboard should contain at least two SurfaceCard sections');

  // Extract shadow prop values from each SurfaceCard
  const shadowValues = surfaceCardUsages.map((usage) => {
    const match = usage.match(/shadow="(\w+)"/);
    return match ? match[1] : null; // null means default (lg)
  });

  // After fix: all dashboard section SurfaceCards should use shadow="sm"
  // (or any consistent value). The key invariant is that they're ALL the same.
  const nonNullShadows = shadowValues.filter((v): v is string => v !== null);
  if (nonNullShadows.length > 0) {
    const first = nonNullShadows[0];
    for (const shadow of nonNullShadows) {
      assert.equal(
        shadow,
        first,
        `All dashboard SurfaceCard shadow values must match. Found '${first}' and '${shadow}'.`,
      );
    }
  }
});

test('Dashboard Active Changes SurfaceCard uses the softer shadow option after the fix', async () => {
  const source = await dashboardSource;
  const surfaceSource = await surfaceCardSource;

  // SurfaceCard supports 'sm' and 'lg' shadow options.
  // The shared dashboard spec says peer panels should use consistent
  // default shadow. After fix, the Active Changes panel should use
  // shadow="sm" (matching Recent Activity and other peers).
  //
  // We check that the Active Changes section explicitly passes shadow="sm"
  // by looking at the section that contains the Active Changes heading.

  // The Active Changes section is the one containing SquarePen and
  // FIXED_LABELS.dashboard.activeChanges in the header.
  // Find the SurfaceCard nearest to that content.
  const activeChangesSectionMatch = source.match(
    /<SurfaceCard[^>]*>[\s\S]*?SquarePen[\s\S]*?FIXED_LABELS\.dashboard\.activeChanges/,
  );
  assert.ok(activeChangesSectionMatch, 'Should find Active Changes SurfaceCard section');

  const activeChangesCardTag = activeChangesSectionMatch[0].match(/<SurfaceCard[^>]*>/)?.[0];
  assert.ok(activeChangesCardTag, 'Should find the opening SurfaceCard tag for Active Changes');

  // The card should explicitly set shadow="sm" after the fix
  assert.match(activeChangesCardTag, /shadow="sm"/, 'Active Changes SurfaceCard should use shadow="sm"');

  // Confirm SurfaceCard still supports both shadow options
  assert.match(surfaceSource, /sm: 'shadow-sm'/);
  assert.match(surfaceSource, /lg: 'shadow-lg'/);
});

// ---------------------------------------------------------------------------
// 2. Dashboard Active Changes summary click handler opens change via openActiveChange
// ---------------------------------------------------------------------------

test('openActiveChange function focuses the active-changes section and opens the change tab', async () => {
  const source = await dashboardSource;

  // openActiveChange should call layoutStore.focusSection('active-changes')
  // and tabStore.open with the encoded change path.
  assert.match(source, /function openActiveChange\(name: string\)/);
  assert.match(source, /layoutStore\.focusSection\('active-changes'\)/);
  assert.match(source, /tabStore\.open\(`\/changes\/\$\{encodeURIComponent\(name\)\}`\)/);
});

test('each Dashboard Active Changes item wires onclick to openActiveChange with the correct name', async () => {
  const source = await dashboardSource;

  // The sortedActiveChanges loop should produce a clickable button that
  // calls openActiveChange(change.name)
  assert.match(source, /\{#each sortedActiveChanges as change(?:, i)?\}/);

  // The primary summary button should call openActiveChange
  assert.match(
    source,
    /onclick=\{\(\) => openActiveChange\(change\.name\)\}/,
    'Active Changes row button should call openActiveChange(change.name)',
  );

  // The ItemContextMenu should also support open-in-new-tab via openActiveChange
  assert.match(
    source,
    /onOpenInNewTab: \(\) => openActiveChange\(change\.name\)/,
    'Context menu open-in-new-tab should also call openActiveChange',
  );
});

// ---------------------------------------------------------------------------
// 3. Active Changes rows use bounded solid task-card treatment
// ---------------------------------------------------------------------------

test('Active Changes rows use bounded solid task-card styling instead of hover lift', async () => {
  const source = await dashboardSource;

  assert.match(
    source,
    /<div class="flex flex-col gap-2 p-4">/,
    'Active Changes list should keep item spacing so compound Next Step rows remain legible',
  );

  // Active Changes are compound task items, so each item keeps a subtle
  // bounded surface while avoiding large-radius floating-card styling.
  const eachBlock = source.match(
    /\{#each sortedActiveChanges as change\}([\s\S]*?)\{\/each\}/,
  );
  assert.ok(eachBlock, 'Should find the sortedActiveChanges each block');
  const loopBody = eachBlock[1];

  // Find the InteractiveCard inside the loop
  const cardMatch = loopBody.match(/<InteractiveCard[^>]*>/);
  assert.ok(cardMatch, 'Should find an InteractiveCard inside the loop');

  assert.match(cardMatch[0], /radius="sm"/);
  assert.match(cardMatch[0], /bg-background\/60 shadow-none p-0/);

  // overflow-hidden must NOT be present — it clips the DropdownMenu.Content
  // which is absolutely positioned inside the card.  The dropdown needs to
  // render outside the card bounds to be usable.
  assert.doesNotMatch(
    cardMatch[0],
    /overflow-hidden/,
    'Active Change card must not have overflow-hidden — it clips the command dropdown menu',
  );

  assert.match(
    loopBody,
    /class="rounded-b-sm border-t border-border\/40 bg-secondary\/20 px-5 py-2\.5"/,
    'Next Step sub-row should use rounded-b-sm to respect card corners and a weaker internal separator',
  );

  // InteractiveCard still preserves lift for outer card-tone surfaces, while
  // inset rows use grounded border/background hover treatment.
  const interactiveSource = await readFile(
    new URL('../components/shared/surface/interactive-card.svelte', import.meta.url),
    'utf8',
  );
  assert.match(
    interactiveSource,
    /tone === 'card' && 'hover:-translate-y-0\.5 hover:border-primary\/40 hover:shadow-md'/,
    'card-tone InteractiveCard should keep the calmer outer-card hover lift',
  );
  assert.match(
    interactiveSource,
    /tone === 'inset' && 'hover:border-primary\/40'/,
    'inset InteractiveCard should use border hover instead of lift',
  );
});

// ---------------------------------------------------------------------------
// 4. Next Step row is a non-interactive container
// ---------------------------------------------------------------------------

test('Next Step command row is a plain container — no role, tabindex, or onclick', async () => {
  const source = await dashboardSource;

  const eachBlock = source.match(
    /\{#each sortedActiveChanges as change(?:, i)?\}([\s\S]*?)\{\/each\}/,
  );
  assert.ok(eachBlock, 'Should find the sortedActiveChanges each block');
  const loopBody = eachBlock[1];

  // The command row section should exist
  const commandRowSection = loopBody.match(
    /\{#if changeCommands\.length > 0\}([\s\S]*?)\{\/if\}/,
  );
  assert.ok(commandRowSection, 'Should find the changeCommands conditional block');

  const rowContent = commandRowSection[1];

  // The outermost div of the command row must NOT have onclick, role="button",
  // or tabindex — it is a plain non-interactive container.  Command chips
  // handle their own click/keyboard events and stop propagation.
  assert.doesNotMatch(
    rowContent,
    /onclick=\{[^}]*openActiveChange/,
    'Next Step row must NOT have an onclick that opens the change',
  );

  assert.doesNotMatch(
    rowContent,
    /role="button"/,
    'Next Step row must NOT have role="button"',
  );

  assert.doesNotMatch(
    rowContent,
    /tabindex="0"/,
    'Next Step row must NOT be keyboard-focusable via tabindex',
  );

  assert.doesNotMatch(
    rowContent,
    /onkeydown/,
    'Next Step row must NOT have an onkeydown handler',
  );

  // The border separator should still be present
  assert.match(
    rowContent,
    /border-t/,
    'Next Step row should retain the border-t visual separator',
  );
});

// ---------------------------------------------------------------------------
// 5. CommandShortcutBar / command chip interactions remain non-navigating
// ---------------------------------------------------------------------------

test('CommandShortcutBar does not import or call tabStore or layoutStore', async () => {
  const source = await commandBarSource;

  // CommandShortcutBar should only copy commands to clipboard.
  // It must NOT navigate (no tabStore, layoutStore imports or calls).
  assert.doesNotMatch(source, /tabStore/);
  assert.doesNotMatch(source, /layoutStore/);

  // It should use the clipboard API for copying
  assert.match(source, /navigator\.clipboard\.writeText/);
  assert.match(source, /copyText/);
});

test('command chips stop click propagation so clicking a chip does not open the change', async () => {
  const source = await dashboardSource;
  const commandSource = await commandBarSource;

  const eachBlock = source.match(
    /\{#each sortedActiveChanges as change(?:, i)?\}([\s\S]*?)\{\/each\}/,
  );
  assert.ok(eachBlock, 'Should find the sortedActiveChanges each block');
  const loopBody = eachBlock[1];

  const commandRowSection = loopBody.match(
    /\{#if changeCommands\.length > 0\}([\s\S]*?)\{\/if\}/,
  );
  assert.ok(commandRowSection, 'Should find the changeCommands conditional block');
  const rowContent = commandRowSection[1];

  // The CommandShortcutBar buttons must stop propagation so clicking a
  // command chip does not bubble up to the row container's openActiveChange
  // handler.
  assert.match(
    commandSource,
    /stopPropagation/,
    'Command chips must call stopPropagation to prevent opening the change',
  );

  assert.match(
    commandSource,
    /onclick=\{\(event\) => \{[\s\S]*event\.stopPropagation\(\);[\s\S]*copyText\(choices\[0\]\.text\);[\s\S]*\}\}/,
    'Command chip click handler should stop propagation before copying the command',
  );

  // Verify CommandShortcutBar still passes changeName for copy-to-clipboard
  assert.match(
    rowContent,
    /<CommandShortcutBar commands=\{changeCommands\} changeName=\{change\.name\} \/>/,
    'Change-level CommandShortcutBar should still pass changeName for command text building',
  );
});

test('Dashboard command row keeps the summary button and command chips as separate interaction zones', async () => {
  const source = await dashboardSource;

  const eachBlock = source.match(
    /\{#each sortedActiveChanges as change(?:, i)?\}([\s\S]*?)\{\/each\}/,
  );
  assert.ok(eachBlock, 'Should find the sortedActiveChanges each block');
  const loopBody = eachBlock[1];

  // The primary summary button should still exist and call openActiveChange
  const summaryButton = loopBody.match(
    /<button\s+type="button"\s+class="group w-full px-4 py-3 text-left"\s+onclick=\{\(\) => openActiveChange\(change\.name\)\}([\s\S]*?)<\/button>/,
  );
  assert.ok(summaryButton, 'Should find the primary summary button block within the loop');

  // CommandShortcutBar must NOT appear inside the summary button block
  assert.doesNotMatch(
    summaryButton[0],
    /CommandShortcutBar/,
    'CommandShortcutBar must not be nested inside the summary button',
  );

  // CommandShortcutBar appears after the button, inside the command row
  assert.match(
    loopBody,
    /<\/button>[\s\S]*?\{#if changeCommands\.length > 0\}[\s\S]*?border-t[\s\S]*?CommandShortcutBar/,
    'CommandShortcutBar should appear in the bordered command row after the summary button',
  );
});

test('Dashboard workspace-level CommandShortcutBar in the header does not navigate', async () => {
  const source = await dashboardSource;

  // The workspace-level command bar in the Active Changes header area
  // should also not navigate — it's just for copy-to-clipboard commands.
  assert.match(
    source,
    /<CommandShortcutBar commands=\{workspaceCommands\} \/>/,
    'Workspace-level CommandShortcutBar should not pass changeName (no navigation needed)',
  );

  // workspaceCommands are derived from getWorkspaceCommands which only
  // produces copy-command workflows, not navigation commands
  assert.match(source, /getWorkspaceCommands\(activeChanges\.value, commandPreferencesSnapshot\(\)\)/);
});

test('CommandChip component renders a button with type="button" default (not submit)', async () => {
  const chipSource = await readFile(
    new URL('../components/shared/command-chip/command-chip.svelte', import.meta.url),
    'utf8',
  );

  // CommandChip should default to type="button" so it never submits a form
  assert.match(chipSource, /type = 'button'/);
  assert.match(chipSource, /\{type\}/);
});

test('shared dense-surface primitives use restrained radii', async () => {
  const cardSource = await readFile(
    new URL('../components/ui/card/card.svelte', import.meta.url),
    'utf8',
  );
  const badgeSource = await readFile(
    new URL('../components/ui/badge/badge.svelte', import.meta.url),
    'utf8',
  );
  const iconBoxSource = await readFile(
    new URL('../components/shared/icon-box/icon-box.svelte', import.meta.url),
    'utf8',
  );
  const insetPanelSource = await readFile(
    new URL('../components/shared/surface/inset-panel.svelte', import.meta.url),
    'utf8',
  );

  assert.match(cardSource, /rounded-lg border py-6 shadow/);
  assert.equal(cardSource.includes('rounded-xl border py-6 shadow'), false);
  assert.match(badgeSource, /rounded-sm border px-2\.5 py-0\.5/);
  assert.match(iconBoxSource, /lg: 'h-9 w-9 rounded-md'/);
  assert.match(insetPanelSource, /'rounded-md border px-4 py-4'/);
});

test('Dashboard active-change items derive validation status icon using deriveValidationListIconState', async () => {
  const source = await dashboardSource;

  // The sortedActiveChanges loop should call validationStatusForActiveChange
  // which uses deriveValidationListIconState with deriveValidationTargetSummary.
  assert.match(
    source,
    /function validationStatusForActiveChange\(name: string\)/,
    'validationStatusForActiveChange helper should exist',
  );
  assert.match(
    source,
    /deriveValidationListIconState\([\s\S]*'active-change'[\s\S]*deriveValidationTargetSummary/,
    'helper must call deriveValidationListIconState with active-change kind and deriveValidationTargetSummary state',
  );

  // The icon is conditionally rendered inside the each block
  assert.match(
    source,
    /\{#if validationStatus\}\s*\n\s*<StatusIndicator state=\{validationStatus\} format="minimal" showLabel=\{false\} class="shrink-0" \/>/,
    'validationStatus icon should render as minimal StatusIndicator when non-null',
  );
});

test('Dashboard active-change validation icon appears in title row after creation badges', async () => {
  const source = await dashboardSource;
  const eachBlock = source.match(
    /\{#each sortedActiveChanges as change(?:, i)?\}([\s\S]*?)\{\/each\}/,
  );
  assert.ok(eachBlock, 'Should find the sortedActiveChanges each block');
  const loopBody = eachBlock[1];

  const titleRow = loopBody.match(
    /<div class="flex flex-wrap items-center gap-2">([\s\S]*?)\n\s*<\/div>\n\s*<div class="mt-1 flex flex-wrap items-center gap-x-3 gap-y-2 text-xs text-muted-foreground">/,
  );
  assert.ok(titleRow, 'Should find the active-change title/badge row');

  assert.match(
    titleRow[1],
    /\{change\.name\}[\s\S]*FIXED_LABELS\.dashboard\.proposal[\s\S]*FIXED_LABELS\.common\.design[\s\S]*\{#if validationStatus\}[\s\S]*<StatusIndicator state=\{validationStatus\} format="minimal" showLabel=\{false\} class="shrink-0" \/>/,
    'validation status should appear after change name, Proposal badge, and Design badge in the title row',
  );
});

// ---------------------------------------------------------------------------
// Other Files badge – dashboard card badge visibility for meaningful other
// files vs .openspec.yaml-only
// ---------------------------------------------------------------------------

test('Dashboard active-change title row places the Other N badge after Design when meaningful other files exist', async () => {
  const source = await dashboardSource;
  const eachBlock = source.match(
    /\{#each sortedActiveChanges as change(?:, i)?\}([\s\S]*?)\{\/each\}/,
  );
  assert.ok(eachBlock, 'Should find the sortedActiveChanges each block');
  const loopBody = eachBlock[1];

  // The title row renders badges in a flex-wrap gap-2 container.
  // Order: change.name → Proposal → Design → Other N → validationStatus.
  const titleRow = loopBody.match(
    /<div class="flex flex-wrap items-center gap-2">([\s\S]*?)\n\s*<\/div>/,
  );
  assert.ok(titleRow, 'title row should be a flex-wrap gap-2 container');

  const badgeZone = titleRow[1];
  assert.match(badgeZone, /\{change\.name\}/, 'change name appears first');
  assert.match(badgeZone, /FIXED_LABELS\.dashboard\.proposal/, 'Proposal badge present');
  assert.match(badgeZone, /FIXED_LABELS\.common\.design/, 'Design badge present');

  assert.match(
    badgeZone,
    /FIXED_LABELS\.common\.design[\s\S]*change\.otherFileCount > 0[\s\S]*getOtherFileCountLabel\(change\.otherFileCount\)[\s\S]*\{#if validationStatus\}/,
    'Other badge should appear after Design and before validation status',
  );
});

test('Dashboard only renders the Other N badge when otherFileCount is greater than zero', async () => {
  const source = await dashboardSource;
  const eachBlock = source.match(
    /\{#each sortedActiveChanges as change(?:, i)?\}([\s\S]*?)\{\/each\}/,
  );
  assert.ok(eachBlock, 'Should find the sortedActiveChanges each block');
  const loopBody = eachBlock[1];

  assert.match(
    loopBody,
    /otherFileCount/,
    'otherFileCount should drive dashboard badge visibility',
  );
  assert.match(
    loopBody,
    /\{#if change\.otherFileCount > 0\}\s*\n\s*<Badge variant="outline">\{getOtherFileCountLabel\(change\.otherFileCount\)\}<\/Badge>\s*\n\s*\{\/if\}/,
    'Other badge should be conditionally hidden for .openspec.yaml-only changes',
  );
});

test('Dashboard active-change rows do not render trailing arrow icons', async () => {
  const source = await dashboardSource;
  const eachBlock = source.match(
    /\{#each sortedActiveChanges as change(?:, i)?\}([\s\S]*?)\{\/each\}/,
  );
  assert.ok(eachBlock, 'Should find the sortedActiveChanges each block');

  assert.doesNotMatch(
    eachBlock[1],
    /<ArrowRight\b/,
    'Active Changes rows should not render a trailing ArrowRight icon',
  );
});

test('Dashboard active-change progress area is right-aligned after arrow removal', async () => {
  const source = await dashboardSource;
  const eachBlock = source.match(
    /\{#each sortedActiveChanges as change(?:, i)?\}([\s\S]*?)\{\/each\}/,
  );
  assert.ok(eachBlock, 'Should find the sortedActiveChanges each block');
  const loopBody = eachBlock[1];

  assert.match(
    loopBody,
    /<div class="flex min-w-45 shrink-0 items-center justify-end">\s*\n\s*<div class="w-36 min-w-0 shrink-0">/,
    'Active Changes progress area should right-align the fixed-width progress bar without reserving arrow space',
  );
});

test('Dashboard recent activity derives compact validation status for active changes and specs only', async () => {
  const source = await dashboardSource;

  assert.match(
    source,
    /function validationStatusForRecentActivity\(item: RecentActivityItem\)/,
    'validationStatusForRecentActivity helper should exist',
  );
  assert.match(
    source,
    /if \(item\.kind === 'active-change'\)[\s\S]*deriveValidationListIconState\([\s\S]*'active-change'[\s\S]*deriveValidationTargetSummary\(validationStore, \{ type: 'change', name: item\.name \}\)\.state/,
    'recent active changes should use active-change validation list semantics',
  );
  assert.match(
    source,
    /if \(item\.kind === 'spec'\)[\s\S]*deriveValidationListIconState\([\s\S]*'spec'[\s\S]*deriveValidationTargetSummary\(validationStore, \{ type: 'spec', name: item\.name \}\)\.state/,
    'recent specs should use spec validation list semantics',
  );
  assert.match(
    source,
    /return null;/,
    'recent archived changes and other non-targets should not produce validation status',
  );
});

test('Dashboard recent activity rows render right-aligned status indicators instead of arrows', async () => {
  const source = await dashboardSource;
  const eachBlock = source.match(
    /\{#each sortedRecentActivity as item\}([\s\S]*?)\{\/each\}/,
  );
  assert.ok(eachBlock, 'Should find the sortedRecentActivity each block');
  const loopBody = eachBlock[1];

  assert.match(
    loopBody,
    /\{const validationStatus = \$derived\(validationStatusForRecentActivity\(item\)\)\}/,
    'recent activity loop should derive a compact validation status per item',
  );
  assert.match(
    loopBody,
    /\{#if validationStatus\}\s*\n\s*<StatusIndicator state=\{validationStatus\} format="minimal" showLabel=\{false\} class="ml-auto shrink-0" \/>/,
    'recent activity should right-align compact status where the trailing arrow used to be',
  );
  assert.doesNotMatch(
    loopBody,
    /<ArrowRight\b/,
    'Recent Activity rows should not render a trailing ArrowRight icon',
  );
});

test('Dashboard recent activity rows remain clickable and expose context-menu open actions without arrows', async () => {
  const source = await dashboardSource;
  const eachBlock = source.match(
    /\{#each sortedRecentActivity as item\}([\s\S]*?)\{\/each\}/,
  );
  assert.ok(eachBlock, 'Should find the sortedRecentActivity each block');
  const loopBody = eachBlock[1];

  assert.match(
    loopBody,
    /onclick=\{item\.open\}/,
    'Recent Activity row button should remain clickable',
  );
  assert.match(
    loopBody,
    /onOpenInNewTab: item\.open/,
    'Recent Activity context menu should retain open-in-new-tab behavior',
  );
  assert.doesNotMatch(
    loopBody,
    /<ArrowRight\b/,
    'Recent Activity click affordance should not depend on a trailing arrow',
  );
});

test('Dashboard recent activity items use restrained tiles without floating-card shadow', async () => {
  const source = await dashboardSource;
  const eachBlock = source.match(
    /\{#each sortedRecentActivity as item\}([\s\S]*?)\{\/each\}/,
  );
  assert.ok(eachBlock, 'Should find the sortedRecentActivity each block');
  const loopBody = eachBlock[1];

  const cardMatch = loopBody.match(/<InteractiveCard[^>]*>/);
  assert.ok(cardMatch, 'Should find an InteractiveCard inside the recent activity loop');
  assert.match(cardMatch[0], /radius="sm"/);
  assert.match(cardMatch[0], /shadow-none/);
});

test('Dashboard fetches lifecycle actions on load and on every project refresh, ignoring stale responses', async () => {
  const source = await dashboardSource;

  // Stale answers are dropped by the loader (see lifecycleActionsCore.test.ts).
  assert.match(source, /createLifecycleActionsLoader\(getLifecycleActions, \(result\) => \{\s*lifecycleActions = result;/);
  assert.match(source, /const current = project\.value;\s*untrack\(\(\) => \(current \? void lifecycleLoader\.load\(\) : lifecycleLoader\.clear\(\)\)\);/);
  assert.match(source, /let lifecycleSection = \$derived\(getLifecycleSectionState\(lifecycleActions\)\);/);
});

test('Dashboard cards carry outline ids and publish the outline', async () => {
  const source = await dashboardSource;
  assert.match(source, /<SurfaceCard id=\{DASHBOARD_OUTLINE_IDS\.activeChanges\}/);
  assert.match(source, /<SurfaceCard id=\{DASHBOARD_OUTLINE_IDS\.recentActivity\}/);
  // The planning context card moved to Project Setup.
  assert.doesNotMatch(source, /DASHBOARD_OUTLINE_IDS\.planningContext|<PlanningContextSections|openDocumentation|FIXED_LABELS\.dashboard\.focusSection/);
  assert.match(source, /outlineStore\.publish\(dashboardTabId/);
});

test('Dashboard header button opens the Projects panel and the outline shows Project Status', async () => {
  const source = await dashboardSource;

  assert.match(source, /aria-label=\{t\(m\.projects_panel_open\)\}/);
  assert.match(source, /onclick=\{\(\) => layoutStore\.setActivityPreset\('projects'\)\}\s*>\s*<Folders class="h-4 w-4" \/>/);
  assert.match(source, /related: \{ kind: 'project-status' \}/);
  assert.doesNotMatch(source, /projectListEntries|openProjectSelector|FolderPen/);
});

// ---------------------------------------------------------------------------
// Dedicated store checkouts (OpenSpec 2.4.0+)
// ---------------------------------------------------------------------------

test('Dashboard asks for the store checkout only for dedicated or invalid declarations', async () => {
  const source = await storeLineSource;

  // The endpoint is reached only through the loader...
  assert.equal(source.match(/getStoreCheckout\b/g)?.length, 2, 'imported once and passed to the loader once');
  assert.match(source, /createStoreCheckoutLoader\(getStoreCheckout,/);
  // ...and every load is gated on the checkout mode, so shared pointers never ask.
  const loads = source.match(/storeCheckoutLoader\.load\(/g) ?? [];
  const gatedLoads = source.match(/needsStoreCheckout\(pointerStoreCheckout\)\)\s*\{\s*(?:untrack\(\(\) => )?(?:void )?storeCheckoutLoader\.load\(/g) ?? [];
  assert.equal(loads.length, 2);
  assert.equal(gatedLoads.length, loads.length);
});

test('Dashboard reloads the store checkout on refresh, project switch, and page visibility', async () => {
  const source = await storeLineSource;

  assert.match(source, /void project\.value;\s*const projectId = storeCheckoutProjectId;/);
  assert.match(source, /document\.addEventListener\('visibilitychange', onVisibilityChange\)/);
  assert.match(source, /return \(\) => document\.removeEventListener\('visibilitychange', onVisibilityChange\)/);
  assert.match(source, /storeCheckoutLoader\.clear\(\)/);
});

test('Dashboard Store line renders every dedicated checkout state', async () => {
  const source = await storeLineSource;

  assert.match(source, /\{#if dedicatedStoreLine\}/);
  assert.match(source, /dedicatedStoreLine\.kind === 'bound'[\s\S]*m\.dashboard_store_dedicated_badge[\s\S]*dedicatedStoreLine\.path[\s\S]*onclick=\{handleOpenPlanningStore\}/);
  for (const message of [
    'dashboard_store_checkout_checking',
    'dashboard_store_checkout_unbound',
    'dashboard_store_checkout_broken',
    'dashboard_store_checkout_error',
    'dashboard_store_checkout_unavailable',
    'dashboard_store_checkout_unavailable_no_id',
    'dashboard_store_checkout_unbound_hint',
    'dashboard_store_checkout_broken_hint',
  ]) {
    assert.match(source, new RegExp(`m\\.${message}\\b`), message);
  }
  assert.match(source, /data-testid="store-checkout-cli-message">\{dedicatedStoreLine\.message\}/);
  assert.match(source, /<code[^>]*>openspec store unbind<\/code>/);
  assert.match(source, /<code[^>]*>openspec store bind &lt;path&gt;<\/code>/);
});

test('Dashboard Store line offers no bind, unbind, or checkout action', async () => {
  const source = await storeLineSource;
  const start = source.indexOf('{#if dedicatedStoreLine}');
  const end = source.indexOf('{:else if storeRelationship?.pointerStoreId}');
  assert.ok(start > 0 && end > start);
  const segment = source.slice(start, end);

  // The only action is opening the bound checkout.
  assert.equal(segment.match(/onclick=/g)?.length, 1);
  assert.match(segment, /onclick=\{handleOpenPlanningStore\}/);
  assert.doesNotMatch(segment, /\.fix\b/);
  assert.doesNotMatch(source, /store\/bind|store-checkout\/(?:bind|unbind)|method: 'POST'[^\n]*store-checkout/);
});

test('Dashboard opens the planning Store through the resolved target, not the Store id alone', async () => {
  const source = await storeLineSource;

  assert.match(source, /const target = resolvePlanningStoreTarget\(\s*\{ id: rel\.pointerStoreId, checkout: rel\.pointerStoreCheckout \},\s*dedicatedStoreLine,/);
  assert.match(source, /projectStore\.addProject\(target\.path\)/);
  assert.match(source, /storeRelationship\.pointerStoreCheckout !== 'shared'\) return null;/);
});

test('Dashboard shows the Project Setup summary and the Store navigation in one line', async () => {
  const source = await dashboardSource;
  const line = source.indexOf('<StoreRelationshipLine references="collapsed" lead={projectSetupLead} />');
  const summaryCards = source.indexOf('<!-- Summary Cards -->');
  // One card, directly below the header and above the summary cards; no second Store line.
  assert.ok(line > source.indexOf('</h1>') && line < summaryCards);
  assert.equal(source.match(/<StoreRelationshipLine/g)?.length, 1);
  assert.doesNotMatch(source, /<InteractiveCard[^>]*>\s*<button[^>]*dashboard-project-setup-summary/);
  // The lead is the part that opens Project Setup.
  assert.match(source, /\{#snippet projectSetupLead\(\)\}[\s\S]*data-testid="dashboard-project-setup-summary"[\s\S]*onclick=\{\(\) => tabStore\.openProjectSetup\(\)\}[\s\S]*\{\/snippet\}/);
  assert.match(source, /\{FIXED_LABELS\.common\.projectSetup\}/);
  // It opens another tab, so it shows no chevron (a chevron means a collapsed section here).
  const lead = source.slice(source.indexOf('{#snippet projectSetupLead()}'), source.indexOf('{/snippet}'));
  assert.doesNotMatch(lead, /Chevron/);
  // Unknown parts are left out, and a pointer project's schema is the Store's.
  assert.match(source, /getProjectSetupSummary\(project\.value, lifecycleSection, isPointerProject\(project\.value\)\)/);
  assert.match(source, /\{#if projectSetupSummary\.schema\}/);
  assert.match(source, /\{#if projectSetupSummary\.lifecycleActionCount !== null\}/);
  assert.match(source, /t\(m\.dashboard_setup_lifecycle_count, \{ count: projectSetupSummary\.lifecycleActionCount \}\)/);
});

test('Store line renders an optional lead first in its row, even without a Store relationship', async () => {
  const source = await storeLineSource;
  assert.match(source, /lead\?: Snippet;/);
  assert.match(source, /\{#if lead \|\| hasStoreContent\}/);
  assert.match(source, /<div class="flex flex-wrap items-center gap-3 px-4 py-3">\s*\{#if lead\}\s*\{@render lead\(\)\}/);
  // A divider separates the lead from Store content only when both are shown.
  assert.match(source, /\{@render lead\(\)\}\s*\{#if hasStoreContent\}\s*<span class="h-5 w-px shrink-0 bg-border" aria-hidden="true"><\/span>/);
  // Project Setup renders the line without a lead.
  const view = await readFile(new URL('./ProjectSetup.svelte', import.meta.url), 'utf8');
  assert.match(view, /<StoreRelationshipLine references="expanded" \/>/);
});

test('Dashboard shows each project setup problem as a notice that opens its Project Setup section', async () => {
  const source = await dashboardSource;
  assert.match(source, /let projectSetupNotices = \$derived\(\s*getProjectSetupNotices\(\s*project\.value,\s*lifecycleSection,/);
  assert.match(source, /\{#each projectSetupNotices as notice \(notice\.kind\)\}\s*<Callout variant=\{notice\.variant\}/);
  assert.match(source, /onclick=\{\(\) => tabStore\.openProjectSetup\(\{ initialSection: notice\.section \}\)\}/);
  for (const kind of ['invalid-config', 'migration-needed', 'legacy-present', 'lifecycle-invalid', 'preset-problem']) {
    assert.match(source, new RegExp(`case '${kind}':`));
  }
  assert.match(source, /return FIXED_LABELS\.dashboard\.invalidLifecycleConfig;/);
  assert.match(source, /return t\(m\.dashboard_setup_invalid_config\);/);
});

test('Dashboard summary and notice messages exist in every locale', async () => {
  for (const locale of ['en', 'ja', 'de', 'es', 'fr', 'pt-BR', 'zh-CN']) {
    const catalog = JSON.parse(await readFile(new URL(`../../../messages/${locale}.json`, import.meta.url), 'utf8'));
    for (const key of ['dashboard_setup_lifecycle_count', 'dashboard_setup_open', 'dashboard_setup_invalid_config']) {
      assert.ok(catalog[key], `${locale} has ${key}`);
    }
    assert.match(catalog.dashboard_setup_lifecycle_count, /\{count\}/);
  }
});

test('Recent Activity places items by day and shows the archive date of archived changes', async () => {
  const source = await dashboardSource;
  assert.match(source, /const position = activityPosition\(source\);/);
  assert.match(source, /dateLabel: formatChangeDate\(source\)/);
  assert.match(source, /\[\.\.\.activeItems, \.\.\.archivedItems, \.\.\.specItems\]\.sort\(compareActivity\)\.slice\(0, 12\)/);
  const eachBlock = source.match(/\{#each sortedRecentActivity as item\}([\s\S]*?)\{\/each\}/);
  assert.ok(eachBlock);
  assert.match(eachBlock[1], /\{item\.dateLabel\}/);
});
