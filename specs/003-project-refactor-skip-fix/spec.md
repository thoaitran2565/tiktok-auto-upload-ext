# Feature Specification: Project Structure Refactoring & Skip-Wait Bug Fix

**Feature Branch**: `specs/003-project-refactor-skip-fix`

**Created**: 2026-12-19

**Status**: Ready for Planning

**Input**: User description: "Tái cầu trúc lại thư mục dự án, tạo cấu trúc thư mục chuyên nghiệp và rõ ràng. Kiểm tra và sửa lỗi khi bấm nút bỏ qua thời gian chờ nó không chuyện gì xảy ra hết, không đăng video cũng không còn hoạt động gì luôn"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Reliable Skip Wait & Cancellation During Countdowns (Priority: P1)

As a content creator running a batch or scheduled video upload, when I click the "Skip Wait" ("Đăng ngay (Bỏ qua chờ)") button during an inter-video delay or the "Run Now" ("Đăng ngay slot này") button during a scheduled slot wait, I want the countdown to stop immediately and the next video upload to begin right away, so that the automation never freezes or stalls.

**Why this priority**: Critical bug fix. Currently, clicking the skip-wait button leaves the extension completely unresponsive—the countdown stops, no video is uploaded, and no further actions occur, forcing the user to abandon the batch.

**Independent Test**: Can be tested by starting a 2-video upload with a 2-minute delay (and separately a scheduled slot waiting 5 minutes), clicking the skip-wait button during the countdown, and verifying that the countdown panel closes immediately and the next video's upload workflow starts within 1 second.

**Acceptance Scenarios**:

1. **Given** an active immediate batch upload is in the inter-video delay countdown phase, **When** the user clicks "Skip Wait" ("Đăng ngay (Bỏ qua chờ)"), **Then** the delay panel closes immediately and the next video begins uploading without stalling.
2. **Given** an active scheduled upload session is waiting for a future slot's start time, **When** the user clicks "Run Now" ("Đăng ngay slot này"), **Then** the schedule wait panel closes immediately and the slot's first video begins uploading without stalling.
3. **Given** the extension is in either an inter-video delay countdown or a scheduled slot countdown, **When** the user clicks "Stop" or "Cancel Schedule" ("Hủy lịch"), **Then** the countdown terminates cleanly, the session exits gracefully, and the user sees the completion/stopped summary.
4. **Given** the user clicks "Skip Wait" multiple times rapidly in succession, **When** transitioning to the next video, **Then** the system handles it safely without duplicating uploads or throwing errors.

---

### User Story 2 - Professional & Modular Project Directory Structure (Priority: P1)

As a developer maintaining and extending the TikTok Studio Auto Uploader project, I want the project files organized into a clean, professional, and modular directory structure, so that UI layouts, styling, core scheduling/queue logic, page automation steps, static assets, and companion scripts are clearly separated and easy to navigate.

**Why this priority**: Essential for maintainability. Currently, all source files, styles, markup, logic, icons, and standalone scripts sit flat in the repository root with a single monolithic script file exceeding 1,000 lines, making maintenance and debugging error-prone.

**Independent Test**: Can be tested by inspecting the repository directory tree to verify logical separation of assets, UI, core modules, automation modules, and companion scripts, and loading the extension in Chrome Developer Mode to confirm all features work identically with zero missing file or path errors.

**Acceptance Scenarios**:

1. **Given** the repository root, **When** inspecting the folder layout, **Then** extension metadata remains accessible at the root for direct browser loading while source code, styles, static assets, and companion scripts are grouped into dedicated, clearly named directories.
2. **Given** the refactored modular structure, **When** loading the extension in the browser (both Action Popup and Side Panel), **Then** all UI views, icons, styles, and upload workflows load and execute without broken references or missing asset errors.
3. **Given** the separation of concerns across modules, **When** a developer needs to locate UI styling, queue/schedule management, or web-page automation steps, **Then** each responsibility resides in its own dedicated, well-named file.

---

### Edge Cases

- **Skipping wait on the final video or final slot**: If a skip action is triggered on the last pending wait, the system transitions cleanly into uploading the final video/slot and then completes the session normally.
- **Stopping immediately after skipping**: If the user clicks "Stop" right after clicking "Skip Wait", the workflow respects the stop request and halts before starting the next upload.
- **Browser extension reload after restructuring**: Moving icons, stylesheets, or scripts into subdirectories must update all internal references so the browser extension loads cleanly with zero missing-resource errors.
- **Unused or legacy files**: Any orphaned or superseded files at the root are either placed in their appropriate directory or documented clearly without breaking existing extension functionality.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: When the user activates "Skip Wait" ("Đăng ngay (Bỏ qua chờ)") during an inter-video delay, the system MUST immediately exit the wait state and proceed to upload the next video in the queue.
- **FR-002**: When the user activates "Run Now" ("Đăng ngay slot này") during a scheduled slot countdown, the system MUST immediately exit the wait state and proceed to execute that slot's video uploads.
- **FR-003**: When the user activates "Stop" or "Cancel Schedule" ("Hủy lịch") during any active wait or countdown, the system MUST cleanly terminate the wait state and transition to session finalization without hanging.
- **FR-004**: Rapid or repeated clicks on skip or cancel controls MUST NOT cause duplicate video uploads, orphaned background timers, or unhandled errors.
- **FR-005**: The project directory MUST be reorganized into a clear, professional structure separating extension configuration, user interface views/styles, application logic modules, static assets (icons), and companion scripts.
- **FR-006**: The extension root MUST remain directly loadable in browser developer mode without requiring an external build step, with all manifest and page resource paths updated to match the new directory structure.
- **FR-007**: All existing capabilities—including immediate batch upload, dynamic runtime delay adjustment, real-time completion estimation, and multi-slot scheduled uploads—MUST continue functioning identically after restructuring.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% of "Skip Wait" and "Run Now" actions transition out of the wait state and initiate the next video upload within 500 milliseconds, with 0% occurrence of frozen or stalled sessions.
- **SC-002**: 100% of "Stop" and "Cancel Schedule" actions during an active countdown cleanly halt the session and restore/finalize the UI within 500 milliseconds.
- **SC-003**: 100% of extension screens (Popup, Side Panel) and icons load with zero missing-file or resource-not-found errors after directory restructuring.
- **SC-004**: Every core concern (UI markup, styling, queue/schedule orchestration, storage/state, and page automation steps) is isolated into a dedicated directory/module, reducing the root directory to top-level configuration and documentation files.

## Assumptions

- The extension continues to run directly from source in Chrome Developer Mode without a bundler or compilation step.
- Companion scripts (such as standalone automation scripts) remain in the repository under a dedicated scripts directory rather than being deleted.
- Existing `chrome.storage.local` keys (`tiktok_auto_upload_delay_minutes` and `tiktok_auto_upload_schedule_slots`) are preserved so user preferences are not lost during the refactor.
