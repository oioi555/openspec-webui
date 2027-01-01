# Proposal

## Why

On the first visit the WebUI shows the language of the browser. Browsers set to Portuguese (Portugal), Chinese (Taiwan or Hong Kong), or plain `pt` and `zh` get English instead, although the WebUI has Brazilian Portuguese and Simplified Chinese.

The repository has a function that maps such regional languages to the closest supported one, with tests, but the startup never calls it. The translation library picks the language instead, and it only knows exact matches and the part before the hyphen: `de-AT` becomes `de`, but `pt-PT` finds neither `pt-PT` nor `pt`. The public demo has the same gap, and there the first impression counts most.

## What Changes

- The first visit uses the mapping that already exists: every Portuguese browser language shows Brazilian Portuguese, and every Chinese one shows Simplified Chinese.
- The plain languages `pt` and `zh` are mapped too.
- The browser language is read in one place. The library's own detection and a copy of the mapping in `index.html` are removed, so they cannot disagree again.
- Other languages, the English fallback, and the language selector in Settings stay as they are.

The WebUI saves the language it showed on the first visit. Someone who already opened it and got English keeps English, because a saved English cannot be told apart from a chosen one. They can change it in Settings.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `ui-localization`: add how the first display language follows the browser, which no spec describes yet.

## Impact

- Frontend: `locale.ts`, `i18n.ts`, `index.html`, and the language order in `vite.config.ts` and `scripts/compile-i18n.mjs`. The demo uses the same code.
- No new setting, translation, or dependency. No server change.
