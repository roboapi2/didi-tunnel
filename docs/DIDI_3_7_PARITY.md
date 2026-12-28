# Didi / Hashem 3.7.0 compatibility ledger

Reference: https://github.com/pdnczone/hashem-panel/releases/tag/v3.7.0 .
The public 3.7.0 tag and main branch contain release notes, documentation and shell installer files. The panel/node Go source is not published in the tag. Therefore this is a behavior-based compatibility effort, not an upstream source merge or a claim of full equivalence.

## Verified baseline

- Didi v3.4.0: original authorized stylesheet assets and compatible styling applied; dashboard layout, endpoint grouping, inventory filtering and existing-data resource markers tested.
- Didi v3.2.11: independently implemented recovery alert cooldown, dev-channel fallback safety and atomic settings updates, documented in CHANGELOG.
- Didi v3.3.0: terminal fullscreen, existing clipboard fallback, RTL and stale inventory handling, documented and tested.
- This change: original presentation-only live tunnel lines, node dots and watchdog switch, modal initial focus, three matching translations, and a conservative read-only online status for a reachable unconfigured node with a known empty setup plan. Existing endpoint set, authentication and service operations remain unchanged.

## Remaining compatibility work

| Area | State | Acceptance criteria |
| --- | --- | --- |
| Visual and RTL polish across existing pages | Partial | Compare supported screens in light/dark and narrow viewports; test readable labels, dialogs and overflow. |
| Translation coverage of existing UI and messages | Partial | Compare existing strings and localize without importing unsupported workflows. |
| Read-only status, alerts and diagnostic presentation | Partial | Fixtures must distinguish an actual failure, an unknown state, an unconfigured online server and recovery; no operational changes. |
| General reliability and performance fixes | Partial | Review the public release descriptions against Didi code; independently implement compatible fixes with local fixture tests before merging. |
| Additional upstream pages and API-dependent capabilities | Missing source | Require authorized backend source or documented API contract and compatibility tests; no new endpoint is assumed to exist. |
| Upstream infrastructure and transport internals | Missing source | Require authorized source and review; no binary reconstruction or blind replacement. |
| Installer and deployment | Separate review | Review public installer changes and their dependency compatibility explicitly; don't replace a working installation with a mismatched bundle. |

## Validation and release

- Small independently reviewable PRs against the current Didi baseline.
- Existing unit/accessibility/browser regressions and full GitHub CI before a production rollout.
- Test against fixture data or an authorized isolated environment; do not enable new server operations merely because upstream UI assets reference them.
- No changes to authentication or entitlements; preserve Didi configuration and existing server services.
- Full source-level parity cannot be verified without the authorized Go source of the target upstream version.
