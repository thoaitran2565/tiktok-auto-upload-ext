# UI & Event Contract: Dynamic Upload Delay & Real-Time Completion Estimation

**Feature**: `specs/001-dynamic-upload-delay`  
**Date**: 2026-11-04

---

## 1. DOM Elements & State Contract

| Element ID | Tag / Role | Expected Classes / State | Event Listeners | Description |
|---|---|---|---|---|
| `#delayMinutes` | `<input type="number">` | `step="0.5"`, `min="0"` | `input`, `change` | User input for delay duration. Remains enabled and editable during execution. |
| `#estTimeBadge` | `<span>` | Visible when files > 0 | Updated programmatically | Displays estimated completion time (`Done: HH:MM`). |
| `#videoFile` | `<input type="file">` | `disabled` when `isRunning` | `change` | File picker input. Locked during active upload runs. |
| `#fileLabel` | `<label>` | `.disabled` class when running | Click | Label styling corresponding to file picker. |
| `#delayPanel` | `<div>` | `display: block` during delay | None | Panel showing delay timer and skip action. |
| `#delayTimerText` | `<div>` | Updated every 250ms | None | Formatted countdown string (`MM:SS`). |
| `#skipDelayBtn` | `<button type="button">` | Visible inside `#delayPanel` | `click` | Triggers immediate bypass of the active wait interval. |

---

## 2. Event Specifications

### Event: `delayMinutesInput.input`
- **Trigger**: User alters the number in `#delayMinutes`.
- **Payload**: `e.target.value` (string).
- **Handlers**:
  1. Sanitize value: `parsed = parseFloat(val)`.
  2. If valid number $\ge 0$, save to `chrome.storage.local`: `{ tiktok_auto_upload_delay_minutes: parsed }`.
  3. Invoke `updateEstimatedCompletionTime()`.
  4. If currently inside delay loop, the loop's next tick immediately observes the new configured delay.

### Event: `skipDelayBtn.click`
- **Trigger**: User clicks "Đăng ngay (Bỏ qua chờ)" button.
- **Effect**:
  1. Set `isSkipDelayRequested = true`.
  2. Wake up any sleeping `activeDelayTimer` (`clearTimeout(activeDelayTimer)`).
  3. The countdown loop terminates immediately and proceeds to upload the next video.
  4. Configured delay setting in `#delayMinutes` and `chrome.storage.local` is **not** altered.

### Event: `Video Upload Completion`
- **Trigger**: Script workflow step 9 resolves successfully.
- **Effect**:
  1. Increment completed video count.
  2. Invoke `updateEstimatedCompletionTime()`, which recalculates based on remaining videos (`totalVideos - (i + 1)`).

