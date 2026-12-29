# Spec Delta

## ADDED Requirements

### Requirement: Read each known agent table layout
The maintenance workflow SHALL read the `vercel-labs/skills` agent table both in the layout used before `1.11.0` and in the layout used since `1.11.0`, and SHALL record scope support in the same form from either. When the table has neither layout, or gives a global folder in a form that has not been reviewed, the workflow SHALL report scope support as unavailable and SHALL refuse the write.

#### Scenario: Release bundles skills 1.11.0
- **WHEN** the caller selects `v2.5.0`, whose `package.json` declares `skills` `1.11.0`
- **THEN** the scope data is built from the agent table at `skills@1.11.0`
- **AND** `goose` and `zencoder` are recorded as reading the universal `.agents/skills` folder

#### Scenario: Release bundles a version with the earlier layout
- **WHEN** the caller selects `v2.4.2`, whose `package.json` declares `skills` `1.10.1`
- **THEN** the scope data is built from the agent table at `skills@1.10.1`
- **AND** `goose` is recorded with its own global folder and environment override

#### Scenario: Agent table layout is unknown
- **WHEN** the retrieved agent table has neither known layout, or an agent's global folder uses an unreviewed form
- **THEN** the analysis names what could not be read and reports scope support as unavailable
- **AND** the packaged data stays unchanged
