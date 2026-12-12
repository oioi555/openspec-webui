# Design

## Context

The Dashboard (`frontend/src/lib/views/Dashboard.svelte`, about 1260 lines) holds three project-setup blocks today:

- the Store relationship bar below the header, including the dedicated checkout lookup and its refresh on page visibility;
- the planning context card at the bottom, with seven subsections and a "Focus section" button;
- the lifecycle actions fetch that feeds the card.

Main tabs are typed in `state/tabs.svelte.ts` (`'dashboard' | 'spec' | 'change' | 'settings'`). Settings is the model to follow:

- it is a single tab (`settings:home`, path `/settings`);
- `openSettings({ initialSection })` stores the section in the viewer state with a request key, and the view scrolls to it;
- a direct load of `/settings` falls back to the Dashboard;
- `MainViewer.svelte` routes on `activeTab.type`, and `ActivityBar.svelte` highlights Settings from the active tab type rather than from the explorer preset.

Navigation labels are fixed English strings in `FIXED_LABELS` (`uiText.ts`). Section headings in the Dashboard also use them.

## Goals / Non-Goals

**Goals:**
- Move the planning context and the Store details into their own tab, by moving the existing markup and logic rather than rewriting them.
- Keep the Dashboard's Store navigation line unchanged.
- Give each block one owner, so that the Dashboard and Project Setup cannot drift apart.

**Non-Goals:**
- No new data from the CLI or the server. Presets and worktrees come in later changes.
- No change to Settings content and no retargeting of the Outline Panel's Project Setup rows (see the proposal's out-of-scope note).
- No editing of `config.yaml` from the WebUI.

## Decisions

### A Settings-like singleton tab
Add the tab type `project-setup`, with id `project-setup:home`, path `/project-setup` and name `FIXED_LABELS.common.projectSetup` (`Project Setup`). Add `tabStore.openProjectSetup({ initialSection })`, which mirrors `openSettings`, and a viewer state holding `initialSection` and `requestKey`.

As with `/settings`, a direct load of `/project-setup` falls back to the Dashboard. The tab content depends on the active project, which may not be bound yet on load, and Settings already sets the precedent.

The tab is not tied to one project. It always renders the active project, like the Dashboard, so switching projects needs no tab bookkeeping.

*Alternative:* one tab per project. This was rejected: it adds identity and cleanup rules for no gain, because only one project is active per session.

### Split the Dashboard into components the two views share
- `components/project-setup/StoreRelationshipLine.svelte`: the current Store bar, moved out of the Dashboard with its state. That state covers the relationship resolution, the dedicated checkout loader, the visibility refresh, and the open-Store actions. Its props are the project, plus a `references` mode: `collapsed` on the Dashboard as today, `expanded` in Project Setup. The Dashboard keeps rendering it in the same place.
- `components/project-setup/PlanningContextSections.svelte`: the body of the current planning context card, without the card header and the Focus button. It takes the project, the lifecycle section state, and the config-open helpers. Subsection ids stay `planningSubsectionId(...)`, so the outline helpers keep working.
- `views/ProjectSetup.svelte` composes these:
  - a header with the project name and a one-line scope note that Settings covers the WebUI and this machine;
  - a Store section, shown when the project is a Store root or has a pointer or references (a Store root gets a sentence, the others get the shared line);
  - the planning context sections.

  It registers its outline and scrolls to `initialSection` once per request key, as Settings does.

*Alternative:* render the Dashboard's markup twice. This was rejected because the two copies would drift.

### Lifecycle actions loading
The existing fetch (`getLifecycleActions()`, refetched whenever `project.value` changes, with stale answers dropped by a request counter) moves into a small core, `lifecycleActionsCore.ts`, with `createLifecycleActionsLoader(fetch, apply)` modelled on `createStoreCheckoutLoader`, so that it can be tested without Svelte. The Dashboard and Project Setup each use it. Only the active tab is mounted, so this does not double the CLI calls.

### Dashboard summary line and notices
- **Placement:** directly below the header and above the summary cards, so that problems are seen first.
- **One line with the Store:** `StoreRelationshipLine` takes an optional `lead` snippet, rendered first in its row, and then renders even without a Store relationship. The Dashboard passes the Project Setup summary as the lead, so the summary, the Store segment with its states, the Open planning Store action, and the references trigger share one card and one row. Project Setup renders the line without a lead.
  - *Alternative:* two rows in one card. This was rejected because the operator asked for one line, and the Store is part of the project setup.
- **The lead:** `Project Setup · <schema> · N lifecycle actions`, as a button that calls `openProjectSetup()`. The card holds other buttons, so the lead is the clickable part rather than the whole card, and it shows no chevron: a chevron in this UI means a collapsed section.
  - The count is left out while unknown or when the lookup is unavailable.
  - The schema comes from the parsed config. It is left out for an invalid config and for a pointer project, whose schema lives in the Store.
- **Notices:** each is a `Callout` with a link that opens Project Setup at its section.
  - Invalid config (error) opens the parse errors.
  - Migration needed (warning) and leftover legacy `project.md` (info) open the legacy project.md section.
  - Invalid lifecycle config (warning) opens Lifecycle Actions.
  - The first three reuse `getPlanningContextNotice`. The lifecycle notice derives from `getLifecycleSectionState(...).kind === 'invalid'`.
- **Removed:** the planning context card, `openDocumentation`, and the Focus section button. `DASHBOARD_OUTLINE_IDS.planningContext` and the subsection handling leave `dashboardOutlineEntries`.

### Pointer projects
A project declares `store:` when it plans in a Store, and the CLI resolves its root to the Store (`root.source: declared`). Its own config then often holds only the pointer.
- `PlanningContextSections` takes `planningStoreId` (`string | null`, or `undefined` for a project without a pointer). For a parsed config with a pointer, it replaces AI Context, Artifact Rules, and Workflow Schema with a note that these come from the named Store's config. Lifecycle Actions still render, because the CLI already resolves them for the project. Parse errors and the legacy `project.md` are the project's own and still render.
- `getShownPlanningSubsections` and `getProjectSetupSummary` take the same pointer flag, so the outline and the Dashboard agree with what renders.
- The Store section above already offers Open planning Store, so the note adds no second action.
- *Alternative:* read the Store's config through the server and show it in place. This was deferred: it needs a new endpoint and checkout resolution for dedicated pointers.

### Outline
- Add `projectSetupOutlineEntries({ hasStore, hasPlanningContext, planningSubsections })` next to `dashboardOutlineEntries`. It returns a Store entry first, when present, then the planning context entry with its shown subsections at level 2.
- `OutlinePanel.svelte` treats the new tab type like Settings: no related section, and its own header icon (`FolderCog`).
- The Store row of the Outline Panel's Project Setup section becomes a button that calls `openProjectSetup({ initialSection: PROJECT_SETUP_OUTLINE_IDS.store })`. The skills and tools rows keep pointing at Settings until their content moves.

### Activity Bar
Add a `FolderCog` control above Settings at the bottom, with the tooltip `Project Setup`. Extend `ActivityBarActiveSection` with `'project-setup'`, highlighted when `activeTab.type === 'project-setup'`, in the same way as `'settings'`. The control is always rendered, like the others. With no active project, the view shows its empty state.

### Labels and messages
- `FIXED_LABELS.common.projectSetup = 'Project Setup'`.
- New message keys in all seven locales:
  - the view's scope note;
  - the empty states for no project and no config, the latter linking the existing setup guide;
  - the summary line's lifecycle count;
  - the notice links.
- `project_status_title`: `ja` becomes `プロジェクト構成` and `zh-CN` becomes `项目配置`. Other locales already avoid their word for Settings or have no fixed-label clash.

## Risks / Trade-offs

- [Dashboard source-assertion tests (`dashboard.test.ts`, `dashboardStore.test.ts`) read `Dashboard.svelte` and will fail once markup moves] → Move each assertion to the file that now owns the markup, rather than deleting it. Add a test that the Dashboard no longer renders the planning context card.
- [Operators used to reading AI Context on the Dashboard lose it there] → The summary line is one click from the full view, and notices still surface every problem on the Dashboard.
- [Moving the Store bar into a component could change its behavior] → Move it unchanged. The existing `storeCheckoutCore` and `storeHelpers` tests keep covering the logic, and the template assertions follow the component.
- [A reload on `/project-setup` lands on the Dashboard] → This is accepted, and it matches Settings.
