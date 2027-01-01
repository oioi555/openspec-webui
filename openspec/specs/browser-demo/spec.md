# browser-demo Specification

## Purpose

Lets people try the WebUI in a browser without installing it, with real OpenSpec data and the next command for several AI tools.

## Requirements

### Requirement: The demo runs without a server
The project SHALL publish a demo of the WebUI as static files that runs in current browsers without an install, an account, or a local server. It SHALL use the same interface as the released WebUI. The demo SHALL request nothing but its own files.

#### Scenario: Open the demo
- **WHEN** a visitor opens the demo address
- **THEN** the Dashboard of the demo project is shown
- **AND** specs, changes, the Timeline, and the Outline Panel can be opened as in the installed WebUI

#### Scenario: No other requests
- **WHEN** a visitor uses the demo
- **THEN** the browser contacts no address outside the demo

### Requirement: The demo project has real history and sample work in progress
The demo SHALL show this repository's specs and archived changes, and at least two sample active changes: one planned but not started, and one with all tasks done. Each sample change SHALL state in its name and its proposal that it is a demo sample.

#### Scenario: Work in progress
- **WHEN** a visitor opens the Dashboard of the demo
- **THEN** Active Changes lists a change whose next step is to implement it and one whose next step is to verify or archive it

#### Scenario: Samples are not plans
- **WHEN** a visitor opens a sample change
- **THEN** its name and proposal make clear that it is a sample and no planned feature

### Requirement: The demo offers the next command for several AI tools
The demo SHALL be recorded with the OpenSpec skills set up for Claude Code, Codex, and Antigravity CLI, so that a command button offers each spelling that these tools use.

#### Scenario: Copy a command for another tool
- **WHEN** a visitor opens the Apply button of the sample change that is not started
- **THEN** it offers the command with `/` for Claude Code and Antigravity CLI and with `$` for Codex
- **AND** choosing one copies it with the change name

### Requirement: Search and validation work in the demo
Search in the demo SHALL find the same results as the installed WebUI for the same data. Running validation SHALL show the result that was recorded for the demo data.

#### Scenario: Search
- **WHEN** a visitor searches for `timeline`
- **THEN** matching specs and changes are listed and can be opened

#### Scenario: Validate
- **WHEN** a visitor runs validation
- **THEN** the recorded result is shown and the Dashboard shows its state

### Requirement: The demo says what it cannot do
An action that needs the local server or local files, such as adding or removing a project, browsing folders, or opening a file in an editor, SHALL change nothing in the demo and SHALL tell the visitor that it is not available there.

#### Scenario: Add a project
- **WHEN** a visitor tries to add a project
- **THEN** a message says that this is not available in the demo
- **AND** the demo keeps working

### Requirement: The demo is recognizable and leads to the install
The demo SHALL show a bar that names it as a demo, says in one sentence what to try, and links to the install instructions. The bar SHALL be shown in the interface language.

#### Scenario: Visitor wants to use it
- **WHEN** a visitor chooses the install link
- **THEN** the install instructions of the project open

### Requirement: Recorded data carries nothing of the recording machine
The published data SHALL NOT contain the home folder, user name, or temporary paths of the machine that recorded it. Project paths SHALL be shown as a neutral example path. The build SHALL fail when such a detail is found.

#### Scenario: Built on a maintainer's computer
- **WHEN** the demo is built on a computer whose home folder is `/home/alice`
- **THEN** no file of the demo contains `/home/alice`

### Requirement: The demo follows the releases
After a release is published to npm, the demo SHALL be built from the released commit and published. The maintainer SHALL be able to publish it by hand. A failure to build or publish the demo SHALL NOT affect the npm package or the GitHub Release.

#### Scenario: After a release
- **WHEN** the release workflow for `v2.5.0` has succeeded
- **THEN** the demo is published from that commit and shows version 2.5.0

#### Scenario: Demo build fails
- **WHEN** the demo cannot be built after a release
- **THEN** the npm package and the GitHub Release stay as they are
- **AND** the previous demo stays online

### Requirement: The installed WebUI contains no demo parts
The npm package SHALL contain neither the demo data nor the code that replaces the server.

#### Scenario: Check the package
- **WHEN** the release verification inspects the package
- **THEN** it finds no demo data and no demo code
