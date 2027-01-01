# OpenSpec WebUI

OpenSpec WebUI is where you check what your AI wrote and hand the next step to any AI tool.

It shows the specs, changes, and tasks of your OpenSpec projects in the browser, validates them, and copies the next command in the spelling of the tool you use next. It never runs an agent itself. That is on purpose: you can plan with one AI tool, implement with another, and verify with a third.

**[Try the demo in your browser](https://oioi555.github.io/openspec-webui/)**, no install needed.

[![CI](https://github.com/oioi555/openspec-webui/actions/workflows/ci.yml/badge.svg)](https://github.com/oioi555/openspec-webui/actions/workflows/ci.yml)

![OpenSpec WebUI](https://raw.githubusercontent.com/oioi555/openspec-webui/main/screenshot.png)

## What is this?

[OpenSpec](https://github.com/Fission-AI/OpenSpec) is a spec-driven development workflow for managing specs, proposals, designs, and tasks.

OpenSpec WebUI is a local browser interface for projects that use OpenSpec. Your AI coding tool still creates and updates the files; OpenSpec WebUI helps you review the results, run validation, understand the current change state, and copy the next command to continue the workflow.

## Features

### Review OpenSpec projects

- Projects panel — add, switch, and remove projects from the Explorer, with each project's active changes and task progress updating live, so parallel work stays visible
- Browse `config.yaml`, specs, active changes, and archived changes from the browser
- Review proposals, designs, tasks, and supplemental change files with Markdown preview
- Follow Markdown links: specs and changes open in the app, and local files open in your editor (VS Code, Grok Build, Devin Desktop, Zed, and more)
- Search across all OpenSpec content
- Outline panel on the right: jump between sections of any tab, see which changes touched a spec (History), which specs a change affects, and on the Dashboard the active project's Git state (branch, latest commits, uncommitted files) and setup (OpenSpec skills, tools, Store)
- Timeline — on a time axis, see when each spec first appeared and which changes shaped it, and when each change was started and archived
- Live refresh when files change
- Group supplemental change files by folder/tab

### Validate and track progress

- Run OpenSpec validation from the UI
- View failed, warning, and info validation results in a dedicated panel
- Jump from validation results to the related spec or change
- Track checkbox task progress across changes

### Work with AI coding tools

- Automatically detect configured AI tools for the active repository and surface the optimal next command per tool — use any of your configured tools selectively
- Copy context-aware next commands for the current workflow state (e.g. `/openspec-apply-change` vs `$openspec-apply-change` resolved per detected tool)
- Copy selected text as attributed Markdown quotes for AI prompts

### Other

- UI available in 7 languages (English, Japanese, Portuguese, Spanish, Chinese, French, German)
- Light / dark / system theme support
- Versions page — check WebUI and OpenSpec CLI updates with an update command that matches how the CLI was installed, and see which repositories need `openspec update`

## Install

### Prerequisites

- OpenSpec WebUI runs on Node.js 22.22 or later.
- The [OpenSpec CLI](https://openspec.dev/docs/installation) on your PATH. OpenSpec 2.x installed through npm needs Node.js 22.20 or later (already met by the WebUI requirement); standalone installs (the `openspec install` binary or Homebrew) need no Node.js.

### OpenSpec compatibility

OpenSpec WebUI 2.x is built for **OpenSpec 2.x** (tested with 2.5.0), and OpenSpec 2.x is recommended.

| Feature | OpenSpec 2.x | OpenSpec 1.x |
| -------- | :----------: | :----------: |
| Browse specs and changes, search, validation, task progress | ✓ | ✓ |
| Tool detection and next-command shortcuts | ✓ | ✓ |
| Machine-wide (global) skills and per-repository skill scopes | ✓ | — |
| Project update status from `openspec update --dry-run` | ✓ | — |
| Update command matching the CLI install method (npm, standalone, Homebrew) | ✓ | — |

With OpenSpec 1.x, project update status is estimated from generated skill files, and the Versions page shows the npm update command.

```bash
npm install -g openspec-webui
```

Or use without installing:

```bash
npx openspec-webui
```

## Usage

```bash
openspec-webui [options]
```

### Examples

```bash
# Start with default settings (127.0.0.1:3001, auto-open browser)
openspec-webui

# Use a different port
openspec-webui --port 8080

# Allow access from other devices on the network
openspec-webui --host 0.0.0.0

# Start without opening the browser
openspec-webui --no-open
```

### Options

| Option | Description |
| -------- | ------------- |
| `-p, --port <port>` | Port to listen on (default: 3001) |
| `--host <address>` | Host to bind to (default: 127.0.0.1) |
| `--no-open` | Do not open the browser automatically |
| `-V, --version` | Display version |
| `-h, --help` | Display help |

## Security and permissions

`openspec-webui` is local tooling — it starts a local server, reads OpenSpec project files, runs `openspec` commands, and checks npm for version updates. Project contents are not sent to external services. No install-time lifecycle scripts are used.

## Development

### Requirements

- Node.js >= 22.22

### Commands

```bash
npm install
npm run dev        # Start dev mode (server + frontend watch)
npm run dev -- --host 0.0.0.0 --port 3001 --no-open
npm run build      # Build production assets
npm run build:demo # Build the browser demo into dist-demo/ (Linux or macOS, needs the OpenSpec CLI)
npm run test       # Run unit tests
npm run typecheck  # TypeScript + Svelte diagnostics
```

### Dev mode details

- App URL: `http://127.0.0.1:3001`
- Server code is watched and restarted automatically
- Frontend source changes rebuild `dist-frontend` automatically
- After frontend edits, refresh the browser manually

## License

MIT. See [LICENSE](./LICENSE).

This project is based on [MusicAdam/openspec-viewer](https://github.com/MusicAdam/openspec-viewer), which is licensed under the MIT License.

Third-party package licenses can be found in the included `ThirdPartyNotices.txt`.
