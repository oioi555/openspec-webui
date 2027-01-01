# Design

## Context

The translation runtime asks a list of strategies for the language: first the app's own one, which returned only the saved language, then the library's `preferredLanguage`, then the base language. `resolveBootstrapLocale()` in `locale.ts` covers saved and browser language with the regional mapping, but only its tests call it. The runtime saves the first language it finds.

## Goals / Non-Goals

**Goals:** one function decides the language, and the test goes through the compiled runtime that the app uses.

**Non-Goals:** new translations, a separate Traditional Chinese or European Portuguese, a change to how the language is saved.

## Decisions

**The app's strategy returns `resolveBootstrapLocale()`.** It always has an answer, so `preferredLanguage` is never reached and is removed from both places that configure the runtime. `baseLocale` stays for code that runs without a browser, such as tests. Adding `pt-PT` and similar tags to the library's list instead would need an entry and a full set of messages for each of them.

**The inline script in `index.html` no longer sets the language.** It held a third copy of the mapping to set `<html lang>` while the page is still empty. The startup sets the same attribute before it draws anything, so the copy is removed rather than kept in step. The script still sets the theme, which does affect the empty page.

**The strategy moves to `locale.ts`.** That file has no Svelte or runtime imports, so a plain unit test can register the strategy with the compiled runtime and ask it for the language. The old tests passed because they called the helper directly.

**Map by the part before the hyphen.** One table from language to translation replaces the seven comparisons in `normalizeLocaleTag()` and covers plain `pt` and `zh`.

**Keep a saved English.** The runtime saved it for affected users on their first visit. Replacing it would also override people who chose English on purpose.

## Risks / Trade-offs

- [Readers of Traditional Chinese may prefer English over Simplified Chinese] → The language selector is one click away in Settings, and the choice is kept.
