# Design

## Context

See proposal.md for the motivation.

- Svelte 5.61.0 changed how an effect that writes its own dependency is rescheduled. Every main tab publishes its outline from an effect, and `publish` read `state.contents` to build the new object. With 5.60.2 the loop stayed hidden. From 5.61.0 every main tab reports `effect_update_depth_exceeded`. Unit tests and type checks do not run effects, so only a browser shows it.
- `npm audit` lists the same 7 development-only findings as before.

## Goals / Non-Goals

**Goals:**

- Ship the security fixes, with no visible change and no new warnings in typecheck or build output.

**Non-Goals:**

- Clearing the accepted development-only audit findings.

## Decisions

- **Read the old outline contents with `untrack`.** The store is the one place that knows the read is not a dependency, so the five calling views stay unchanged. Holding Svelte at 5.60.2 would only postpone the problem.
- **Use the official migration (`sv migrate const`) for the tags.** The compiled output of 16 of the 21 components is identical before and after. Four differ only in wrapping a prop read in a function, and one is the `class` change.
- **Migrate in the same change as the update.** Otherwise the update alone would add 57 warnings to every typecheck.

## Risks / Trade-offs

- [Another effect depends on what it writes] → Walk through every panel and main tab in a headless browser and require zero console errors.
- [A component library update changes the layout] → Compare screenshots and page text of the old and new builds.
