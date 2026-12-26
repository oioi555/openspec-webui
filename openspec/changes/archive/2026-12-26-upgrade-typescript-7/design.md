# Design

## Context

See proposal.md for the motivation. `npm run typecheck` runs `tsc` for the server and `svelte-check` for the frontend, and `npm run build` uses `tsc` to emit the server. No repository code imports the TypeScript API.

A trial on a throwaway copy of v2.4.0 with these versions gave:

- `tsc`, `svelte-check`, all 1269 tests and the production build passed without source changes.
- The emitted `.js` files were identical to the TypeScript 6 output.
- With deliberate mistakes in a Svelte file and two `.ts` files, both versions reported the same errors and warnings.

## Goals / Non-Goals

**Goals:**

- The same checks catch the same problems on TypeScript 7.
- The published JavaScript does not change.

**Non-Goals:**

- Using new TypeScript 7 language or compiler options.
- Changing `tsconfig.json` settings beyond the content mapper entry.

## Decisions

- **Go to 7.1.2 directly, for both the server and the frontend.** Keeping TypeScript 6 only for `svelte-check` would need two compiler versions in one tree, and the two checks could disagree.
- **Register the content mapper in `frontend/tsconfig.json` only.** That config includes the Svelte files. The root config excludes `frontend`, so it needs no mapper.
- **Keep the other pending updates out.** If a check starts to fail, the cause is then clearly the compiler.

## Risks / Trade-offs

- [`svelte-check` calls its TypeScript 7 support experimental] → Repeat the deliberate-error comparison on the final dependency tree. The packages are development-only, so reverting the commit restores TypeScript 6 without affecting users.
- [A silent gap in Svelte checking would look like a clean pass] → The same comparison covers type errors in scripts and markup, wrong component props, and Svelte warnings.
- [The native binary is installed per platform] → Confirm that the lockfile lists the Linux, macOS and Windows packages. Windows itself is only proven by CI, which runs after the push.
