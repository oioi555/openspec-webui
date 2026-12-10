# Spec Delta

## MODIFIED Requirements

### Requirement: Dashboard routes pointer projects to their planning Store
When the active project declares a `store:` pointer, the Dashboard SHALL show a single compact navigation line naming the pointer's planning Store and its state, with a direct action that opens that Store in one operation by activating its row in the unified Projects panel list. It SHALL NOT include explanatory description text, and the Dashboard SHALL NOT suggest initializing local specs. An unresolvable Store SHALL be shown as a non-blocking unavailable relationship.

#### Scenario: Pointer card identifies the planning destination
- **WHEN** the active project declares a `store:` pointer with a declared root source
- **THEN** the Dashboard displays a single compact line directly identifying the pointer's planning Store with its state
- **AND** does not suggest initializing local specs in the pointer project
- **AND** does not show explanatory description text

#### Scenario: Direct action activates the planning Store row
- **WHEN** the operator activates the planning-Store action on a pointer project's compact line
- **THEN** the matching Store row/root activates in the unified Projects panel list in one operation
- **AND** no new planning content is created locally
- **AND** the action is labeled `Open planning Store` or a localized equivalent

#### Scenario: Config-only pointer project gets no init suggestion
- **WHEN** a pointer project's local OpenSpec is config-only or empty
- **THEN** the Dashboard does not suggest initializing local specs

#### Scenario: Unresolved pointer is non-blocking with docs
- **WHEN** a `store:` pointer targets a Store that is not registered with the CLI
- **THEN** the Dashboard directly shows a non-blocking unavailable relationship
- **AND** provides the official Store documentation link
- **AND** does not prompt local spec initialization or fabricate a local planning root

### Requirement: Dashboard preserves the local root for references projects
When the active project declares `references:`, the Dashboard SHALL keep the project's own planning root and SHALL show the references as read-only context in a single compact navigation line that shows the entry count by default and expands on activation into the referenced Stores. Registered ones SHALL be navigable through their Projects panel rows; unresolvable ones SHALL be shown as non-blocking unavailable relationships. Entries SHALL be handled by `id` only.

#### Scenario: References card preserves the local planning root
- **WHEN** the active project declares `references:`
- **THEN** the Dashboard keeps the current project's own planning root
- **AND** shows the references as read-only context in a compact line with the entry count by default
- **AND** the compact line does not show explanatory description text

#### Scenario: References count expands into Store navigation
- **WHEN** the operator expands the references compact line
- **THEN** the compact line reveals the navigation list of the referenced Stores
- **AND** the current project's planning root is preserved

#### Scenario: Registered referenced Store is navigable
- **WHEN** a referenced Store is registered with the CLI
- **THEN** the Dashboard can activate the referenced Store's row in the unified Projects panel list
- **AND** the current project's planning root is preserved

#### Scenario: Unresolved reference is non-blocking with docs
- **WHEN** a `references:` entry targets a Store that is not registered with the CLI
- **THEN** the Dashboard directly shows a non-blocking unavailable relationship
- **AND** provides the official Store documentation link

#### Scenario: References are handled by id only
- **WHEN** the Dashboard displays, resolves, or verifies `references:` entries
- **THEN** it uses each entry's `id`
- **AND** does not use the `remote` field for display, resolution, or verification
