# Quickstart & Verification Guide: Dynamic Upload Delay & Real-Time Completion Estimation

**Feature**: `specs/001-dynamic-upload-delay`  
**Date**: 2026-11-04

---

## 1. Prerequisites & Setup

1. Open Google Chrome.
2. Navigate to `chrome://extensions/`.
3. Enable **Developer mode** (top-right toggle).
4. Click **Load unpacked** and select the extension root directory:
   `D:\Code\extensions\tiktok-auto-upload-ext`
5. Ensure you are signed into TikTok Studio at `https://www.tiktok.com/tiktokstudio/upload`.

---

## 2. Validation Scenarios

### Scenario 1: Storage Hydration on Startup
1. Open the extension popup or side panel.
2. Observe the default delay value in the input: `5` minutes (or previously saved value).
3. Change the delay to `3.5` minutes.
4. Close the extension popup and re-open it.
5. **Expected Outcome**: The delay input restores and displays `3.5`.

### Scenario 2: Dynamic Completion Time Before Start
1. Select 4 video files using **Choose Files**.
2. Set delay to `2` minutes.
3. Observe the `#estTimeBadge` in the header.
   - Calculation: $4 \times 1.5\text{ min} + 3 \times 2\text{ min} = 6 + 6 = 12\text{ min}$.
   - **Expected Outcome**: Badge displays `Done: HH:MM` corresponding to current clock time + 12 minutes.
4. Change delay to `4` minutes without restarting.
   - Calculation: $4 \times 1.5 + 3 \times 4 = 6 + 12 = 18\text{ min}$.
   - **Expected Outcome**: Badge immediately updates to current clock time + 18 minutes.

### Scenario 3: Real-Time Delay Adjustment During Active Run
1. With 3 videos queued and delay set to `5` minutes, click **Start**.
2. Observe that file selection is disabled while the delay input remains interactive.
3. While Video 1 is uploading (steps 0–9), change the delay to `1` minute.
4. When Video 1 completes, observe the `#delayPanel`.
5. **Expected Outcome**: The countdown begins at `01:00` (or remaining time if adjusted during countdown), proving the runtime delay took effect immediately.

### Scenario 4: Dynamic Completion Recalculation on Video Completion
1. During the 3-video run above, observe the `#estTimeBadge` as Video 1 finishes and Video 2 begins.
2. **Expected Outcome**: The badge recalculates based only on the 2 remaining videos ($2 \times 1.5\text{ min} + 1 \times 1\text{ min} = 4\text{ min}$ from now), shifting the finish time forward.

### Scenario 5: Skip Delay ("Đăng ngay") Button
1. While `#delayPanel` is counting down between videos, click the **Đăng ngay (Bỏ qua chờ)** button.
2. **Expected Outcome**:
   - The countdown terminates immediately (< 200ms).
   - `#delayPanel` disappears, and the workflow for the next video begins immediately.
   - The configured delay input `#delayMinutes` remains at its set value for future intervals.

### Scenario 6: Input Sanitization & Edge Cases
1. Clear the delay input box so it is temporarily empty.
2. **Expected Outcome**: Completion time badge does not show `NaN:NaN`.
3. Enter `0` in the delay input.
4. **Expected Outcome**: Inter-video delay countdown is skipped entirely, proceeding directly to the next video.

