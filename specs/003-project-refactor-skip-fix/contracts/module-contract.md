# Module & Resource Contracts: Project Refactoring & Skip-Wait Fix

**Feature**: `specs/003-project-refactor-skip-fix` | **Date**: 2026-12-19

## 1. Manifest Resource Paths (`manifest.json`)

| Manifest Key | Old Path | New Path |
|---|---|---|
| `side_panel.default_path` | `popup.html` | `src/popup/popup.html` |
| `action.default_popup` | `popup.html` | `src/popup/popup.html` |
| `action.default_icon.*` | `icon.png` | `assets/icons/icon.png` |
| `icons.*` | `icon.png` | `assets/icons/icon.png` |

## 2. Timer Controller Contract (`src/core/timers.js`)

- `waitForInterVideoDelay({ getDelayMs, isStopped, isSkipped, onTick })`:
  - Polls every 250ms using wall-clock `Date.now()`.
  - Returns `{ promise, cancel }`: calling `cancel()` immediately clears the active timeout and resolves `promise`.
- `waitForSlotTarget({ targetTimestamp, isStopped, isSkipped, onTick })`:
  - Polls every 1000ms using wall-clock `Date.now()`.
  - Returns `{ promise, cancel }`: calling `cancel()` immediately clears the active interval and resolves `promise`.
- Repeated calls to `cancel()` are idempotent no-ops.
