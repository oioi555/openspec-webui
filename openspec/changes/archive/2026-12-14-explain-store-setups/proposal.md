## Why

Project Setup shows its Store section only when the project already has a Store relationship. Most projects have none, so operators never learn that Stores exist or when one would help. Projects that do use a Store get state lines but no word on how a team shares one: who creates it, what each teammate runs on their machine, and how a repo connects to it. The planning config items now say "Not set" and how to start; the Store section should do the same.

## What Changes

- Project Setup always shows the Store section for a project with a config file, and the outline always lists it.
- The section header names the project's setup type with the official docs terms, as a badge:
  - **repo-local**: the default, OpenSpec inside this repo;
  - **store-only**: a `store:` line sends all planning to a Store;
  - **Store**: this project is a Store itself.

  It also marks read-only `references:` when declared. When Store discovery is unavailable and the project has no `store:` line, no type is claimed.
- A short explanation says what a Store is (OpenSpec in a repository of its own, shared by several code repos) and when one helps: one plan for a feature split across repos, or one spec shared by several client repos. It also says most projects stay repo-local.
- A one-line note for the current type says what it means for the team. For example, in a store-only project each teammate clones the Store and registers it on their machine.
- A collapsed "Using a Store with your team" lists the steps from the official Stores guide:
  - create the Store (`openspec store setup`, then push it);
  - join it on each machine (`git clone`, then `openspec store register <path>`);
  - connect a repo (move its specs and changes into the Store and add the `store:` line);
  - read another Store's specs (`references:`);
  - give each Git worktree its own checkout (`checkout: dedicated`).
- The header links the official Stores guide in the same "See OpenSpec docs:" line as the other Project Setup cards.
- The existing Store lines (pointer, dedicated checkout states, references, Store root sentence) and their actions are unchanged.

## Capabilities

### New Capabilities

### Modified Capabilities
- `project-setup-view`: the Store section is always shown and explains the setup types, the team steps, and links the official guide; the "No Store relationship" scenario changes from "no section" to "repo-local with guidance".

## Impact

- `frontend/src/lib/views/ProjectSetup.svelte`: Store card always rendered when the project has a config; outline `hasStore` follows.
- New `frontend/src/lib/components/project-setup/StoreGuide.svelte`, with a small pure helper for the setup type (`frontend/src/lib/storeSetupType.ts`) and its tests.
- `frontend/src/lib/openspecDocs.ts`: anchored Stores guide URLs.
- `frontend/messages/*.json`: new messages in all seven locales.
- No server or API change. The Dashboard and Outline Panel Store rows keep showing only with a relationship.
