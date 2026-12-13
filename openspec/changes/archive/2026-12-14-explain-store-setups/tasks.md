# Tasks

## 1. Setup type and docs links

- [x] 1.1 Add `frontend/src/lib/storeSetupType.ts` with `storeSetupType(relationship, discoveryStatus)` returning `store`, `store-only`, `repo-local`, or `null` (Store root first; any `store:` declaration incl. invalid → store-only; discovery unavailable without a pointer → null). Verify with a `node --test` file covering each branch.
- [x] 1.2 Add anchored Stores guide URLs to `openspecDocs.ts`: `#when-you-need-one`, `#types-of-setups`, `#set-up-a-store`. Include them in `OPENSPEC_DOCS_URLS`. Verify with `openspecDocs.test.ts`.

## 2. Store guide in Project Setup

- [x] 2.1 Add messages in all seven locales:
  - the explanation lines;
  - the type notes (repo-local, store-only shared, store-only dedicated, Store, references);
  - the collapsible title;
  - the five steps;
  - the docs link labels.

  Type names stay `repo-local` / `store-only` / `Store`. Verify with a locale test that every key exists in each locale.
- [x] 2.2 Add `StoreGuide.svelte` with these parts:
  - a header with the type badge, the references badge, the explanation, and the "See OpenSpec docs:" line (`#when-you-need-one`, `#types-of-setups`, `#set-up-a-store`), like the other cards;
  - the type note;
  - a collapsible team-steps list, closed by default, using `CopyCommandBlock` for `openspec store setup` and `openspec store register <path>`.

  Verify with a source test.
- [x] 2.3 In `ProjectSetup.svelte`, render the Store card whenever the project has a config. Put the existing Store root sentence and `StoreRelationshipLine` between the guide's header and its steps. Set the outline's `hasStore` to follow. Verify with updated `projectSetup.test.ts` assertions; an outline test confirms a repo-local project lists Store.

- [x] 2.4 Keep section headers to one short sentence: the Store header gets a summary and the body gets when a Store helps; Skills & Tools' header loses the copy note, which moves under its setup-changes heading. Verify with a source test that bounds the header message length in every locale.

## 3. Verification

- [x] 3.1 Run `npm test` and `npm run typecheck` (from the repo root) and `openspec validate --all --strict`; all pass.

## Workflow follow-up

- Ask the operator to check the Store section in the browser for a repo-local project and a Store project (vite --watch is running; do not run `npm run build`).
- Archive the change and commit it together after the operator approves.
