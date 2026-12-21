# Data Model & Module Architecture: Project Refactoring & Skip-Wait Fix

**Feature**: `specs/003-project-refactor-skip-fix` | **Date**: 2026-12-19

## 1. Interruptible Wait State (`WaitHandle`)

Replaces raw `activeDelayTimer` / `activeScheduleTimer` IDs that could leak unresolved Promises.

| Field | Type | Description |
|-------|------|-------------|
| `timerId` | `number \| null` | Reference returned by `setTimeout` or `setInterval`. |
| `resolve` | `Function \| null` | Stored Promise resolver to settle the active `await` immediately on skip/stop. |

### State Transitions for Skip / Stop

```mermaid
stateDiagram-v2
    [*] --> Waiting: startDelayWait() / startSlotCountdown()
    Waiting --> Settled: Timer expires (remainingMs <= 0)
    Waiting --> Settled: cancelWait() invoked (Skip / Run Now / Stop / Cancel)
    Settled --> [*]: clearTimeout/clearInterval + resolve() + clear handle
```

## 2. Module Dependency Graph

```text
src/popup/popup.html
  ├── src/popup/popup.css
  └── src/popup/popup.js (type="module")
        ├── src/core/storage.js      (STORAGE_KEY_DELAY, STORAGE_KEY_SCHEDULE_SLOTS, load/save helpers)
        ├── src/core/scheduler.js    (allocateVideosToSlots, validateSchedule, getTargetTimestamp)
        ├── src/core/timers.js       (createInterruptibleWait, waitForSlotTarget, waitForInterVideoDelay)
        └── src/automation/workflow.js (runStepByStepWorkflow, convertFileToBase64)
              └── src/automation/tiktok-steps.js (step012..step9 self-contained page functions)
```

## 3. Preserved Storage Keys

- `tiktok_auto_upload_delay_minutes` (number, default `5`)
- `tiktok_auto_upload_schedule_slots` (array of `ScheduleSlot`)
