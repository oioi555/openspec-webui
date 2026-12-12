# Spec Delta

## ADDED Requirements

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
