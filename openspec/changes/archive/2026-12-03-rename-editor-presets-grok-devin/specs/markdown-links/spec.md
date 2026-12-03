## MODIFIED Requirements

### Requirement: Links to other local files use the open-files preference
The system SHALL handle a link that resolves to a local path that is not a known spec or change target according to the "Open files with" preference. With the copy option the system SHALL copy the absolute path to the clipboard and confirm it. With an editor option the system SHALL open the editor URL built from the absolute path and the line number, if the link has one. Grok Build SHALL use the `cursor` URL scheme, and Devin Desktop SHALL use the `devin` URL scheme.

#### Scenario: Copy path by default
- **GIVEN** the "Open files with" preference is left at its default
- **WHEN** the user clicks a link that resolves to `<root>/src/server/index.ts`
- **THEN** the absolute path is copied to the clipboard
- **AND** a confirmation is shown

#### Scenario: Open in VS Code with a line number
- **GIVEN** the preference is VS Code
- **WHEN** the user clicks a link to `../../src/server/index.ts#L42`
- **THEN** the browser opens `vscode://file/<root>/src/server/index.ts:42`

#### Scenario: Open in Devin Desktop
- **GIVEN** the preference is Devin Desktop (formerly Windsurf)
- **WHEN** the user clicks a link to `../../src/server/index.ts#L42`
- **THEN** the browser opens `devin://file/<root>/src/server/index.ts:42`

#### Scenario: Open in Grok Build
- **GIVEN** the preference is Grok Build (formerly Cursor)
- **WHEN** the user clicks a link to `../../src/server/index.ts#L42`
- **THEN** the browser opens `cursor://file/<root>/src/server/index.ts:42`

#### Scenario: Custom URL template
- **GIVEN** the preference is a custom template `myeditor://open?file={path}&line={line}`
- **WHEN** the user clicks a link to a local file without a line number
- **THEN** the browser opens the template with `{path}` replaced by the URL-encoded absolute path and `{line}` replaced by `1`
