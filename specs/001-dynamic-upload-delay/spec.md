# Feature Specification: Dynamic Upload Delay & Real-Time Completion Estimation

**Feature Branch**: `specs/001-dynamic-upload-delay`

**Created**: 2026-11-04

**Status**: Draft

**Input**: User description: "Thêm tính năng cập nhật thời gian đợi upload video khi đang trong quá trình chạy và update thời gian dự kiến hoàn thành dự trên số video còn lại"

## Clarifications

### Session 2026-11-04
- Q: Khi người dùng thay đổi thời gian delay trong quá trình chạy, giá trị mới có nên được lưu vào bộ nhớ tiện ích để áp dụng cho các phiên tiếp theo không? → A: Option A: Tự động lưu vào `chrome.storage.local` để áp dụng cho cả các phiên sau.
- Q: Trong giai đoạn đang đếm ngược chờ đăng video tiếp theo, tiện ích có nên cung cấp thêm nút thao tác nhanh "Bỏ qua chờ / Đăng ngay" (Skip Wait) trực tiếp trên giao diện không? → A: Option A: Có nút "Đăng ngay" (Skip) trên bảng đếm ngược để bỏ qua lần chờ này mà không đổi cấu hình delay.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Real-Time Delay Adjustment During Batch Execution (Priority: P1)

As a content creator uploading a batch of videos, I want to adjust the delay duration between video uploads while the upload process is actively running, so that I can fine-tune posting intervals dynamically without canceling or restarting the batch.

**Why this priority**: This is the core capability requested by the user. Stopping and restarting an active upload queue wastes time, risks duplicate posts on TikTok Studio, and loses active batch progress.

**Independent Test**: Can be fully tested by selecting 3 videos with an initial 5-minute delay, starting the upload, changing the delay input to 2 minutes while Video 1 is uploading, and verifying that the countdown after Video 1 uses the updated 2-minute duration.

**Acceptance Scenarios**:

1. **Given** a batch upload is actively running, **When** the user edits the delay input to a new value (e.g., from 5 to 2 minutes), **Then** the new delay value is stored and applied to all subsequent inter-video wait intervals.
2. **Given** the extension is currently in the countdown delay phase between videos, **When** the user changes the delay value, **Then** the active countdown timer immediately adjusts its remaining time based on the new duration.
3. **Given** the extension is in the countdown delay phase, **When** the user reduces the delay to an amount less than the time already elapsed, **Then** the countdown terminates immediately and the system proceeds to upload the next video.
4. **Given** the extension is currently displaying the countdown delay timer, **When** the user clicks the "Skip Wait" (Đăng ngay) button, **Then** the countdown terminates immediately and the system proceeds to upload the next video while preserving the configured delay setting for subsequent videos.

---

### User Story 2 - Dynamic Estimated Completion Time Based on Remaining Videos (Priority: P1)

As a content creator monitoring an upload queue, I want the estimated completion time badge (`Done: HH:MM`) to continuously recalculate based on the remaining unposted videos and the current delay setting, so that I always see an accurate projected finish time.

**Why this priority**: Essential feedback loop. As videos complete or delay settings change, an outdated completion estimate misleads users and undermines trust in the automation.

**Independent Test**: Can be fully tested by starting a 4-video batch with 2-minute delay, verifying the initial estimate, then observing that upon completion of Video 1 and Video 2, the badge recalculates based only on remaining videos, and that changing the delay immediately shifts the projected completion time.

**Acceptance Scenarios**:

1. **Given** an active batch upload of N videos, **When** video K finishes processing and posting, **Then** the estimated completion time automatically recalculates using the remaining `(N - K)` videos and current clock time.
2. **Given** an active upload run, **When** the user modifies the delay input, **Then** the estimated completion time badge immediately updates to reflect the new delay multiplied by the remaining inter-video intervals.
3. **Given** the final video in the queue is currently uploading, **When** viewing the estimated completion badge, **Then** the estimated time reflects only the single video's processing duration with 0 future delay intervals.

---

### User Story 3 - Visual State Management & Safe Input Locking (Priority: P2)

As a user, I want the delay control to remain interactive and visible during batch execution while file selection controls are locked, so that I do not accidentally disrupt the file queue while adjusting settings.

**Why this priority**: Safeguards queue integrity while keeping the runtime customization accessible and intuitive.

**Independent Test**: Can be fully tested by inspecting the popup during active upload: the file picker button is disabled/locked, the delay input remains focused/editable, and the progress panels stay organized.

**Acceptance Scenarios**:

1. **Given** an upload session is running, **When** viewing the controls, **Then** the delay input remains accessible, interactive, and distinct from disabled controls.
2. **Given** an upload session is running, **When** trying to click the file selection button, **Then** the action is prevented or disabled to avoid corrupting the active batch queue.
3. **Given** the batch completes or is stopped by the user, **Then** all inputs revert to their full interactive state.

---

### Edge Cases

- **User enters 0 or negative delay while running**: If the user enters `0`, subsequent countdowns are skipped (immediate transition to next video), and the countdown timer does not freeze or throw errors. Negative values are automatically sanitized to 0.
- **User clears the input field mid-edit**: While typing (field is temporarily blank or NaN), the system retains the previous valid value for calculation without displaying `Done: NaN:NaN`.
- **Delay reduced below elapsed countdown**: If 60 seconds have elapsed in a 120-second delay, and the user enters 0.5 minutes (30 seconds), the system recognizes that 60s >= 30s and immediately transitions to the next video without waiting further.
- **Queue with only 1 video remaining**: When only 1 video remains, the delay input change affects future batches, but the remaining completion time reflects only that video's upload/processing time with zero delay additions.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The system MUST maintain the delay duration input accessible and editable during active batch execution.
- **FR-002**: The system MUST read the current delay setting dynamically before initiating each inter-video wait cycle, ensuring real-time modifications take effect immediately.
- **FR-003**: The system MUST dynamically adjust any currently active countdown when the delay input changes during the delay phase.
- **FR-004**: If the runtime delay is adjusted to a duration shorter than the time already spent waiting in the current cycle, the system MUST terminate the countdown immediately and proceed to the next video.
- **FR-005**: The system MUST recalculate and update the estimated completion time badge (`Done: HH:MM`) after every successfully uploaded video, based on the remaining unposted video count.
- **FR-006**: The system MUST recalculate and update the estimated completion time badge immediately whenever the delay input value is changed by the user, whether the session is idle or actively running.
- **FR-007**: The estimated completion time calculation MUST use the formula: `Estimated Finish = Now + (Remaining Videos * Estimated Processing Time Per Video) + (Max(0, Remaining Videos - 1) * Current Delay Duration)`.
- **FR-008**: The system MUST sanitize delay inputs at runtime, treating invalid, blank, or negative inputs as 0 or retaining the last valid duration without causing calculation errors.
- **FR-009**: The system MUST lock the file upload picker while a batch is executing to prevent altering the active queue array during iteration.
- **FR-010**: The system MUST persist any newly entered delay value to local extension storage (`chrome.storage.local`) upon change and restore it when the popup is opened, ensuring persistent user preferences across sessions.
- **FR-011**: The system MUST provide a "Skip Wait" (Đăng ngay) button within the delay countdown panel, enabling users to immediately bypass the current waiting interval without modifying or resetting the configured delay setting for future videos.

### Key Entities

- **Upload Queue Session**: Represents the active upload queue. Attributes include: `totalVideos` (number of selected videos), `currentIndex` (index of current video being processed, 0 to N-1), `remainingVideos` (`totalVideos - currentIndex - 1` or `totalVideos - completedCount`), `isRunning` (boolean).
- **Runtime Delay Controller**: Manages inter-video pacing. Attributes include: `configuredDelayMinutes` (current value from UI input), `activeRemainingMs` (milliseconds left in current countdown), `activeTimerHandle` (timeout/interval reference), `persistedInStorage` (synced to `chrome.storage.local`).
- **Estimated Completion Clock**: Displays projected finish time. Attributes: `badgeElement` (DOM node), `projectedTimestamp` (Date object), `formattedTime` (`Done: HH:MM`).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% of runtime delay modifications take effect without requiring the user to stop, pause, or restart the active queue.
- **SC-002**: Estimated completion time displays update within 100 milliseconds following any input change or video completion event.
- **SC-003**: Zero instances of `NaN`, negative numbers, or invalid date strings displayed in the completion time badge or countdown timer across all user input actions.
- **SC-004**: Batch progress and uploaded file tracking remain completely accurate, ensuring no duplicate uploads or dropped videos when adjusting delay settings during execution.
- **SC-005**: Activating the "Skip Wait" action triggers the subsequent video upload within 200 milliseconds while leaving the configured delay setting intact.

## Assumptions

- Average upload and processing duration per video on TikTok Studio remains estimated at 1.5 minutes (`processingTimePerVideoMins = 1.5`), consistent with the current implementation baseline.
- Inter-video delay applies strictly between videos; no delay is applied after the final video in the batch.
- Local system clock is trusted for computing the target completion time in `HH:MM` 24-hour format.

