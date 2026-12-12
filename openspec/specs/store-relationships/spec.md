# store-relationships Specification

## Purpose
Defines the official Store relationship model — Store roots, `store:` pointers with declared root sources, and read-only `references:` — and the conditional Dashboard relationship card that routes pointer projects to their planning Store, preserves the local planning root for references projects, and never fabricates local planning content.

## Requirements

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

### Requirement: Dashboard shows a compact badge for Store root and a conditional card for pointer/references
When the active project is a Store root, the Dashboard SHALL show a compact `OpenSpec Store` badge beside the project name in the header. The Dashboard SHALL render the Store relationship display, a single compact navigation line, only when the active project declares a `store:` pointer or `references:`. The system SHALL NOT fabricate a local planning root for any relationship state.

#### Scenario: Pure Store root gets header badge only
- **WHEN** the active project is a Store root but declares no `store:` pointer and no `references:`
- **THEN** the Dashboard shows a compact `OpenSpec Store` badge beside the project name in the header
- **AND** does not render the Store relationship display

#### Scenario: Pointer or references get the relationship card
- **WHEN** the active project declares a `store:` pointer or `references:`
- **THEN** the Dashboard renders the single compact navigation line with pointer or reference content
- **AND** if the project is also a Store root, the header badge is also shown

#### Scenario: No card on unrelated projects
- **WHEN** the active project is not a Store root and declares no `store:` pointer and no `references:`
- **THEN** the Dashboard does not render the Store relationship display or the Store root badge

#### Scenario: No relationship state fabricates a local planning root
- **WHEN** the Dashboard renders any Store relationship state, including pure Store roots, pointers, references, and unresolved Stores
- **THEN** it does not fabricate a local planning root

### Requirement: Store relationships use official non-hierarchical concepts
The system SHALL express Store relationships using only the official concepts: a Store is a standalone planning repo; a `store:` project is a pointer whose resolved root source is `declared` (externalized planning); `references:` are read-only context. The system SHALL NOT use master/slave, parent/child, owner, or any other terminology implying hierarchy or Store ownership.

#### Scenario: Pointer relationship uses official terminology
- **WHEN** the system describes a `store:` pointer project
- **THEN** it uses pointer and planning-destination terminology such as `Points to: <id>` or equivalent localized copy
- **AND** does not use master/slave, parent/child, or owner terminology

#### Scenario: References described as read-only context
- **WHEN** the system describes a project with `references:`
- **THEN** it uses read-only context terminology such as `References: N`
- **AND** does not imply ownership or hierarchy

### Requirement: Store pointers accept the map form
The system SHALL read `store:` in `openspec/config.yaml` (or `config.yml`) as a plain Store id or as a map with a string `id` and an optional `checkout` of `shared` or `dedicated`. A plain id, a map with only `id`, and `checkout: shared` SHALL resolve through the registered Store exactly as a plain id did before the map form existed.

#### Scenario: Plain id
- **WHEN** the active project declares `store: team-plans`
- **THEN** the Dashboard Store line and the Projects panel badge name `team-plans`
- **AND** the planning Store resolves to the registered checkout of `team-plans`

#### Scenario: Map with a shared checkout
- **WHEN** the active project declares `store: { id: team-plans, checkout: shared }` or `store: { id: team-plans }`
- **THEN** the Dashboard Store line and the Projects panel badge name `team-plans`
- **AND** the planning Store resolves to the registered checkout of `team-plans`

#### Scenario: Map with a dedicated checkout
- **WHEN** the active project declares `store: { id: team-plans, checkout: dedicated }`
- **THEN** the Projects panel badge names `team-plans`
- **AND** the Dashboard resolves the planning Store through the project's checkout binding, not the registered checkout

### Requirement: Dashboard routes a dedicated pointer project to its bound checkout
When the active project declares a dedicated store checkout and the OpenSpec CLI resolves its root through a binding, the Dashboard Store line SHALL name the Store, mark the checkout as dedicated, and show the bound checkout's path. `Open planning Store` SHALL open the bound checkout: it activates the project registered at that path, or adds that path as a project and activates it.

#### Scenario: Bound dedicated project
- **GIVEN** the active project declares `store: { id: team-plans, checkout: dedicated }`
- **AND** the CLI resolves the project's root to a bound checkout
- **WHEN** the Dashboard renders the Store line
- **THEN** it names `team-plans`, marks the checkout as dedicated, and shows the bound checkout's path

#### Scenario: Open the bound checkout
- **GIVEN** a bound dedicated project
- **WHEN** the operator activates `Open planning Store`
- **THEN** the bound checkout opens as the active project
- **AND** the registered checkout of the Store does not open

#### Scenario: Two worktrees with different checkouts
- **GIVEN** two project directories declare the same dedicated Store and are bound to different checkouts
- **WHEN** the operator opens the planning Store from each project
- **THEN** each project opens its own bound checkout

### Requirement: Dashboard reports a dedicated project without a usable binding
When the CLI cannot resolve a dedicated project's root because the project has no binding, the binding is broken, or the command runs in a nested Git checkout, the Store line SHALL show a non-blocking unavailable state with the CLI's message. It SHALL offer no action that opens a Store, and it SHALL NOT fall back to the registered checkout.

#### Scenario: No binding
- **GIVEN** the active project declares a dedicated Store and has no binding
- **WHEN** the Dashboard renders the Store line
- **THEN** it says the project has no checkout of its own yet and shows the CLI's message
- **AND** it gives terminal guidance naming `openspec store bind <path>` and links the official Store documentation

#### Scenario: Broken binding
- **GIVEN** the active project's binding points to a checkout that is gone, belongs to another Store, or was made for another directory
- **WHEN** the Dashboard renders the Store line
- **THEN** it shows the CLI's message
- **AND** it gives terminal guidance naming `openspec store unbind` followed by `openspec store bind <path>`, and warns that the old checkout may hold uncommitted planning work

#### Scenario: The WebUI never changes a binding
- **WHEN** the Dashboard shows any dedicated checkout state
- **THEN** no WebUI action binds, unbinds, creates, or deletes a checkout

### Requirement: Dashboard reports an invalid Store declaration
When `store:` is a map the CLI rejects, such as one with an unknown key, an unknown `checkout` value, or no string `id`, the Dashboard SHALL keep showing a Store line in a non-blocking unavailable state with the CLI's message. It SHALL NOT drop the relationship, treat the project as unrelated to a Store, or suggest initializing local specs.

#### Scenario: Unknown checkout value
- **GIVEN** the active project declares `store: { id: team-plans, checkout: isolated }`
- **WHEN** the Dashboard renders
- **THEN** the Store line shows the CLI's invalid declaration message
- **AND** offers no action that opens a Store

#### Scenario: CLI unavailable
- **GIVEN** the active project declares a dedicated or invalid Store map
- **WHEN** the OpenSpec CLI is missing or does not answer
- **THEN** the Store line names the declared Store id when there is one and says its checkout cannot be checked
- **AND** the rest of the Dashboard still renders
