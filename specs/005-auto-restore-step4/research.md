# Research: Auto-Restore Window for Hashtag Entry with Toggle Control

**Feature**: `specs/005-auto-restore-step4` | **Date**: 2026-12-21

## 1. Chrome Windows API (`chrome.windows`) in Manifest V3

- **Decision**: Use `chrome.tabs.get(tabId)` to obtain `tab.windowId`, then `chrome.windows.get(windowId)` to inspect `win.state`, and `chrome.windows.update(windowId, { state: 'normal', focused: true })` / `{ state: 'minimized' }` around Step 4 in `src/automation/workflow.js`.
- **Permissions**: `chrome.windows.get` and `chrome.windows.update` do **not** require any additional manifest permissions beyond standard MV3 APIs.
- **State Preservation Rule**:
  - Only restore and re-minimize when `shouldAutoRestoreStep4()` returns `true` **AND** `win.state === 'minimized'`.
  - Wait ~350ms after restoring to `'normal'` so Chromium completes layout/paint and grants focus to the tab before `step4_FillCaptionAndHashtag` executes.
  - Wrap Step 4 in a `try { ... } finally { ... }` block so that even if Step 4 fails or throws, the window is reliably re-minimized (`chrome.windows.update(windowId, { state: 'minimized' })`) if it was previously minimized.
  - If `win.state !== 'minimized'` (e.g. `'normal'`, `'maximized'`, `'fullscreen'`), do NOT touch the window state before or after Step 4.

## 2. Toggle Persistence

- **Decision**: Store boolean preference under `STORAGE_KEY_AUTO_RESTORE_STEP4 = 'tiktok_auto_upload_auto_restore_step4'` in `chrome.storage.local` via `src/core/storage.js`, defaulting to `true` (enabled) if unset.
- **UI**: Add a compact toggle switch (`#autoRestoreStep4Toggle`) in `src/popup/popup.html` + `src/popup/popup.css` so users can flip it on/off at any time (even mid-batch).
