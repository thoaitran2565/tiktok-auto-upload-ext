# Tasks: Project Structure Refactoring & Skip-Wait Bug Fix

**Input**: Design documents from `specs/003-project-refactor-skip-fix/`  
**Prerequisites**: [plan.md](./plan.md) (required), [spec.md](./spec.md) (required), [research.md](./research.md), [data-model.md](./data-model.md), [contracts/module-contract.md](./contracts/module-contract.md), [quickstart.md](./quickstart.md)  
**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `- [ ] [TaskID] [P?] [Story?] Description with file path`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Maps task to user story (e.g., `[US1]`, `[US2]`)
- Exact file paths included in all task descriptions

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Create the target modular directory structure and relocate static assets and companion scripts.

- [X] T001 Create target directories `assets/icons/`, `src/popup/`, `src/core/`, `src/automation/`, `scripts/`, and `scripts/reference/`
- [X] T002 [P] Move `icon.png` to `assets/icons/icon.png`
- [X] T003 [P] Move `auto_tiktok.py` to `scripts/auto_tiktok.py` and `page.html` to `scripts/reference/page.html`

---

## Phase 2: Foundational (Core Reusable Modules)

**Purpose**: Extract shared storage, scheduling, timer, and automation modules that both US1 and US2 depend on.

- [X] T004 [P] Extract storage constants (`STORAGE_KEY_DELAY`, `STORAGE_KEY_SCHEDULE_SLOTS`) and `chrome.storage.local` load/save helpers into `src/core/storage.js`
- [X] T005 [P] Extract slot validation, FIFO video allocation (`allocateVideosToSlots`), and time formatting helpers into `src/core/scheduler.js`
- [X] T006 [P] Extract self-contained TikTok Studio DOM automation functions (`step012_DropFile` through `step9_WaitForUploadPage`) into `src/automation/tiktok-steps.js`
- [X] T007 Implement `runStepByStepWorkflow`, `executeScriptOnTab`, and `convertFileToBase64` in `src/automation/workflow.js` importing steps from `./tiktok-steps.js`

**Checkpoint**: Core storage, scheduler, and automation modules ready.

---

## Phase 3: User Story 1 - Reliable Skip Wait & Cancellation During Countdowns (Priority: P1) 🎯 MVP

**Goal**: Fix the frozen Skip-Wait / Run-Now / Stop / Cancel bug so every wait Promise settles immediately upon user action without hanging.

**Independent Test**: Start a 2-video upload with 5-minute delay (and a 10-minute scheduled slot), click Skip Wait / Run Now / Stop / Cancel, and verify the wait terminates and transitions within 500ms without hanging or duplicating uploads.

- [X] T008 [US1] Create interruptible timer controller in `src/core/timers.js` implementing `waitForInterVideoDelay()` (250ms wall-clock polling) and `waitForSlotTarget()` (1000ms wall-clock polling) with idempotent `cancel()` handlers that clear timers AND invoke stored `resolve()` callbacks immediately
- [X] T009 [US1] Wire `skipDelayBtn`, `skipToSlotBtn`, `cancelScheduleBtn`, and `uploadBtn` (Stop) in `src/popup/popup.js` to call the active timer controller's `cancel()` method so active wait Promises settle immediately in both immediate and scheduled workflows
- [X] T010 [US1] Guard against rapid repeated clicks on `#skipDelayBtn` and `#skipToSlotBtn` in `src/core/timers.js` and `src/popup/popup.js` so `cancel()` is idempotent and never triggers duplicate uploads

**Checkpoint**: Skip Wait, Run Now, Stop, and Cancel settle active countdowns cleanly in < 500ms.

---

## Phase 4: User Story 2 - Professional & Modular Project Directory Structure (Priority: P1)

**Goal**: Separate HTML markup, CSS styles, and ES Module JavaScript into `src/popup/`, update `manifest.json`, and remove obsolete root files.

**Independent Test**: Inspect directory tree to verify clean separation of concerns, and reload extension in `chrome://extensions` with zero missing-resource or module-loading errors.

- [X] T011 [P] [US2] Extract all CSS styles from `popup.html` into `src/popup/popup.css`
- [X] T012 [US2] Create clean `src/popup/popup.html` linking `popup.css` and loading `popup.js` with `<script type="module" src="popup.js"></script>`
- [X] T013 [US2] Refactor `src/popup/popup.js` as an ES Module importing from `../core/storage.js`, `../core/scheduler.js`, `../core/timers.js`, and `../automation/workflow.js` while preserving all existing immediate & scheduled upload behaviors
- [X] T014 [US2] Update `manifest.json` paths (`side_panel.default_path`, `action.default_popup`, `action.default_icon`, `icons`) to point to `src/popup/popup.html` and `assets/icons/icon.png`, and bump version from `"1.4"` to `"1.5"`
- [X] T015 [US2] Remove legacy root files `popup.html` and `popup.js` after verifying migration into `src/popup/`

**Checkpoint**: Clean modular directory structure complete and directly loadable in Chrome Developer Mode.

---

## Phase 5: Polish & Cross-Cutting Concerns

**Purpose**: Final syntax/manifest validation and end-to-end verification.

- [X] T016 Validate `manifest.json` JSON syntax and verify all referenced relative paths (`src/popup/popup.html`, `assets/icons/icon.png`, ES module imports) exist on disk
- [X] T017 Verify all 4 scenarios in `specs/003-project-refactor-skip-fix/quickstart.md` and confirm zero console errors

---

## Dependencies & Execution Order

### Phase Dependencies

```mermaid
flowchart TD
    P1["Phase 1: Setup & File Moves (T001-T003)"] --> P2["Phase 2: Core Modules (T004-T007)"]
    P2 --> P3["Phase 3: US1 - Skip-Wait Bug Fix (T008-T010) [MVP]"]
    P2 --> P4["Phase 4: US2 - Popup Refactor & Manifest (T011-T015)"]
    P3 --> P4
    P4 --> P5["Phase 5: Validation (T016-T017)"]
```

### Parallel Opportunities

- **Phase 1**: `T002` and `T003` can run in parallel after `T001`.
- **Phase 2**: `T004`, `T005`, and `T006` can run in parallel.
- **Phase 4**: `T011` (`popup.css`) can run in parallel with `T008` (`timers.js`).
