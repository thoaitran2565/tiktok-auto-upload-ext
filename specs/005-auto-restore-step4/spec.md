# Feature Specification: Auto-Restore Window for Hashtag Entry with Toggle Control

**Feature Branch**: `specs/005-auto-restore-step4`

**Created**: 2026-12-21

**Status**: Ready for Planning

**Input**: User description: "Cho Extension tự bật cửa sổ lên đúng lúc Bước 4 rồi tự Minimize lại, nhưng phải cho công tắc để bật tắt tính năng này"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Automatic Window Restore & Re-Minimize Around Caption/Hashtag Entry (Priority: P1)

As a content creator running TikTok batch uploads with the browser minimized, when the toggle is enabled and the workflow reaches Step 4 (caption and hashtag entry), I want the extension to automatically bring the minimized browser window back to view just long enough to enter and confirm the hashtags, and then automatically minimize it again right after Step 4 completes, so that hashtags are reliably applied while my screen stays clear during upload and delay periods.

**Why this priority**: Solves the minimized-window hashtag failure cleanly without requiring extra monitors or debugging banners, while keeping the browser out of the way for 95% of the batch duration.

**Independent Test**: Enable the toggle, start an upload, minimize the browser window during Steps 0–3, and observe that when Step 4 begins, the window restores to normal view, enters all hashtags, and automatically minimizes back down as soon as Step 4 finishes.

**Acceptance Scenarios**:

1. **Given** the auto-restore toggle is **ON** and the browser window is **minimized** when Step 4 begins, **When** Step 4 executes, **Then** the extension restores and focuses the browser window so hashtags can be entered reliably.
2. **Given** the window was restored by the extension for Step 4, **When** Step 4 completes (whether hashtags succeeded or failed), **Then** the extension automatically minimizes the browser window back to its previous minimized state before proceeding.
3. **Given** the auto-restore toggle is **ON** and the browser window is **already visible/normal** (not minimized) when Step 4 begins, **When** Step 4 completes, **Then** the extension leaves the window open and does **not** minimize it unexpectedly.

---

### User Story 2 - Toggle Switch to Enable or Disable Auto-Restore Behavior (Priority: P1)

As a user who sometimes keeps the browser open on a virtual desktop or second screen and other times minimizes it on a single screen, I want an easily accessible toggle switch in the extension panel to turn this auto-restore behavior on or off, and have my choice remembered across sessions.

**Why this priority**: Directly requested by the user. Users need control to disable window popping when running on a dedicated screen or virtual desktop.

**Independent Test**: Toggle the switch ON/OFF in the extension UI, close and reopen the panel, verify the saved toggle state persists, and confirm that when OFF, the minimized window is never restored during Step 4.

**Acceptance Scenarios**:

1. **Given** the extension panel is open, **When** viewing the settings area, **Then** a clear toggle switch labeled for auto-restoring the window at Step 4 is visible and interactive.
2. **Given** the user flips the toggle ON or OFF, **When** they close and reopen the extension panel, **Then** the toggle preserves the last selected state.
3. **Given** the toggle is **OFF** and the browser window is minimized, **When** Step 4 runs, **Then** the extension does **not** restore or alter the browser window state.

---

### Edge Cases

- **Window not minimized before Step 4**: If the user did not minimize the window (e.g., it is open on a second monitor or virtual desktop), the extension must not minimize it after Step 4.
- **Upload stopped or error during Step 4**: If Step 4 fails or the user stops the workflow while the window was temporarily restored, the extension still cleans up properly and restores the minimized state if appropriate.
- **Multiple browser windows open**: Only the specific browser window containing the active TikTok Studio upload tab is restored and re-minimized, leaving other windows untouched.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The extension UI MUST provide a toggle switch allowing users to enable or disable automatic window restore/re-minimize during Step 4.
- **FR-002**: The system MUST persist the toggle state in local extension storage and restore it automatically when the panel opens.
- **FR-003**: When the toggle is enabled and Step 4 begins, the system MUST inspect the current state of the browser window hosting the active TikTok Studio tab.
- **FR-004**: If that browser window is minimized when Step 4 begins (and the toggle is enabled), the system MUST restore/focus the window prior to entering hashtags, and MUST automatically re-minimize that same window immediately after Step 4 finishes.
- **FR-005**: If that browser window is NOT minimized when Step 4 begins, the system MUST NOT minimize it after Step 4 finishes.
- **FR-006**: When the toggle is disabled, the system MUST NOT change the browser window state during Step 4.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% of minimized uploads with the toggle enabled restore the window for Step 4, apply all hashtags, and re-minimize within 1 second of Step 4 finishing.
- **SC-002**: 0% of non-minimized windows are unexpectedly minimized after Step 4 completes.
- **SC-003**: Toggle preference persists across 100% of panel close/reopen cycles.

## Assumptions

- Default toggle state for new users is enabled (`true`) or clearly visible so users immediately know they can turn it on/off.
- The extension operates on the active TikTok Studio tab's containing browser window.
