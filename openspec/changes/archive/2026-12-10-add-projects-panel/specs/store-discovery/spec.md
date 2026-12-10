# Spec Delta

## MODIFIED Requirements

### Requirement: Discover registered stores read-only
The system SHALL discover registered Stores by invoking only `openspec store list --json`, read-only, normalizing output into store records with at least `id` and root path. Results SHALL feed the Projects panel list and Dashboard Store routing. The system SHALL NOT sync, read, or write the CLI's store registry state, and SHALL run Store subprocess calls as local read-only JSON invocations with defensive parsing. A parse failure SHALL yield a structured diagnostic, not an unhandled error.

#### Scenario: List registered stores
- **WHEN** the system performs Store discovery and the CLI reports one or more registered stores
- **THEN** the system returns structured store records with each store's `id` and root path
- **AND** the invocation used `openspec store list --json` and no other `openspec store` subcommand
- **AND** the CLI's own store registry file and other registry state are not synced, read, or written

#### Scenario: Discovery feeds the unified project list
- **WHEN** Store discovery reports a Store whose root is not a WebUI project
- **THEN** the Store appears by default as a row in the unified Projects panel list
- **AND** no separate Store region, section, heading, or `Open Store` action is created

#### Scenario: Discovery resolves Store relationships for Dashboard routing
- **WHEN** the Dashboard routes a project with a Store relationship
- **THEN** the relationship is resolved from Store discovery results

#### Scenario: Tolerate malformed store list output
- **WHEN** `openspec store list --json` returns output that cannot be parsed as the expected shape
- **THEN** the system reports Store discovery as unavailable with a structured diagnostic describing the failure
- **AND** does not crash or interrupt existing project browsing

### Requirement: Store discovery degrades gracefully
Store discovery SHALL degrade gracefully when the OpenSpec CLI is missing, is an unsupported version, or fails to list stores: the system SHALL continue to serve existing project browsing normally and SHALL make Store discovery unavailable with non-blocking guidance rather than returning an application error. The Projects panel's Store documentation links SHALL remain visible in the unavailable state.

#### Scenario: CLI unavailable during Store discovery
- **WHEN** Store discovery is requested and the OpenSpec CLI is not installed or cannot be executed
- **THEN** Store discovery reports an unavailable state with guidance
- **AND** existing project browsing continues to work

#### Scenario: Store list fails during discovery
- **WHEN** `openspec store list --json` fails or times out
- **THEN** Store discovery reports an unavailable state with guidance
- **AND** no application-level error breaks the current project session

## ADDED Requirements

### Requirement: Store documentation links are centralized official links
Store documentation links SHALL be centralized constants for the official current `main` Store guide and Store CLI reference pages, deliberately living links rather than version-pinned tags, even where other compatibility behavior stays v1.8-scoped. The system SHALL render both as visible external documentation links in the Projects panel below its list, and SHALL keep them visible whether Store discovery succeeds, reports no Stores, or is unavailable.

#### Scenario: Store guide link renders in the Projects panel
- **WHEN** the Projects panel renders its Store documentation links
- **THEN** the panel visibly renders a link to `https://github.com/Fission-AI/OpenSpec/blob/main/docs/stores-beta/user-guide.md`
- **AND** the link is produced by a shared centralized documentation constant

#### Scenario: CLI reference link renders in the Projects panel
- **WHEN** the Projects panel renders its Store documentation links
- **THEN** the panel visibly renders a link to `https://github.com/Fission-AI/OpenSpec/blob/main/docs/cli.md#stores-standalone-openspec-repos`
- **AND** the link is produced by a shared centralized documentation constant

## REMOVED Requirements

### Requirement: Use centralized current official Store documentation links
**Reason**: The links move from the Project Selector dialog's header into the Projects panel, which renames the requirement's scenarios.
**Migration**: See "Store documentation links are centralized official links".
