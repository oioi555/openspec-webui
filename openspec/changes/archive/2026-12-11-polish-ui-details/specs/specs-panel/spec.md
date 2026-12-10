## MODIFIED Requirements

### Requirement: Specs panel shows nested specs as a folder tree
The Specs panel SHALL build a tree from the `/`-separated segments of each capability id. Each segment that has descendants SHALL render as a collapsible folder node, and a row SHALL show only its own segment, indented by depth. A capability whose id is a prefix of other capabilities SHALL render as one node that both opens its spec and expands its children.

#### Scenario: Nested ids render as folders
- **WHEN** the project has the specs `billing/invoice`, `network/auth`, and `network/auth/token`
- **THEN** the panel shows top-level folder rows `billing` and `network`
- **AND** expanding `network` shows a row `auth` one level deeper
- **AND** each row shows only its own segment, with the full capability id available as its tooltip

#### Scenario: A spec that also has children renders as one node
- **WHEN** the project has the specs `network` and `network/auth`
- **THEN** the panel shows one `network` row with an expand control
- **AND** activating the row label opens the `network` spec
- **AND** activating the expand control shows or hides `auth` without opening a spec

#### Scenario: Flat projects look like a plain list
- **WHEN** no capability id in the project contains `/`
- **THEN** the panel shows every spec as a top-level row with no folder rows and no indentation
- **AND** the rows leave out the empty expand column, so they line up with the rows of the other explorer lists
