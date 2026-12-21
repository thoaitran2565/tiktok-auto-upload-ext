# Feature Specification: Scheduled Upload Time Slots

**Feature Branch**: `specs/002-scheduled-upload-slots`

**Created**: 2026-11-09

**Status**: Ready for Planning

**Input**: User description: "Thêm tính năng hẹn giờ đăng video. Cho phép chọn khung thời gian để bắt đầu đăng video ví dụ 12h trưa đăng 5 video cách nhau mỗi 10 phút, 17h30 đăng 2 video cách nhau 15 phút"

## Clarifications

### Session 2026-11-09
- Q: Khi người dùng chọn danh sách video và thiết lập nhiều khung giờ đăng, hệ thống nên phân chia các video đã chọn vào từng khung giờ theo cơ chế nào? → A: Option A - Tự động phân bổ tuần tự (FIFO) từ danh sách video đã chọn vào các khung giờ theo thứ tự thời gian.
- Q: Khi người dùng kích hoạt lịch trình mà có khung giờ hẹn có mốc thời gian đã trôi qua so với giờ hiện tại của hệ thống, tiện ích nên xử lý khung giờ đó như thế nào? → A: Option A - Cảnh báo và chặn kích hoạt, yêu cầu cập nhật lại giờ bắt đầu lớn hơn thời gian hiện tại.
- Q: Trong môi trường Chrome Extension Manifest V3, tiện ích nên định hướng người dùng sử dụng giao diện nào để đảm bảo quá trình đếm ngược và hẹn giờ đăng video không bị gián đoạn? → A: Option A - Tập trung vào Side Panel, hiển thị hướng dẫn/khuyến nghị ghim mở Side Panel khi kích hoạt chế độ hẹn giờ để đảm bảo tiến trình chạy liên tục.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Multi-Slot Schedule Setup and Automatic Timed Execution (Priority: P1)

As a content creator managing scheduled posting campaigns, I want to define specific target time slots throughout the day (each with its own start time, video quota, and interval delay), so that the extension automatically waits and posts the specified number of videos at optimal audience engagement hours without manual intervention.

**Why this priority**: Core value of the requested feature. Enables hands-free scheduling across distinct daily time windows (e.g., lunch rush at 12:00 and evening commute at 17:30) with customized inter-video pacing.

**Independent Test**: Can be fully tested by selecting 3 videos, creating Slot 1 (target time 1 minute from now, 2 videos, 1-minute delay) and Slot 2 (target time 5 minutes from now, 1 video, 0 delay), activating the schedule, and verifying that the system waits for Slot 1, uploads 2 videos with 1-minute delay, enters waiting state for Slot 2, and uploads the 3rd video at the second target time.

**Acceptance Scenarios**:

1. **Given** a user with selected video files, **When** they add multiple schedule slots specifying start time (e.g., 12:00), video count (e.g., 5), and inter-video delay (e.g., 10 minutes), **Then** the system validates that the total quota matches or is compatible with the total selected videos.
2. **Given** an active schedule with a future start time, **When** the scheduled time has not yet arrived, **Then** the system displays a clear countdown indicating time remaining until the next scheduled slot begins.
3. **Given** the current clock time reaches a slot's target start time, **When** the system is in active schedule mode, **Then** it automatically initiates uploading the assigned batch of videos using the configured inter-video interval.
4. **Given** a slot completes its assigned video quota, **When** subsequent scheduled slots remain in the queue, **Then** the system transitions into waiting state for the next scheduled slot's start time.

---

### User Story 2 - Video Allocation Across Schedule Slots (Priority: P1)

As a content creator with a batch of prepared videos, I want the system to assign videos from my selected files into the configured schedule slots, so that each time slot receives the exact number of videos intended for that timeframe.

**Why this priority**: Essential companion to scheduling. The system must establish a clear, deterministic contract for how videos from the file queue are mapped to individual time slots.

**Independent Test**: Can be tested by selecting 7 videos, configuring Slot 1 with 5 videos and Slot 2 with 2 videos, and verifying that Videos 1 through 5 are posted in Slot 1, and Videos 6 through 7 are posted in Slot 2.

**Acceptance Scenarios**:

1. **Given** N selected videos and multiple slots whose quotas sum to N, **When** the schedule begins, **Then** videos are allocated sequentially (FIFO) to slots according to their defined order.
2. **Given** the total quota of configured slots exceeds the number of selected videos, **When** the user attempts to activate the schedule, **Then** the system alerts the user and prevents execution until video counts are aligned or adjusted.
3. **Given** the user selects more videos than the sum of slot quotas, **When** the schedule is reviewed, **Then** the system clearly indicates how many videos remain unassigned or allows automatic allocation of excess videos.

---

### User Story 3 - Schedule Monitoring, Instant Triggers, and Cancellation (Priority: P2)

As a user monitoring an active scheduled queue, I want to see the status of all slots (Pending, In Progress, Completed), trigger an upcoming slot immediately if desired, or cancel the schedule safely, so that I maintain full control over my publishing timeline.

**Why this priority**: Essential user feedback and control loop. Users need visibility into upcoming scheduled actions and the ability to intervene without corrupting active or pending batches.

**Independent Test**: Can be tested by configuring a future slot, viewing the status list, clicking "Run Now" to bypass the wait, and observing immediate progression to uploading, or clicking "Cancel Schedule" to cleanly return to idle state.

**Acceptance Scenarios**:

1. **Given** an active schedule with pending slots, **When** viewing the extension interface, **Then** each slot displays its status, scheduled time, assigned video count, and execution progress.
2. **Given** a slot is currently waiting for its scheduled start time, **When** the user clicks a "Run Now" action for that slot, **Then** the system bypasses the wait time and immediately begins uploading that slot's assigned videos.
3. **Given** any active schedule, **When** the user clicks "Stop/Cancel", **Then** scheduled timers are cleared, any ongoing video post finishes gracefully, and the session returns to an editable state.

---

### Edge Cases

- **Target time already passed today**: If a slot's target start time is earlier than the current system time upon activation, the system blocks schedule start and highlights the invalid slot, prompting the user to adjust the time.
- **Browser or extension panel closure during scheduled wait**: Scheduled workflows rely on Chrome's Side Panel remaining open. The UI provides persistent visual status and advice so users keep the Side Panel active alongside TikTok Studio.
- **Video queue allocation**: Videos are allocated strictly in FIFO sequence from the global file selection into configured slots according to each slot's quota.
- **Network or upload failure during a slot**: If an upload fails during a slot, the system logs the failure, attempts remaining videos in that slot according to existing error policies, and preserves subsequent slot timings.
- **Overlapping slot schedules**: If Slot 1's upload duration (videos * processing time + delays) runs past Slot 2's start time, the system completes Slot 1 first, then immediately begins Slot 2 without dropping videos or throwing errors.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Users MUST be able to define, edit, and delete multiple schedule slots, where each slot contains: a target start time (`HH:MM`), a video count quota, and an inter-video wait duration (in minutes).
- **FR-002**: The system MUST allocate selected video files sequentially (FIFO) across configured schedule slots based on the order files were added, assigning the first N files to Slot 1, the next M files to Slot 2, and so on.
- **FR-003**: The system MUST display real-time countdown clocks for the active waiting period (both time remaining until the next slot start, and inter-video delays during an active slot).
- **FR-004**: The system MUST automatically initiate batch uploading when the system clock matches or exceeds the target start time of the next pending slot.
- **FR-005**: The system MUST enforce each slot's configured inter-video delay duration between successive video uploads within that specific slot.
- **FR-006**: When a slot finishes its assigned video quota, the system MUST transition to the next pending slot and wait for that slot's designated start time.
- **FR-007**: Users MUST be able to bypass the waiting countdown of a pending slot and trigger its execution immediately.
- **FR-008**: Users MUST be able to cancel an active schedule at any time, which halts pending slot countdowns and restores interactive controls.
- **FR-009**: The system MUST validate slot configurations before activation, verifying that start times are valid, video counts are positive integers, and total slot quotas match the available video pool.
- **FR-010**: The system MUST validate that all configured slot start times are in the future relative to the current clock time when activating a schedule, and MUST block activation with a clear warning if any slot start time has already passed.
- **FR-011**: The system MUST persist schedule configurations and slot definitions in local storage so that user setup is preserved across panel sessions.
- **FR-012**: The system MUST recommend and facilitate the use of Chrome's Side Panel for scheduled runs, displaying clear visual guidance when active to ensure the panel remains open alongside TikTok Studio.

### Key Entities *(include if feature involves data)*

- **Schedule Slot**: Represents a planned publishing window. Key attributes: `id` (unique identifier), `startTime` (target execution time in `HH:MM`), `videoCount` (number of videos to upload), `intervalDelayMinutes` (delay between videos in minutes), `status` (`pending`, `waiting`, `in_progress`, `completed`, `skipped`), `assignedVideoIndices` (references to video files).
- **Schedule Session**: Represents the overall scheduled workflow. Key attributes: `totalSlots` (number of configured slots), `activeSlotIndex` (slot currently running or waiting), `totalVideosScheduled` (sum of all slot quotas), `status` (`idle`, `scheduled`, `running`, `paused`, `completed`).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% of scheduled slots trigger their upload sequence within 2 seconds of reaching their designated start time (when the extension environment remains active).
- **SC-002**: Inter-video pacing within each slot conforms strictly to that slot's configured delay with zero drift across all posts.
- **SC-003**: 0% accidental duplicate uploads or skipped videos across multi-slot schedule execution.
- **SC-004**: Users can set up, validate, and activate a 2-slot publishing schedule with distinct times and delays in under 60 seconds.
- **SC-005**: If a slot upload duration overruns the next slot's scheduled start time, the system seamlessly transitions to the next slot within 500 milliseconds of completing the previous batch without crashing or dropping videos.

## Assumptions

- Users have TikTok Studio open and logged in prior to the scheduled execution time.
- System clock on the user's computer is accurate for comparing target `HH:MM` times.
- Slot execution order is determined by chronological start time.
- Processing and upload time for each video follows the established baseline (~1.5 minutes per video).
