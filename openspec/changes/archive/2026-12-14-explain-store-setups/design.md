# Design

## Context

`ProjectSetup.svelte` renders the Store card only when `resolveActiveStoreRelationship` returns a relationship. That means a Store root (`isStoreRoot`, known only from Store discovery), a `store:` pointer (`pointerStoreId` / `pointerStoreCheckout`: `shared`, `dedicated`, or `invalid`), or `references:`. The outline's `hasStore` follows the same rule. Inside the card, `StoreRelationshipLine` already handles every relationship state and its actions; the Store root gets one sentence. Store discovery (`storeDiscoveryStore.status`) can be `stores`, `empty`, or `unavailable`.

The official Stores guide (openspec.dev/docs/stores) names three setups (repo-local, store-only, store-optional) and documents the team flow:
1. One person runs `openspec store setup`, adds a remote, and pushes.
2. Each teammate clones the Store and runs `openspec store register <path>` once per machine.
3. A repo connects with a `store:` line after moving its specs and changes into the Store.
4. `references:` reads another Store's specs, from the registered checkout.
5. `store: { id, checkout: dedicated }` gives each worktree its own checkout.

The anchors linked below were checked on the live page:
- `#when-you-need-one`
- `#set-up-a-store`
- `#types-of-setups`

## Goals / Non-Goals

**Goals:**
- An operator with a repo-local project learns that Stores exist, when they help, and how a team starts one.
- An operator with a Store project sees which setup they have and what each teammate must do.

**Non-Goals:**
- Running any Store command, or writing config. Project Setup stays read-only.
- Detecting store-optional. It means a repo-local project that sometimes passes `--store`, which leaves no trace in the project. The help text names it instead.
- Showing a pointer project's Store config (still deferred).
- Changing the Dashboard or the Outline Panel Store rows. They stay relationship-only, because the Dashboard is a summary.

## Decisions

### Setup type helper
`storeSetupType(relationship, discoveryStatus)` in `frontend/src/lib/storeSetupType.ts` returns `'store' | 'store-only' | 'repo-local' | null`, checked in this order:
1. A Store root returns `store`.
2. Any `store:` declaration, including an invalid one, returns `store-only`. The config says so, and the existing line reports the error.
3. Discovery `unavailable` returns `null`. A Store root cannot be told apart from a repo-local project then.
4. Anything else returns `repo-local`.

`hasReferences` is read separately from `referenceStoreIds`. The helper is pure, so `node --test` covers it.

### `StoreGuide.svelte`
`StoreGuide.svelte` renders the header and the guidance. `ProjectSetup.svelte` keeps the card and puts the existing relationship content (the Store root sentence and `StoreRelationshipLine`) between the guide's header and its collapsible:
- **Header**: the Store icon and title, the type badge (outline variant, using the docs term), and a "References" badge when references are declared.
- **Header**: a one-sentence summary of what a Store is, then the "See OpenSpec docs:" line linking `#when-you-need-one`, `#types-of-setups`, and `#set-up-a-store`. This matches the other Project Setup cards.
  - A first draft put the links in the body, one per step, which made the Store card look unlike the others.
  - A second draft put the whole explanation in the header, which was too long for it.
  - Headers now hold one short sentence. The details (when a Store helps, that most projects stay repo-local) sit in the body, after the type note.
- **Skills & Tools header**: for the same reason, its description shrinks to one sentence. The note that copying a command never runs it moves under the "Setup changes" heading, next to the commands it is about.
- **Type note**: one line for the shown type. A store-only note varies by checkout:
  - `shared`: each teammate clones the Store and runs `openspec store register` on their machine.
  - `dedicated`: the agent sets up a checkout per worktree or clone, and you still commit and push the Store yourself.

  The Store root note: commit and push it to share; teammates clone it and register it once per machine. The repo-local note: specs and changes live in this repo and travel with the code. A references note is added when references are declared: they are read from the checkout registered on each machine, so teammates register those Stores too.
- **Collapsible "Using a Store with your team"**, closed by default. It has five numbered steps. Each step has a sentence, and an optional copyable command (`CopyCommandBlock`) for `openspec store setup` and `openspec store register <path>`. The `<path>` placeholder stays literal, as other commands do. The config keys `store:`, `references:`, and `checkout: dedicated` appear in the text, not as commands, because they are edits, not commands.

### Card always shown, outline follows
The Store card renders whenever `project.value` exists (a config file). `hasStore` in the outline becomes `Boolean(project.value && activeRegistryProject)`. A project without a config keeps the existing empty state and gets no Store card, because the setup itself is missing.

### Docs URLs
`openspecDocs.ts` gains one constant per anchor used, built on `OPENSPEC_STORES_GUIDE_URL`. They are added to `OPENSPEC_DOCS_URLS` so the docs link test covers them.

### Wording
The type names stay the docs terms in every locale: `repo-local`, `store-only`, and `Store`. The badge then matches the guide the operator opens. The surrounding sentences are translated. No hierarchy wording is used; `store-relationships` requires this.
Messages never contain literal braces: paraglide reads `{...}` as a placeholder. So the worktree step describes the map form in words (`id:` and `checkout: dedicated` under `store:`), and a test guards every Store message.

## Risks / Trade-offs

- [The docs anchors may change] → The docs link test pins them. A later docs pin review catches drift. The same approach already holds the project-config anchors.
- [A Store root not registered on this machine reads as repo-local] → Accepted: discovery is how the app knows a Store. The note for repo-local does not claim the repo is not a Store elsewhere.
- [More text on the page] → The explanation is two lines, and the steps start collapsed.
