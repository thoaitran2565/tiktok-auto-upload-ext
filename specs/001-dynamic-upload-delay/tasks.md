# Tasks: Dynamic Upload Delay & Real-Time Completion Estimation

**Input**: Design documents from `specs/001-dynamic-upload-delay/`  
**Prerequisites**: [plan.md](./plan.md) (required), [spec.md](./spec.md) (required), [research.md](./research.md), [data-model.md](./data-model.md), [contracts/ui-contract.md](./contracts/ui-contract.md), [quickstart.md](./quickstart.md)  
**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `- [ ] [TaskID] [P?] [Story?] Description with file path`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Maps task to user story (e.g. `[US1]`, `[US2]`, `[US3]`)
- Exact file paths included in all task descriptions

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Verify extension storage permissions and constants setup.

- [X] T001 Confirm `storage` permission in `manifest.json` and declare storage key constant `STORAGE_KEY_DELAY = 'tiktok_auto_upload_delay_minutes'` in `popup.js`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core storage helpers and UI elements that MUST be complete before user story logic begins.

- [X] T002 Implement storage helper functions (`loadSavedDelay()`, `saveConfiguredDelay()`) in `popup.js` to get and set `tiktok_auto_upload_delay_minutes` with validation (`val >= 0`) and fallback default `5.0`
- [X] T003 Add storage hydration on `DOMContentLoaded` in `popup.js` to asynchronously load saved delay into `delayMinutesInput.value` and call `updateEstimatedCompletionTime()`
- [X] T004 [P] Add HTML markup for the "Skip Wait" button `<button type="button" id="skipDelayBtn">Đăng ngay (Bỏ qua chờ)</button>` inside `#delayPanel` in `popup.html`
- [X] T005 [P] Add CSS styling in `popup.html` for `#skipDelayBtn` and `.file-upload-btn.disabled` (`opacity: 0.5; pointer-events: none;`) to support visual input locking

**Checkpoint**: Foundation ready - storage hydration and base DOM elements in place.

---

## Phase 3: User Story 1 - Real-Time Delay Adjustment During Batch Execution (Priority: P1) 🎯 MVP

**Goal**: Creator can modify the delay input at any time during active batch execution, and click "Skip Wait" to immediately bypass the current countdown without altering future intervals.

**Independent Test**: Start a 3-video upload with a 5-minute delay. During the run, change the delay to 2 minutes; verify subsequent delay starts at 2 minutes. Click "Skip Wait" on `#delayPanel`; verify countdown terminates immediately and next video starts.

- [X] T006 [US1] Refactor inter-video delay loop in `popup.js` to dynamic wall-clock timing: record `delayStartTime = Date.now()` and poll every 250ms reading latest `parseFloat(delayMinutesInput.value)`
- [X] T007 [US1] Implement immediate countdown completion in `popup.js` when `remainingMs <= 0` or when user reduces delay below elapsed wait time
- [X] T008 [US1] Bind click event listener on `#skipDelayBtn` in `popup.js` that sets `isSkipDelayRequested = true`, clears `activeDelayTimer`, and immediately advances to the next video upload
- [X] T009 [US1] Update `delayMinutesInput` event listener (`input` and `change`) in `popup.js` to sanitize numeric inputs, save valid numbers to `chrome.storage.local`, and trigger live completion estimate recalculation

**Checkpoint**: User Story 1 is fully functional and testable independently as an MVP.

---

## Phase 4: User Story 2 - Dynamic Estimated Completion Time Based on Remaining Videos (Priority: P1)

**Goal**: The estimated completion time badge (`Done: HH:MM`) continuously recalculates based on remaining unposted videos and current delay setting.

**Independent Test**: Select 4 videos with a 2-minute delay. Verify initial finish time. Once Video 1 finishes, verify finish time updates based on 3 remaining videos. Change delay to 4 minutes; verify finish time immediately shifts further into the future.

- [X] T010 [US2] Refactor `updateEstimatedCompletionTime()` in `popup.js` to calculate `remainingVideos = isRunning ? (accumulatedFiles.length - currentVideoIndex) : accumulatedFiles.length` and compute target timestamp using `Date.now() + ((remainingVideos * 1.5) + (Math.max(0, remainingVideos - 1) * delayMins)) * 60000`
- [X] T011 [US2] Add invocation triggers for `updateEstimatedCompletionTime()` in `popup.js` at the start of each video upload, immediately after each upload completes, and on batch stop
- [X] T012 [US2] Add defensive input sanitization in `updateEstimatedCompletionTime()` in `popup.js` to handle empty strings, negative numbers, or non-numeric input gracefully without rendering `NaN`

**Checkpoint**: User Stories 1 AND 2 work together seamlessly with dynamic countdowns and live completion estimation.

---

## Phase 5: User Story 3 - Visual State Management & Safe Input Locking (Priority: P2)

**Goal**: Lock file upload selector while keeping delay input interactive during batch execution, restoring interactive state upon batch completion or stop.

**Independent Test**: Start a batch upload. Verify `#videoFile` cannot be clicked and `#fileLabel` is visually dimmed with disabled cursor, while `#delayMinutes` remains interactive and editable. Stop or complete the run; verify `#videoFile` and `#fileLabel` return to active state.

- [X] T013 [US3] Implement file input locking in `popup.js`: when `isRunning = true`, set `videoFileInput.disabled = true` and add `disabled` class to `fileLabel`, while keeping `delayMinutesInput.disabled = false`
- [X] T014 [US3] Implement input unlock and state restoration in `popup.js` within `finalizeAndShowThankYou()` and the Stop button handler: re-enable `videoFileInput` and remove `disabled` class from `fileLabel`

**Checkpoint**: All three user stories are complete and integrated.

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Edge case verification, code formatting, and end-to-end validation.

- [X] T015 [P] Verify edge case behavior in `popup.js`: single-video batch (0 delay intervals), delay set to 0 (instant transition), and rapid clicking on `#skipDelayBtn`
- [X] T016 Run end-to-end verification across all 6 scenarios in `specs/001-dynamic-upload-delay/quickstart.md` and confirm zero console errors

---

## Phase 7: Convergence

- [X] T017 Add `delayMinutesInput.addEventListener('change', ...)` in `popup.js` with identical sanitize-and-save logic as the existing `input` listener, so spinner-arrow increments on `input[type="number"]` also persist to `chrome.storage.local` and trigger `updateEstimatedCompletionTime()` per FR-006 and SC-002 (partial)
- [X] T018 Call `updateEstimatedCompletionTime()` inside the 250ms delay polling loop in `popup.js` (after the MM:SS display update) so the `Done: HH:MM` badge reflects the new delay immediately when the user edits the input during an active countdown, satisfying FR-003 and US1/AC2 (partial)
- [X] T019 Bump `manifest.json` version from `"1.2"` to `"1.3"` to reflect the functional upload-workflow change introduced by this feature per the Constitution § Development Workflow versioning rule (partial)
- [X] T020 Review use of deprecated `document.execCommand('copy')` in `finalizeAndShowThankYou()` in `popup.js`; replace with `navigator.clipboard.writeText()` or add an inline comment justifying the fallback if Clipboard API is unavailable in the extension context (unrequested)

---

## Dependencies & Execution Order

### Phase Dependencies

```mermaid
flowchart TD
    P1["Phase 1: Setup (T001)"] --> P2["Phase 2: Foundational (T002-T005)"]
    P2 --> P3["Phase 3: User Story 1 - Live Delay & Skip (T006-T009) [MVP]"]
    P2 --> P4["Phase 4: User Story 2 - Completion Estimation (T010-T012)"]
    P3 --> P5["Phase 5: User Story 3 - Safe Input Locking (T013-T014)"]
    P4 --> P5
    P5 --> P6["Phase 6: Polish & Verification (T015-T016)"]
```

### User Story Dependencies

- **User Story 1 (P1)**: Depends on Foundational Phase (T002-T005). Core MVP.
- **User Story 2 (P1)**: Depends on Foundational Phase (T002-T005). Integrates with US1 delay input listener.
- **User Story 3 (P2)**: Depends on US1 and US2 batch lifecycle events (`isRunning` start and finish).

### Parallel Opportunities

- **Phase 2**: `T004` (HTML markup) and `T005` (CSS styling) can run in parallel with `T002`/`T003` in `popup.js`.
- **Phase 3 & 4**: After Phase 2 completes, `T006-T009` (US1) and `T010-T012` (US2) modify distinct logic functions in `popup.js`.
- **Phase 6**: `T015` (edge case code review) can run in parallel before final end-to-end execution `T016`.

---

## Implementation Strategy

### MVP First (User Story 1 Only)
1. Complete Phase 1 (T001) and Phase 2 (T002-T005).
2. Complete Phase 3 (T006-T009).
3. **STOP and VALIDATE**: Test real-time delay changes and "Skip Wait" button in Chrome.

### Incremental Delivery
1. Foundation + US1 (MVP) -> Working live delay adjustments & skip button.
2. Add US2 -> Live completion time updates as videos complete.
3. Add US3 -> File picker protection during active runs.
4. Polish -> Verification of edge cases against `quickstart.md`.
