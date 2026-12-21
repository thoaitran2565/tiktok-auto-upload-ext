# Tasks: Auto-Restore Window for Hashtag Entry with Toggle Control

**Input**: Design documents from `specs/005-auto-restore-step4/`  
**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md), [data-model.md](./data-model.md), [contracts/window-contract.md](./contracts/window-contract.md), [quickstart.md](./quickstart.md)

## Format: `- [ ] [TaskID] [P?] [Story?] Description with file path`

---

## Phase 1: Setup & Storage (Foundational)

- [X] T001 [P] Add `STORAGE_KEY_AUTO_RESTORE_STEP4`, `loadAutoRestoreStep4()`, and `saveAutoRestoreStep4()` (default `true`) in `src/core/storage.js`

---

## Phase 2: User Story 2 - Toggle Switch & Persistence (Priority: P1)

**Goal**: User can toggle auto-restore ON/OFF in the UI and the preference persists across panel sessions.

- [X] T002 [P] [US2] Add compact toggle switch markup (`#autoRestoreStep4Toggle`) to `src/popup/popup.html`
- [X] T003 [P] [US2] Add toggle switch CSS styles in `src/popup/popup.css`
- [X] T004 [US2] Hydrate `#autoRestoreStep4Toggle` on startup and persist changes via `chrome.storage.local` in `src/popup/popup.js`

---

## Phase 3: User Story 1 - Auto-Restore & Re-Minimize at Step 4 (Priority: P1) 🎯 MVP

**Goal**: Automatically restore minimized browser window before Step 4 and re-minimize it immediately after Step 4 completes when toggle is ON.

- [X] T005 [US1] Implement `getTabWindowState` / `setWindowState` helpers in `src/automation/workflow.js` using `chrome.tabs.get` and `chrome.windows.get`/`update`
- [X] T006 [US1] Wrap Step 4 in `runStepByStepWorkflow` in `src/automation/workflow.js` to restore (`state: 'normal', focused: true` + 350ms settle) if `shouldAutoRestoreStep4()` is true and `win.state === 'minimized'`, and re-minimize (`state: 'minimized'`) in `finally`
- [X] T007 [US1] Pass `() => autoRestoreStep4Toggle.checked` into `runStepByStepWorkflow` from both immediate and scheduled workflows in `src/popup/popup.js`

---

## Phase 4: Polish & Validation

- [X] T008 [P] Bump extension version from `"1.6"` to `"1.7"` in `manifest.json`
- [X] T009 Validate `manifest.json` JSON syntax and verify scenarios in `specs/005-auto-restore-step4/quickstart.md`
