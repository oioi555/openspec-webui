## ADDED Requirements

### Requirement: The browser sends its project with every project-scoped request
The browser client SHALL send its active project as `X-Project-Id` with every request to a project-scoped API endpoint, so each window's answers come from its own project and never from the global default project.

#### Scenario: Two windows on different projects
- **GIVEN** window A shows project `alpha`, and window B later activates project `beta`
- **WHEN** window A asks for its Store checkout or for the status of its Markdown link targets
- **THEN** the request carries `X-Project-Id` for `alpha`
- **AND** the answer is about `alpha`
