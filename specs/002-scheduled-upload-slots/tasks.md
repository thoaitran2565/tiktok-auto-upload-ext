# Tasks: Scheduled Upload Time Slots

**Input**: Design documents from `specs/002-scheduled-upload-slots/`  
**Prerequisites**: [plan.md](./plan.md) (required), [spec.md](./spec.md) (required), [research.md](./research.md), [data-model.md](./data-model.md), [contracts/ui-contract.md](./contracts/ui-contract.md), [quickstart.md](./quickstart.md)  
**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `- [ ] [TaskID] [P?] [Story?] Description with file path`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Maps task to user story (e.g., `[US1]`, `[US2]`, `[US3]`)
- Exact file paths included in all task descriptions

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Project initialization, storage constants, and mode state setup.

- [X] T001 Declare storage constant `STORAGE_KEY_SCHEDULE_SLOTS = 'tiktok_auto_upload_schedule_slots'` and initialize scheduler state variables (`currentMode = 'immediate'`, `scheduleSlots = []`, `activeScheduleTimer = null`) in `popup.js`
- [X] T002 [P] Add CSS styles for mode switcher tabs (`#modeSelector`, `#tabImmediate`, `#tabScheduled`), slot cards container (`#slotListContainer`), side panel hint box (`#sidePanelHint`), and schedule progress panel in `popup.html`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core UI structure, storage hydration, and mode toggle mechanism required before story logic begins.

**⚠️ CRITICAL**: Must complete before user story implementation begins.

- [X] T003 [P] Add HTML markup for mode switcher tabs (`#modeSelector`), schedule configuration container (`#scheduleSection`), side panel guidance (`#sidePanelHint`), slot list container (`#slotListContainer`), add slot button (`#addSlotBtn`), and summary badge (`#scheduleSummaryBadge`) in `popup.html`
- [X] T004 [P] Add HTML markup for the scheduled progress panel (`#scheduleProgressPanel`) with countdown timer text (`#nextSlotCountdown`), active slot indicator (`#currentSlotTitle`), skip slot button (`#skipToSlotBtn`), and cancel schedule button (`#cancelScheduleBtn`) in `popup.html`
- [X] T005 Implement storage hydration and persistence functions (`loadScheduleSlots()`, `saveScheduleSlots()`) in `popup.js` to get and set `tiktok_auto_upload_schedule_slots` in `chrome.storage.local` with fallback default slot
- [X] T006 Implement mode switching logic in `popup.js` to toggle between "Đăng ngay" (`#inputSection`) and "Hẹn giờ" (`#scheduleSection`) based on tab clicks, updating button styles and active view

**Checkpoint**: Foundation ready - storage hydration and base DOM elements in place.

---

## Phase 3: User Story 1 - Multi-Slot Schedule Setup and Automatic Timed Execution (Priority: P1) 🎯 MVP

**Goal**: Creator can define multiple schedule slots with target start times, quotas, and delays, and activate a timer that automatically starts uploading when the clock reaches each slot's target time.

**Independent Test**: Configure 2 slots (Slot 1 starting in 1 minute with 2 videos, Slot 2 starting in 5 minutes with 1 video). Activate schedule; verify countdown ticks accurately, Slot 1 triggers automatically at target time, and system transitions to waiting for Slot 2 upon completion.

- [X] T007 [US1] Implement dynamic slot card rendering function `renderSlotCards()` in `popup.js` to display each slot with start time input (`.slot-time`), video count input (`.slot-count`), delay input (`.slot-delay`), and delete button (`.slot-delete-btn`)
- [X] T008 [US1] Implement slot list manipulation event listeners in `popup.js`: add new slot on `#addSlotBtn` click, delete slot on `.slot-delete-btn` click, and auto-save updates on slot input changes
- [X] T009 [US1] Implement drift-free Wall-Clock countdown timer loop `startScheduleCountdownLoop()` in `popup.js` polling every 1000ms, computing `remainingMs = targetTimestamp - Date.now()`, and updating `#nextSlotCountdown` in `HH:MM:SS` format
- [X] T010 [US1] Implement slot execution dispatcher in `popup.js`: when `remainingMs <= 0`, switch UI to upload progress, execute batch upload for the slot's allocated videos, and transition to the next pending slot when quota is reached

**Checkpoint**: User Story 1 is fully functional and testable independently as an MVP.

---

## Phase 4: User Story 2 - Video Allocation Across Schedule Slots (Priority: P1)

**Goal**: System deterministically assigns videos sequentially (FIFO) to configured slots, validates that total slot quota matches total selected files, and rejects start times in the past.

**Independent Test**: Select 7 videos. Configure Slot 1 for 5 videos and Slot 2 for 2 videos; verify quota badge indicates `7/7` green. Attempt to set Slot 1 to 4 videos; verify badge turns red and activation is blocked. Attempt to activate with a start time in the past; verify warning is displayed.

- [X] T011 [US2] Implement sequential FIFO video slicing logic `allocateVideosToSlots()` in `popup.js` that maps files from `accumulatedFiles` into each slot (`assignedVideoStartIndex` to `assignedVideoEndIndex`)
- [X] T012 [US2] Implement real-time quota validation and update `#scheduleSummaryBadge` in `popup.js`: recalculate total configured videos vs. `accumulatedFiles.length` on file selection or slot input change, displaying green when balanced and red when mismatched
- [X] T013 [US2] Implement past-time validation guard in `popup.js`: upon clicking Start Schedule, verify every slot's `startTime` is greater than current system time, blocking execution and highlighting invalid slots if any target time has already passed

**Checkpoint**: User Stories 1 AND 2 work together seamlessly with validated FIFO video distribution.

---

## Phase 5: User Story 3 - Schedule Monitoring, Instant Triggers, and Cancellation (Priority: P2)

**Goal**: Creator can monitor upcoming slots, click "Skip Wait" to immediately trigger a waiting slot, or cancel the schedule safely to return to editable state.

**Independent Test**: Start a schedule with a slot waiting 10 minutes. Click `#skipToSlotBtn` ("⚡ Đăng ngay slot này"); verify countdown terminates and upload starts within 200ms. In another run, click `#cancelScheduleBtn`; verify timer halts and controls return to idle state.

- [X] T014 [US3] Bind click event listener on `#skipToSlotBtn` in `popup.js` that bypasses the active slot wait countdown and immediately triggers batch upload for the current slot's videos
- [X] T015 [US3] Bind click event listener on `#cancelScheduleBtn` in `popup.js` that clears `activeScheduleTimer`, halts scheduled countdowns, resets session state, and restores interactive controls
- [X] T016 [US3] Implement dynamic slot status updates in `popup.js` to update `#currentSlotTitle` and visually mark slots as pending, waiting, in-progress, or completed during schedule execution

**Checkpoint**: All three user stories are complete and integrated.

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Edge case handling, version bump, and end-to-end integration validation.

- [X] T017 [P] Bump extension version from `"1.3"` to `"1.4"` in `manifest.json` per Constitution § Development Workflow versioning rules
- [X] T018 [P] Implement edge case handling in `popup.js`: slot duration overrun (immediate transition to next slot if previous slot finishes past next start time), deletion of all slots, and panel reopen persistence
- [X] T019 Run full manual verification across all 6 scenarios in `specs/002-scheduled-upload-slots/quickstart.md` and confirm zero console errors

---

## Dependencies & Execution Order

### Phase Dependencies

```mermaid
flowchart TD
    P1["Phase 1: Setup (T001-T002)"] --> P2["Phase 2: Foundational (T003-T006)"]
    P2 --> P3["Phase 3: User Story 1 - Multi-Slot Schedule (T007-T010) [MVP]"]
    P2 --> P4["Phase 4: User Story 2 - Video FIFO Allocation (T011-T013)"]
    P3 --> P5["Phase 5: User Story 3 - Monitoring & Controls (T014-T016)"]
    P4 --> P5
    P5 --> P6["Phase 6: Polish & Verification (T017-T019)"]
```

### User Story Dependencies

- **User Story 1 (P1)**: Depends on Foundational Phase (T003-T006). Core MVP capability.
- **User Story 2 (P1)**: Depends on Foundational Phase (T003-T006) and integrates with US1 slot definitions for quota checking.
- **User Story 3 (P2)**: Depends on US1 countdown loop and US2 video allocation to manage live execution state.

### Parallel Opportunities

- **Phase 1**: `T002` (CSS styles in `popup.html`) can run in parallel with `T001` (constants in `popup.js`).
- **Phase 2**: `T003` (HTML markup) and `T004` (progress panel markup) can run in parallel with `T005`/`T006` in `popup.js`.
- **Phase 6**: `T017` (`manifest.json` version bump) can run in parallel with `T018` in `popup.js` before final testing `T019`.

---

## Implementation Strategy

### MVP First (User Story 1 Only)
1. Complete Phase 1 (T001-T002) and Phase 2 (T003-T006).
2. Complete Phase 3 (T007-T010).
3. **STOP and VALIDATE**: Test basic slot countdown and automatic upload trigger in Chrome Side Panel.

### Incremental Delivery
1. Foundation + US1 (MVP) -> Working timed slot countdown and execution.
2. Add US2 -> FIFO video allocation and strict quota/past-time validation.
3. Add US3 -> Skip slot ("Đăng ngay slot này") and schedule cancellation.
4. Polish -> Overrun edge case, version bump to 1.4, and end-to-end verification.
