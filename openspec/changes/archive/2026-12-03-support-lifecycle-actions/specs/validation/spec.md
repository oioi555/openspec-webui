## ADDED Requirements

### Requirement: Validation results include config items
The validation result SHALL keep items the CLI reports with `type: "config"` as config items, with their issues and derived status like other items. A config item SHALL carry the absolute path of the config file that the validated root uses and the line of the top-level key it reports on, or line 1 when that key is not found.

#### Scenario: Invalid lifecycle config
- **GIVEN** the config's `lifecycle:` block starts on line 9 and has an unknown hook
- **WHEN** the WebUI runs validation
- **THEN** the result includes a config item named `lifecycle` with status `failed` and the CLI's issue messages
- **AND** the item carries the config file path and line 9

#### Scenario: Valid lifecycle config
- **GIVEN** the config has a valid `lifecycle:` block
- **WHEN** the WebUI runs validation
- **THEN** any config item in the result has status `passed`
- **AND** it is not listed as an attention item

### Requirement: Config validation items open the config in an editor
The Validation panel SHALL label config items as config, not as unknown. Opening a config item SHALL open its config file at the item's line following the "Open files with" preference, and SHALL NOT open a Main Viewer tab.

#### Scenario: Open a failed lifecycle item
- **GIVEN** the "Open files with" preference is VS Code
- **AND** the latest result has a failed config item `lifecycle` at line 9 of `<root>/openspec/config.yaml`
- **WHEN** the operator opens the item in the Validation panel
- **THEN** the browser opens `vscode://file/<root>/openspec/config.yaml:9`
- **AND** no Main Viewer tab opens

#### Scenario: Copy path preference
- **GIVEN** the "Open files with" preference is left at its default
- **WHEN** the operator opens a config item
- **THEN** the config file's absolute path is copied to the clipboard
- **AND** a confirmation is shown
