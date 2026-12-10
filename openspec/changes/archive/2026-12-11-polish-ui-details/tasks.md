## 1. Tooltips

- [x] 1.1 Size the shared tooltip content to its text up to its maximum width; verify a source-assertion test
- [x] 1.2 Use a fixed `Projects` label for the Activity Bar Projects control; verify the Activity Bar test

## 2. Specs panel

- [x] 2.1 Leave out the twistie column when no spec id contains `/`; verify a source-assertion test and that nested trees keep the column

## 3. Dashboard summary cards

- [x] 3.1 Remove the description line from the summary cards and use it as each card's tooltip; verify a source-assertion test for the Validation card
- [x] 3.2 Make the summary cards compact (label over value, icon on the right, Validation badge, Tasks progress along the bottom edge, columns by Dashboard width); verify a source-assertion test and even card heights at three widths in a headless browser
- [x] 3.3 Set one 4px radius through the theme tokens; verify Dashboard, change, spec, Validation, and Settings pages in a headless browser

- [x] 3.4 Leave out the Tasks card below five columns and switch to one compact row below four; verify source-assertion tests and the row at 567px in a headless browser
- [x] 3.5 Show the active change count on the Activity Bar Dashboard icon; verify a source-assertion test and the badge in a headless browser

## 4. Menus

- [x] 4.1 Position dropdown menus against the window with a pure `placeMenu`; verify unit tests for shifting, flipping, and edges, and a source-assertion test

## 5. Integration

- [x] 5.1 Run `npm test`, `npm run typecheck`, and `openspec validate --all --strict`; verify all pass
- [x] 5.2 In a headless browser in Japanese, check the Projects and Explorer tooltips, a flat Specs list, and the summary cards; verify one-line tooltips, no empty column, and even card heights

## Workflow follow-up

- Add further fixes the operator reports before the README screenshot to this change.
- Archive and commit after the operator approves, following `persist-sort-modes`.
