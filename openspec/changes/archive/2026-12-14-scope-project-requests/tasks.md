# Tasks

## 1. Client

- [x] 1.1 Add `/store-checkout` and `/path-status` to `shouldAttachProjectHeader` in `frontend/src/lib/api.ts`, and export it. Verify with API client tests that both requests carry `X-Project-Id`.

## 2. Guard

- [x] 2.1 Add a test that collects the project-scoped routes from `src/server/routes/api.ts` and fails when the client would send one without the project, except callers that send the header themselves. Verify that it fails without 1.1 and passes with it.

## 3. Verification

- [x] 3.1 Run `npm test`, `npm run typecheck` (from the repo root), and `openspec validate --all --strict`; all pass.
