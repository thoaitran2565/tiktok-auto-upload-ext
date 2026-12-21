# Research & Architectural Decisions: Dynamic Upload Delay & Real-Time Completion Estimation

**Feature**: `specs/001-dynamic-upload-delay`  
**Date**: 2026-11-04  
**Author**: Specification & Architecture Team

---

## 1. Runtime Delay Countdown & Interruption Loop

### Problem
In the existing implementation, delay between videos is computed once before the upload loop as `const delayMs = delayMinutes * 60 * 1000`. The loop uses a fixed `while (remainingTime > 0)` decrementing `waitTime = Math.min(remainingTime, 1000)`. Because `remainingTime` is a local variable calculated before the loop, modifications to `#delayMinutes` in the DOM have no effect on the active countdown or on subsequent iterations. Furthermore, the user had no way to skip the delay without aborting the entire upload batch (`isStopRequested = true`).

### Decision: Wall-Clock Offset Timing with Dynamic Target Evaluation
- Instead of decrementing a fixed milliseconds counter, the countdown loop records `delayStartTime = Date.now()`.
- Every tick (100–250ms interval or 500ms sleep), the loop reads the latest configured delay directly:
  $$\text{currentDelayMs} = \max(0, \text{parseFloat}(\text{delayMinutesInput.value}) \times 60000)$$
  $$\text{elapsedMs} = \text{Date.now()} - \text{delayStartTime}$$
  $$\text{remainingMs} = \text{currentDelayMs} - \text{elapsedMs}$$
- If `remainingMs <= 0` or if `isSkipDelayRequested === true`, the delay loop terminates immediately and proceeds to the next video.
- Format `remainingMs` into `MM:SS` and update `#delayTimerText`.

### Rationale
- **Zero Drift**: Relies on true wall-clock time (`Date.now()`), avoiding timer drift common with repeated `setTimeout` calls.
- **Immediate Responsiveness**: When the user edits the delay input (e.g. from 5 mins to 2 mins), `currentDelayMs` updates immediately on the next 250ms tick. If 2 minutes have already elapsed, it exits instantly.
- **Clean Interruption**: A dedicated boolean flag `isSkipDelayRequested` allows breaking out of the delay loop cleanly without setting `isStopRequested` (which stops the whole batch).

### Alternatives Considered
- *Polling with `setInterval`*: Harder to handle cleanly inside an `async/await` sequential upload workflow; risks memory leaks if popup closes.
- *Resetting the timer on every input change*: Causes the user to wait longer than intended if they increase or decrease the delay multiple times while typing.

---

## 2. Dynamic Estimated Completion Time Calculation

### Problem
The existing `updateEstimatedCompletionTime()` computes `completionTime` once based on `accumulatedFiles.length`. It never recalculates as videos finish uploading or when the delay setting changes during a run.

### Decision: Remaining-Video Projection Model
- Calculation formula:
  $$\text{remainingVideos} = \text{isRunning} \,?\, (\text{accumulatedFiles.length} - \text{currentVideoIndex}) : \text{accumulatedFiles.length}$$
  $$\text{processingTimePerVideoMins} = 1.5$$
  $$\text{remainingDelayIntervals} = \max(0, \text{remainingVideos} - 1)$$
  $$\text{totalRemainingMins} = (\text{remainingVideos} \times \text{processingTimePerVideoMins}) + (\text{remainingDelayIntervals} \times \text{delayMins})$$
  $$\text{projectedCompletion} = \text{new Date}(\text{Date.now()} + \text{totalRemainingMins} \times 60000)$$
- **Trigger Points**:
  1. Input event on `#delayMinutes` (both idle and running).
  2. File selection change on `#videoFile`.
  3. Start of each video processing iteration in the batch loop.
  4. End of each video upload (as soon as step 9 / success confirmation finishes).
  5. State reset on batch stop or completion.

### Rationale
- Gives creators an accurate, live projection of their batch completion time.
- Uses `Date.now()` as the baseline at every calculation point, ensuring no stale time accumulation.

### Alternatives Considered
- *Granular step-by-step time deduction (e.g., subtracting seconds per step 0–9)*: TikTok upload and encoding times vary unpredictably depending on file size and server load. Step-level interpolation adds misleading precision without real-world accuracy. Remaining-video projection is robust and dependable.

---

## 3. Configuration Persistence via `chrome.storage.local`

### Problem
The delay input currently defaults to `5` minutes in HTML. If the user prefers a 2-minute or 10-minute cadence, they must re-enter it every time the popup opens.

### Decision: Asynchronous Local Storage Hydration
- **Storage Key**: `tiktok_auto_upload_delay_minutes`.
- **Hydration on Load**:
  - In `DOMContentLoaded`, call `chrome.storage.local.get(['tiktok_auto_upload_delay_minutes'])`.
  - If a valid positive number is stored, populate `delayMinutesInput.value = storedValue`.
  - If not stored, keep the default `5`.
  - Trigger `updateEstimatedCompletionTime()` after hydration.
- **Persistence on Input**:
  - In `delayMinutesInput`'s `input` / `change` event listener:
    - Sanitize input: `const val = parseFloat(delayMinutesInput.value);`
    - If `!isNaN(val) && val >= 0`, save via `chrome.storage.local.set({ tiktok_auto_upload_delay_minutes: val })`.

### Rationale
- Complies with Constitution Principle IV (Fail-Safe State & Persistence) and Chrome Manifest V3 local storage guidelines.
- Fast, non-blocking asynchronous storage access.

---

## 4. UI Controls & Safety State

### Problem
While uploading, clicking `#videoFile` could corrupt the array while `for (let i = 0; i < totalVideos; i++)` is iterating over `filesArray`. Also, `#delayPanel` had no skip button.

### Decision: Safe Control Locking & Skip Button
1. **File Input Locking**:
   - When batch starts (`isRunning = true`), set `videoFileInput.disabled = true;` and apply visual styling `.file-upload-btn.disabled { opacity: 0.5; pointer-events: none; }`.
   - Leave `#delayMinutes` enabled and interactive (`pointer-events: auto`).
   - When batch ends or is stopped, restore `videoFileInput.disabled = false`.
2. **Skip Delay Button**:
   - Add `#skipDelayBtn` inside `#delayPanel`: `<button type="button" id="skipDelayBtn" class="skip-delay-btn">Đăng ngay (Bỏ qua chờ)</button>`.
   - Event listener sets `isSkipDelayRequested = true`. If `activeDelayTimer` is sleeping, wake it up immediately.

---

## Constitution Compliance Matrix

| Constitution Principle | Requirement | Compliance Analysis | Status |
|---|---|---|---|
| **I. Resilient DOM Automation** | No fragile DOM selectors, reliable waits | Operates strictly in extension popup/side panel; does not alter content script injection contracts | PASS |
| **II. Manifest V3 Compliance** | Sandboxed, no remote code, local storage | Uses standard `chrome.storage.local` and standard browser DOM APIs | PASS |
| **III. Human-Like Execution** | Adjustable pacing, responsive stops | Provides dynamic delay editing and dedicated instant skip without aborting batch | PASS |
| **IV. Fail-Safe State** | Persist settings and progress | Stores delay preference in `chrome.storage.local`; safe against refresh | PASS |
| **V. Local-First Privacy** | Zero external telemetry | All data stays in extension memory and browser local storage | PASS |

