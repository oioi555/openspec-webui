/**
 * Official OpenSpec documentation links (https://openspec.dev/docs). Every
 * OpenSpec docs link in the UI is defined here.
 */
const OPENSPEC_DOCS_BASE = 'https://openspec.dev/docs';

export const OPENSPEC_INSTALL_DOCS_URL = `${OPENSPEC_DOCS_BASE}/installation`;
export const OPENSPEC_SETUP_DOCS_URL = `${OPENSPEC_DOCS_BASE}/setup`;
export const OPENSPEC_INIT_DOCS_URL = `${OPENSPEC_DOCS_BASE}/cli#openspec-init`;
export const OPENSPEC_SUPPORTED_TOOLS_DOCS_URL = `${OPENSPEC_DOCS_BASE}/supported-tools`;
/** Workflow skills reference (the retired 1.x Commands page has no 2.x successor). */
export const OPENSPEC_COMMANDS_DOCS_URL = `${OPENSPEC_DOCS_BASE}/skills`;
/** Core and optional workflow sets. */
export const OPENSPEC_WORKFLOWS_DOCS_URL = `${OPENSPEC_DOCS_BASE}/profiles`;
/** `openspec init --language` is documented in the init reference. */
export const OPENSPEC_MULTI_LANGUAGE_DOCS_URL = `${OPENSPEC_DOCS_BASE}/cli#openspec-init`;
export const OPENSPEC_STORES_GUIDE_URL = `${OPENSPEC_DOCS_BASE}/stores`;
export const OPENSPEC_STORE_CLI_REFERENCE_URL = `${OPENSPEC_DOCS_BASE}/cli#openspec-store`;
/** Sections of the Stores guide, for Project Setup's Store guidance. */
export const OPENSPEC_STORES_WHEN_URL = `${OPENSPEC_STORES_GUIDE_URL}#when-you-need-one`;
export const OPENSPEC_STORES_TYPES_URL = `${OPENSPEC_STORES_GUIDE_URL}#types-of-setups`;
export const OPENSPEC_STORES_SETUP_URL = `${OPENSPEC_STORES_GUIDE_URL}#set-up-a-store`;
/** What a project can customize: profiles, config, lifecycle actions, schemas. */
export const OPENSPEC_CUSTOMIZE_DOCS_URL = `${OPENSPEC_DOCS_BASE}/customize`;
/** `context:` in config.yaml (AI Context). */
export const OPENSPEC_CONFIG_CONTEXT_DOCS_URL = `${OPENSPEC_DOCS_BASE}/project-config#context`;
/** `rules:` in config.yaml (Artifact Rules). */
export const OPENSPEC_CONFIG_RULES_DOCS_URL = `${OPENSPEC_DOCS_BASE}/project-config#rules`;
/** `operations:` in config.yaml (Operation Guidance for apply and archive). */
export const OPENSPEC_CONFIG_OPERATIONS_DOCS_URL = `${OPENSPEC_DOCS_BASE}/project-config#operations`;
/** Workflow schemas: where they live, forking, `schema:` in config.yaml. */
export const OPENSPEC_SCHEMAS_DOCS_URL = `${OPENSPEC_DOCS_BASE}/customize-schemas`;
export const OPENSPEC_LIFECYCLE_ACTIONS_DOCS_URL = `${OPENSPEC_DOCS_BASE}/lifecycle-actions`;
/** Presets (OpenSpec 2.4.0+): one setup shared by many projects. */
export const OPENSPEC_PRESETS_DOCS_URL = `${OPENSPEC_DOCS_BASE}/presets`;
/** How a preset combines with a project's own config. */
export const OPENSPEC_PRESETS_COMBINE_URL = `${OPENSPEC_PRESETS_DOCS_URL}#combine-a-preset-with-your-projects-settings`;

/** Every documentation link above, for link checks. */
export const OPENSPEC_DOCS_URLS: readonly string[] = [
  OPENSPEC_INSTALL_DOCS_URL,
  OPENSPEC_SETUP_DOCS_URL,
  OPENSPEC_INIT_DOCS_URL,
  OPENSPEC_SUPPORTED_TOOLS_DOCS_URL,
  OPENSPEC_COMMANDS_DOCS_URL,
  OPENSPEC_WORKFLOWS_DOCS_URL,
  OPENSPEC_MULTI_LANGUAGE_DOCS_URL,
  OPENSPEC_STORES_GUIDE_URL,
  OPENSPEC_STORE_CLI_REFERENCE_URL,
  OPENSPEC_CUSTOMIZE_DOCS_URL,
  OPENSPEC_CONFIG_CONTEXT_DOCS_URL,
  OPENSPEC_CONFIG_RULES_DOCS_URL,
  OPENSPEC_CONFIG_OPERATIONS_DOCS_URL,
  OPENSPEC_SCHEMAS_DOCS_URL,
  OPENSPEC_LIFECYCLE_ACTIONS_DOCS_URL,
  OPENSPEC_STORES_WHEN_URL,
  OPENSPEC_STORES_TYPES_URL,
  OPENSPEC_STORES_SETUP_URL,
  OPENSPEC_PRESETS_DOCS_URL,
  OPENSPEC_PRESETS_COMBINE_URL,
];
