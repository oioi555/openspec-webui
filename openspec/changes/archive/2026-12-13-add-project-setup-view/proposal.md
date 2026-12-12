# Proposal

## Why

Each OpenSpec release adds project-level setup (Store pointers, dedicated checkouts, lifecycle actions, and soon presets), and all of it has landed on the Dashboard. The Dashboard now mixes the work in progress, which the operator checks every time, with the project's configuration, which rarely changes. Project setup also has no place of its own, so it is easy to confuse with Settings, which holds WebUI and machine-wide preferences.

## What Changes

- Add a **Project Setup** view: a main tab for the active project's own setup, opened from a new Activity Bar control placed above Settings. It is read-only: it explains what `openspec/config.yaml` and the project declare, and opens the config in the editor for changes. Its label is the fixed English `Project Setup`, like `Settings` and `Dashboard`.
- Move the OpenSpec Planning Context card off the Dashboard into Project Setup, with all its sections: AI Context, Artifact Rules, Workflow Schema, Lifecycle Actions, Parse Errors, Raw config.yaml, and Legacy project.md.
- Show the Store relationship in Project Setup as well: Store root, pointer (shared or dedicated, with the bound checkout), and references.
- Reduce the Dashboard's share to a summary: a single Project Setup line naming the workflow schema and the number of lifecycle actions, plus the existing config problems (invalid config, migration needed, legacy project.md, invalid lifecycle config). Choosing the line or a problem opens Project Setup at the matching section.
- Fold the Dashboard's Store navigation into that same line, keeping its states and the action that opens the planning Store, so that a Store project gets one line instead of two.
- Stop presenting a pointer project's own config as its planning context. A project with `store:` plans in the Store, so its own config usually holds nothing but the pointer, and the Dashboard showed "No schema configured" for it. The summary leaves the schema out, and Project Setup says that the AI context, artifact rules, and workflow schema come from the Store.
- Make the Store row of the Outline Panel's Project Setup section open Project Setup at its Store section; today it is not clickable.
- The Dashboard outline no longer lists planning context subsections; the Project Setup tab supplies its own outline.
- The Japanese and Chinese titles of the Outline Panel's Project Setup section stop using the word for "settings", so that only Settings is called settings.

Out of scope, for a later change: moving the project-scoped parts of Settings (the repository's own skills, the artifact language guidance) into Project Setup and pointing the Outline Panel's skills and tools rows there with them; and reading a Store's config to show it inside the pointer project's Project Setup.

## Capabilities

### New Capabilities
- `project-setup-view`: the Project Setup main tab, what it shows for the active project, and the Dashboard summary that leads to it.

### Modified Capabilities
- `planning-context`: the planning context and its lifecycle actions render in Project Setup instead of on the Dashboard.
- `activity-bar`: a Project Setup control joins the bar above Settings, with its tooltip.
- `outline-panel`: the Dashboard outline drops planning context subsections; the Project Setup tab supplies its own outline and shows no related section; the Project Setup section's Store row opens Project Setup.

## Impact

- Frontend: a new view component and tab type (`project-setup`), tab store support for opening it, Activity Bar and its controller, Main Viewer routing, Outline Panel entries, and the Dashboard (planning context card removed, summary line added). The planning context markup moves rather than being rewritten.
- Messages: new keys for the summary line and the view's header in all seven locales, plus the retitled Outline section in `ja` and `zh-CN`.
- Server and API: no change. The view uses the project data, lifecycle actions, Store discovery, and Store checkout endpoints that the Dashboard already uses.
