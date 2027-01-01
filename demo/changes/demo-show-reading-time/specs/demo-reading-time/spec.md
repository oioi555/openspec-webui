# Spec Delta

## Purpose

Tells people how long a document takes to read. Demo sample, not a planned feature.

## ADDED Requirements

### Requirement: Documents show their reading time
The header of a spec or change document SHALL show the estimated reading time in full minutes, rounded up. An empty document SHALL show none.

#### Scenario: Short document
- **WHEN** the user opens a document of 90 words
- **THEN** the header shows about 1 minute

#### Scenario: Empty document
- **WHEN** the user opens an empty document
- **THEN** the header shows no reading time

### Requirement: The estimate fits the language
The system SHALL count words for languages that separate them with spaces and characters for Chinese and Japanese. Code blocks SHALL count at half speed.

#### Scenario: Japanese document
- **WHEN** the user opens a Japanese document of 1,000 characters
- **THEN** the header shows about 2 minutes
