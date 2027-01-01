# Proposal

## Why

People who find OpenSpec WebUI cannot tell quickly what it is for. The README starts with four activities at once and never says why the WebUI stops at copying a command: so that the work can move between AI tools. Seeing it work would explain this best, but today that needs an install and an OpenSpec project. Other OpenSpec viewers let people try them in the browser.

## What Changes

- Add a demo that runs in the browser without a server or an install, published on GitHub Pages at `https://oioi555.github.io/openspec-webui/`.
- It is the real WebUI with recorded data: this repository's own specs and archived changes, plus two sample changes in progress. This repository has no active change most of the time, and without one the next command, the main point, would not show.
- It shows the next command in the spelling of three AI tools: Claude Code, Codex, and Antigravity CLI.
- Search and validation work. Actions that need the local server, such as adding a project, say that they are not part of the demo.
- A bar names the page as a demo and links to the install instructions.
- The demo is published again after each release, so it matches the version on npm. It can also be published by hand.
- README: start with one sentence that says what the WebUI is for, explain why it does not run agents, and link to the demo.

Not included: a guided tour, a video, live updates in the demo, and changes to the npm or GitHub description.

## Capabilities

### New Capabilities

- `browser-demo`: what the demo shows, what it leaves out, and how it is published.

### Modified Capabilities

None. The installed WebUI behaves as before.

## Impact

- Frontend: requests and the live connection go through a small layer that the demo build replaces. The search function moves to a module without file access.
- New: a script that records the data and builds the demo, two sample changes, a GitHub Actions workflow, and a few texts in seven languages.
- The maintainer has to turn on GitHub Pages once (source: GitHub Actions).
- The npm package does not change in size or content. No new dependency.
