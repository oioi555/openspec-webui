# package-distribution Specification

## Purpose
Define release packaging rules so the published npm package stays consistent, minimal, and verifiable.

## Requirements

### Requirement: Package metadata remains release-consistent
The system SHALL define the published package version in one authoritative metadata source, SHALL use that version for CLI `--version` output and npm package metadata, SHALL publish package metadata that points to the current `openspec-webui` repository, homepage, bug tracker, and license rather than an outdated upstream package identity, and SHALL use a description that accurately reflects the tool's local-first nature without implying remote server infrastructure.

#### Scenario: CLI version matches package metadata
- **WHEN** the maintainer updates the package version for a release
- **THEN** `openspec-webui --version` reports the same version that appears in the published package metadata

#### Scenario: Package metadata points to the current project
- **WHEN** a user inspects the published npm package metadata
- **THEN** the package name, repository URL, homepage URL, bug tracker URL, and license metadata identify the current `openspec-webui` project

#### Scenario: Package description reflects local-first positioning
- **WHEN** a user inspects the published npm package metadata or runs `openspec-webui --help`
- **THEN** the description does not contain "server-side" or other wording that implies a remote server
- **AND** the description communicates the local-first nature of the tool

### Requirement: Distributed package contents are minimal and reproducible
The system SHALL publish only the files required to run the CLI and browser UI, SHALL exclude compiled test artifacts and stale generated files from the tarball, and SHALL make the publishable contents verifiable with `npm pack --dry-run`.

#### Scenario: Tarball excludes compiled tests
- **WHEN** the maintainer runs `npm pack --dry-run`
- **THEN** the tarball contents do not include compiled test files such as `dist/**/*.test.js`, `dist/**/*.test.d.ts`, or their map files

#### Scenario: Tarball reflects a clean build
- **WHEN** the maintainer builds the package from a clean working tree
- **THEN** the publishable tarball contains only files produced by the current build configuration
- **AND** does not include stale outputs left by removed or renamed source files

### Requirement: Third-party attribution is generated and distributed with the package
The system SHALL generate `ThirdPartyNotices.txt` from the package metadata before publish verification and publish, SHALL include the generated notice file in the distributed npm package, and SHALL keep README attribution minimal rather than maintaining a hand-written dependency inventory there.

#### Scenario: Publish updates third-party notices automatically
- **WHEN** the maintainer runs publish verification or `npm publish`
- **THEN** `ThirdPartyNotices.txt` is regenerated from `package.json` dependencies before the tarball is created

#### Scenario: Tarball includes generated notices
- **WHEN** the maintainer runs `npm pack --dry-run`
- **THEN** the tarball includes `ThirdPartyNotices.txt`
- **AND** the notice file is the generated output from the current dependency set

### Requirement: Release verification blocks incomplete publishes
The system SHALL verify the release candidate with build, tests, type checks, tarball inspection, and a smoke test before publish, and SHALL fail the publish workflow when any verification step fails.

#### Scenario: Prepublish verification catches packaging regressions
- **WHEN** a release candidate would include an unexpected tarball file or metadata mismatch
- **THEN** the verification workflow fails before publish

#### Scenario: Smoke test validates the packaged CLI
- **WHEN** the maintainer verifies a release candidate
- **THEN** the packaged CLI can run `--help` and `--version` successfully from the packed artifact

#### Scenario: Dev toolchain remains available for release verification
- **WHEN** the maintainer installs dependencies in an environment that would otherwise omit `devDependencies`
- **THEN** the repository npm configuration keeps the required release toolchain available for `licenses:generate`, build, typecheck, and verification scripts

### Requirement: Published package documents intentional runtime permissions
The system SHALL document the published package's intentional runtime permissions in the README, including local network binding, selected project filesystem access, explicit OpenSpec CLI execution, environment/configuration reads, and npm registry version checks.

#### Scenario: User reviews package permissions
- **WHEN** a user reads the README before installing or running the package
- **THEN** the README explains why the package may access the network, shell, environment variables, and filesystem
- **AND** the explanation ties each permission category to a local OpenSpec WebUI feature

#### Scenario: Package documents non-goals for external data transfer
- **WHEN** a user reviews the README security and permissions guidance
- **THEN** the README states that project contents are not sent to external services by normal operation
- **AND** the README identifies npm registry version checks separately from project-content handling

### Requirement: Dependency set has no unapproved audit findings
The repository SHALL have no `npm audit` finding, in runtime or development dependencies, that the maintainer has not approved as an exception. Whether a fix is available SHALL NOT decide whether a finding counts. The release verification SHALL enforce this before a new package version is published.

#### Scenario: Maintainer verifies dependency advisories
- **WHEN** the maintainer prepares a dependency update or a release
- **THEN** the audit check covers runtime and development dependencies
- **AND** it passes only when every reported advisory is an approved exception or no advisory is reported

#### Scenario: Unapproved finding stops the release
- **WHEN** the release verification finds an advisory that is not an approved exception
- **THEN** the verification fails before anything is published
- **AND** the output names the affected package, the severity, and the advisory

#### Scenario: Audit cannot be completed
- **WHEN** the audit result cannot be obtained, for example because the registry is unreachable
- **THEN** the audit check fails instead of reporting a clean result

#### Scenario: Maintainer verifies package after dependency updates
- **WHEN** dependency metadata or lockfile entries are updated
- **THEN** the existing test, typecheck, build, and package verification workflows pass before publishing

### Requirement: Audit exceptions are approved one advisory at a time
An audit exception SHALL be recorded in the repository with the advisory ID, the reason, and the date the maintainer approved it. An exception SHALL apply only to the advisory it names.

#### Scenario: New advisory for a package that already has an exception
- **WHEN** a package with an approved exception gets another advisory
- **THEN** the audit check fails until the new advisory is fixed or approved

#### Scenario: Incomplete exception
- **WHEN** a recorded exception lacks the advisory ID, the reason, or the approval date
- **THEN** the audit check fails and names the incomplete entry

#### Scenario: Exception is no longer needed
- **WHEN** a recorded exception matches no reported advisory
- **THEN** the audit check passes and reports that the exception can be removed

### Requirement: Supported Node.js runtime floor
The published package SHALL declare `engines.node` as `>=22.22.0`, which is not lower than the Node.js floor of the supported OpenSpec 2.x CLI (`>=22.20.0`) and satisfies the file-watching dependency. The root entry of the lockfile SHALL declare the same range, and the README SHALL state the same minimum Node.js version.

#### Scenario: Engines match the documented floor
- **WHEN** a user inspects the package metadata, lockfile root, and README prerequisites
- **THEN** each states Node.js 22.22.0 as the minimum

#### Scenario: Floor is not below OpenSpec's
- **WHEN** the supported OpenSpec CLI raises its Node.js floor
- **THEN** the WebUI floor is not lower than it

### Requirement: Audit exceptions end on their own
An audit exception SHALL count only while npm reports no fix within the declared version ranges for the affected package, and for at most 30 days after its approval date. An exception that no longer counts SHALL be treated as not approved, and the audit check SHALL name it and say why it ended. The maintainer MAY approve it again with a new date. While an exception counts, the check SHALL state its last valid day.

#### Scenario: A fix is released
- **GIVEN** an approved exception for an advisory that had no fix
- **WHEN** a fixed version within the declared ranges is released and the audit check runs
- **THEN** the check fails
- **AND** the output says that a fix is available for the named advisory

#### Scenario: Thirty days have passed
- **GIVEN** an exception approved on 2027-01-02 and still no fix
- **WHEN** the audit check runs on 2027-02-02
- **THEN** the check fails
- **AND** the output says that the exception ended on 2027-02-01 and needs a new approval

#### Scenario: Exception still counts
- **GIVEN** an exception approved on 2027-01-02 and no fix
- **WHEN** the audit check runs on 2027-02-01
- **THEN** the check passes
- **AND** the output names the advisory and 2027-02-01 as the last valid day

#### Scenario: Only an incompatible change would help
- **WHEN** npm offers no fix except a change outside the declared ranges, such as a downgrade of a direct dependency
- **THEN** this does not end the exception

#### Scenario: Approval date cannot be used
- **WHEN** the approval date of an exception is not a calendar date, or is more than one day in the future
- **THEN** the audit check fails and names the entry
