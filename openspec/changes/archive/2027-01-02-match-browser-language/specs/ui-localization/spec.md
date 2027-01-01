# Spec Delta

## ADDED Requirements

### Requirement: The first display language follows the browser
When no display language is saved, the system SHALL go through the browser's preferred languages in order and use the first one it supports. A regional variant SHALL count as its language, so that every Portuguese variant shows `pt-BR` and every Chinese variant shows `zh-CN`. When none is supported, the system SHALL use English.

#### Scenario: Regional variant without its own translation
- **WHEN** a browser set to Portuguese (Portugal), with the languages `pt-PT`, `pt`, and `en`, opens the WebUI for the first time
- **THEN** the interface is shown in Brazilian Portuguese

#### Scenario: Chinese variants
- **WHEN** a browser whose first language is `zh-TW`, `zh-HK`, or `zh` opens the WebUI for the first time
- **THEN** the interface is shown in Simplified Chinese

#### Scenario: First language is not supported
- **WHEN** a browser with the languages `ko-KR` and `fr` opens the WebUI for the first time
- **THEN** the interface is shown in French

#### Scenario: No language is supported
- **WHEN** a browser with only the languages `it-IT` and `nl` opens the WebUI for the first time
- **THEN** the interface is shown in English

#### Scenario: A saved language wins
- **WHEN** a user chose Japanese in Settings and opens the WebUI again in a browser set to German
- **THEN** the interface is shown in Japanese
