# Research: Project Structure Refactoring & Skip-Wait Bug Fix

**Feature**: `specs/003-project-refactor-skip-fix` | **Date**: 2026-12-19

## 1. Root Cause Analysis: Frozen Skip-Wait & Cancel Controls

### Observed Behavior
Clicking **Skip Wait** (`#skipDelayBtn`), **Run Now** (`#skipToSlotBtn`), **Cancel Schedule** (`#cancelScheduleBtn`), or **Stop** (`#uploadBtn`) during any countdown phase cancels the underlying timer (`clearTimeout` / `clearInterval`) but causes the automation workflow to hang indefinitely—no next video is uploaded and `finalizeAndShowThankYou()` is never reached.

### Root Cause
In `popup.js`:
1. **Inter-video delay loop** (`startImmediateWorkflow` & `startScheduledWorkflow`):
   ```js
   await new Promise(r => {
       activeDelayTimer = setTimeout(r, 250);
   });
   ```
   When `#skipDelayBtn` or Stop is clicked, `clearTimeout(activeDelayTimer)` cancels the timeout callback `r` before it fires, **without calling `r()`**. Because the `Promise` never settles, `await` blocks forever.
2. **Scheduled slot countdown loop** (`startScheduledWorkflow`):
   ```js
   await new Promise((resolve) => {
       const checkCountdown = () => { ... };
       checkCountdown();
       activeScheduleTimer = setInterval(checkCountdown, 1000);
   });
   ```
   When `#skipToSlotBtn`, `#cancelScheduleBtn`, or Stop is clicked, `clearInterval(activeScheduleTimer)` stops `checkCountdown` from ever running again, **without calling `resolve()`**. The `await` blocks forever.

### Decision: Interruptible Timer Controller (`src/core/timers.js`)
- **Decision**: Encapsulate all waitable timers behind an explicit cancellation/resolve handle (`activeWaitResolver`).
- **Mechanism**:
  - Store both the timer ID (`setTimeout` / `setInterval`) and the `Promise` `resolve` callback.
  - Provide `cancelActiveDelay()` and `cancelActiveScheduleWait()` helpers that clear the timer **and immediately invoke the stored `resolve()`** (and null it out idempotently so repeated clicks are safe).
  - Additionally, run the `while` condition check (`!isStopRequested && !isSkipDelayRequested`) immediately after `await` resolves so the loop exits in `< 10ms` instead of waiting up to 250ms/1000ms.
- **Alternatives Considered**:
  - Polling without `clearTimeout`: Would still leave up to 250ms–1000ms lag on skip/cancel and fails SC-001/SC-002 responsiveness on 1000ms slot intervals.

---

## 2. Chrome Extension MV3 Modular Architecture (No-Bundler ES Modules)

### Decision
Use native browser **ES Modules** (`<script type="module" src="popup.js">`) inside `src/popup/popup.html`, splitting the monolithic 1,056-line `popup.js` and 440-line `popup.html` into focused, single-responsibility directories:
- `manifest.json` (at repository root, required by Chrome Developer Mode)
- `assets/icons/icon.png` (static icons)
- `src/popup/` (`popup.html`, `popup.css`, `popup.js`)
- `src/core/` (`storage.js`, `scheduler.js`, `timers.js`)
- `src/automation/` (`workflow.js`, `tiktok-steps.js`)
- `scripts/` (`auto_tiktok.py`, `reference/page.html`)

### Rationale
- Chrome Extension MV3 extension pages (`action.default_popup` and `side_panel.default_path`) natively support ES Modules (`import` / `export`) without requiring Webpack, Vite, or Node.js build steps (satisfying Constitution Principle II & FR-006).
- `chrome.scripting.executeScript({ func })` serializes the passed function via `.toString()`. Keeping all injected DOM functions (`step012_DropFile` through `step9_WaitForUploadPage`) self-contained inside `src/automation/tiktok-steps.js` ensures zero closure dependencies and 100% compatibility with `executeScript`.
- Extracting CSS to `src/popup/popup.css` and logic to `src/core/*` and `src/automation/*` keeps each file small, readable, and maintainable.
