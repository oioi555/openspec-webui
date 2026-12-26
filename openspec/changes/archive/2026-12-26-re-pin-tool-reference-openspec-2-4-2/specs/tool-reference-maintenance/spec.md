# Spec Delta

## ADDED Requirements

### Requirement: Read the agent table where the bundled skills version keeps it
The maintenance workflow SHALL read the `vercel-labs/skills` agent table from the path used by the `skills` version that the selected OpenSpec release bundles: `src/agents/definitions.ts` for `1.10.0` and later, `src/agents.ts` for earlier versions. When the table is not at that path, the workflow SHALL report scope support as unavailable and SHALL refuse the write.

#### Scenario: Release bundles skills 1.10.0 or later
- **WHEN** the caller selects `v2.4.2`, whose `package.json` declares `skills` `1.10.1`
- **THEN** the workflow reads `src/agents/definitions.ts` at `skills@1.10.1`

#### Scenario: Release bundles an earlier skills version
- **WHEN** the caller selects `v2.4.1`, whose `package.json` declares `skills` `1.9.1`
- **THEN** the workflow reads `src/agents.ts` at `skills@1.9.1`

#### Scenario: Agent table is not at the expected path
- **WHEN** the agent table cannot be retrieved from the path for the bundled version
- **THEN** the analysis names the failed source and reports scope support as unavailable
- **AND** the packaged data stays unchanged

## MODIFIED Requirements

### Requirement: Build a candidate union from 2 sources
The maintenance workflow SHALL build its candidate set from OpenSpec's official `supported-tools.md` at the caller-selected release and the `vercel-labs/skills` Supported Agents source, joining them on exact tool id first and then on a reviewed client-id alias map to decide `openSpecToolId`. An alias SHALL apply only when the research client id is absent from the official id set and the alias target is present in it. Per-client evidence collection SHALL NOT be required.

#### Scenario: Add a newly listed client as a candidate
- **WHEN** a client appears in OpenSpec or the Vercel Supported Agents source for the first time
- **THEN** the maintenance workflow reports it as a new candidate and adds a flat `{ id, name, openSpecToolId?, note? }` entry
- **AND** does not require per-client vendor-doc verification
- **AND** may keep a short `note` for exceptions, such as Hermes global requiring config

#### Scenario: Retain a disappeared client report
- **WHEN** a previously recorded client is absent from the current union
- **THEN** the update report identifies the disappearance; the next written dataset reflects the current union

#### Scenario: Join Grok Build on the reviewed alias
- **WHEN** the Vercel research list contains client id `grok-build` and the pinned official snapshot contains tool id `grok`
- **THEN** the shared record receives `openSpecToolId` `grok`
- **AND** a later maintenance write that rebuilds the shared list from the same candidate ids keeps that linkage

#### Scenario: Keep unaliased mismatched ids unlinked
- **WHEN** a research client id is absent from the official id set and has no reviewed alias
- **THEN** the shared record has no `openSpecToolId`

#### Scenario: Vercel candidates come from shared-path agents
- **WHEN** the workflow reads the `vercel-labs/skills` Supported Agents source
- **THEN** it uses the agent table entries whose `skillsDir === '.agents/skills'`

#### Scenario: Exact id takes precedence over an alias
- **WHEN** a research client id matches an official tool id exactly and also has an alias entry
- **THEN** the exact id match decides `openSpecToolId`

#### Scenario: Alias map includes Grok Build
- **WHEN** the pinned official snapshot uses id `grok` for Grok Build
- **THEN** the reviewed alias map includes `grok-build` → `grok`
