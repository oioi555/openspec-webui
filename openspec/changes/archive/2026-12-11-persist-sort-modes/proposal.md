## Why

The six Date/Name sort controls forget their choice on every reload, so an operator who prefers another order has to pick it again each time.

## What Changes

- Remember the sort choice of each of the six sort controls in the browser, across reloads and project switches: Projects, Specs, Explorer Active Changes, Explorer Archive, Dashboard Active Changes, and Dashboard Recent Activity.
- Keep today's defaults (Name for Projects and Specs, Date for the other four) until the operator picks another order.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `dashboard-change-sorting`: the shared sorting behavior gains a requirement that sort choices persist.

## Impact

- Frontend only: a small sort-preference store with its own browser storage key, and the six components that hold their sort mode in local state today.
- No server or API changes.
