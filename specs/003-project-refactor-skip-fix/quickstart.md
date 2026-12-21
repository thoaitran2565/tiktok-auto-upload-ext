# Quickstart Validation Guide: Project Refactoring & Skip-Wait Fix

**Feature**: `specs/003-project-refactor-skip-fix` | **Date**: 2026-12-19

## Prerequisites
1. Open `chrome://extensions` with **Developer mode** enabled.
2. Load/Reload the extension from `D:\Code\extensions\tiktok-auto-upload-ext`.
3. Confirm zero manifest or missing-resource errors in `chrome://extensions` and DevTools console.

## Scenarios

### Scenario 1: Skip Wait in Immediate Mode
1. Select 2 test videos, set delay to `5` minutes, click **Start**.
2. Wait for Video 1 to finish uploading and enter `#delayPanel` countdown (`04:59...`).
3. Click **⚡ Đăng ngay (Bỏ qua chờ)**.
4. **Expected**: `#delayPanel` hides immediately (< 500ms) and Video 2 starts Step 0 upload. Delay input stays `5`.

### Scenario 2: Run Now in Scheduled Mode
1. Switch to **⏰ Hẹn giờ**, select 1 video, create 1 slot 10 minutes in the future, click **Start Lịch**.
2. While `#scheduleProgressPanel` is counting down, click **⚡ Đăng ngay slot này**.
3. **Expected**: Schedule wait panel hides immediately (< 500ms) and Video 1 starts Step 0 upload.

### Scenario 3: Stop / Cancel During Active Wait
1. Start either an immediate delay countdown or a scheduled slot countdown.
2. Click **■ Stop** or **■ Hủy lịch**.
3. **Expected**: Countdown stops immediately, UI transitions to completion/stopped summary without hanging.

### Scenario 4: Rapid Repeated Skip Clicks
1. During `#delayPanel` countdown, click **⚡ Đăng ngay (Bỏ qua chờ)** 3 times rapidly.
2. **Expected**: Only Video 2 starts (no duplicate upload), zero console errors.
