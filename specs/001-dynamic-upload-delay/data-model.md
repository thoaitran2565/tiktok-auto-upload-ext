# Data Model: Dynamic Upload Delay & Real-Time Completion Estimation

**Feature**: `specs/001-dynamic-upload-delay`  
**Date**: 2026-11-04  
**Status**: Complete

---

## 1. Entities & Data Structures

### Entity 1: Runtime Delay Controller (`DelayControllerState`)
Manages the pacing interval between successive video uploads and tracks active countdown progress.

| Field | Type | Description | Default / Constraints |
|---|---|---|---|
| `configuredDelayMinutes` | `number` | Desired delay in minutes between video uploads | Default: `5.0`. Constraint: $\ge 0$. |
| `isCountingDown` | `boolean` | True if currently waiting between two video uploads | Default: `false` |
| `delayStartTime` | `number` (timestamp) | Epoch timestamp (ms) when current delay began | Nullable when not counting down |
| `activeRemainingMs` | `number` | Remaining milliseconds in the current countdown | Constraint: $\ge 0$ |
| `isSkipDelayRequested` | `boolean` | Flag set when user triggers "Skip Wait" (Đăng ngay) | Reset to `false` at start of each delay |
| `activeTimerHandle` | `number \| null` | Handle returned by `setTimeout` for wakeup | Cleared when delay ends or is aborted |

#### State Transitions
```mermaid
stateDiagram-v2
    [*] --> Idle: Extension Loaded / Delay Hydrated
    Idle --> VideoUploading: User Clicks Start
    VideoUploading --> DelayCountingDown: Video K Finishes (if K < Total)
    VideoUploading --> Completed: Final Video Finishes
    
    state DelayCountingDown {
        [*] --> ActiveWaiting: delayStartTime recorded
        ActiveWaiting --> ActiveWaiting: User edits delay (recomputes remainingMs)
        ActiveWaiting --> SkipTriggered: User clicks "Skip Wait"
        ActiveWaiting --> DelayExpired: remainingMs <= 0
        SkipTriggered --> [*]
        DelayExpired --> [*]
    }
    
    DelayCountingDown --> VideoUploading: Proceed to Video K+1
    DelayCountingDown --> Stopped: User clicks "Stop"
    VideoUploading --> Stopped: User clicks "Stop"
    Stopped --> Idle
    Completed --> Idle
```

---

### Entity 2: Batch Upload Session State (`UploadSessionState`)
Tracks batch progression and remaining work to drive completion time calculations.

| Field | Type | Description | Constraints |
|---|---|---|---|
| `accumulatedFiles` | `File[]` | List of video files selected by the creator | Length $\ge 0$ |
| `totalVideos` | `number` | Total number of videos in current batch | `accumulatedFiles.length` |
| `currentVideoIndex` | `number` | 0-indexed pointer to currently executing video | $0 \le i < totalVideos$ |
| `remainingVideos` | `number` | Unfinished videos count: `totalVideos - currentVideoIndex` | $\ge 0$ |
| `isRunning` | `boolean` | True if an upload batch is actively executing | Boolean |
| `isStopRequested` | `boolean` | True if user requested batch termination | Boolean |
| `successfullyUploadedFiles` | `string[]` | Filenames of successfully published videos | Array of strings |

---

### Entity 3: Completion Estimate Model (`CompletionEstimate`)
Represents the calculated completion projection displayed in the UI badge.

| Field | Type | Description | Computation / Constraints |
|---|---|---|---|
| `remainingVideos` | `number` | Videos still to be processed | If `!isRunning`: `totalVideos`; else: `totalVideos - currentVideoIndex` |
| `processingPerVideoMins` | `number` | Baseline duration to upload and publish 1 video | Fixed baseline: `1.5` minutes |
| `effectiveDelayMins` | `number` | Current delay setting sanitized | $\max(0, \text{configuredDelayMinutes})$ |
| `totalRemainingMinutes` | `number` | Projected minutes until queue completion | $(\text{remainingVideos} \times 1.5) + (\max(0, \text{remainingVideos} - 1) \times \text{effectiveDelayMins})$ |
| `projectedTimestamp` | `Date` | Exact expected finish datetime | `new Date(Date.now() + totalRemainingMinutes * 60000)` |
| `formattedTime` | `string` | Display string for header badge | `"Done: HH:MM"` (24-hour format) |

---

## 2. Storage Schema (`chrome.storage.local`)

| Storage Key | Value Type | Description | Example |
|---|---|---|---|
| `tiktok_auto_upload_delay_minutes` | `number` | User's preferred inter-video delay duration | `3.5` |

### Validation Rules:
1. `tiktok_auto_upload_delay_minutes` must be a valid finite number.
2. If `val < 0` or `isNaN(val)`, fallback to default `5.0`.
3. Storage write occurs debounced or on input/change events from the UI.

