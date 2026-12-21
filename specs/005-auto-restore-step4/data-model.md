# Data Model: Auto-Restore Window Toggle & Lifecycle

**Feature**: `specs/005-auto-restore-step4` | **Date**: 2026-12-21

## Storage Entity
- Key: `tiktok_auto_upload_auto_restore_step4`
- Type: `boolean` (default: `true`)

## Step 4 Window Lifecycle

```mermaid
stateDiagram-v2
    [*] --> CheckToggle: Step 4 starts
    CheckToggle --> RunStep4Direct: Toggle OFF
    CheckToggle --> InspectWindow: Toggle ON
    InspectWindow --> RunStep4Direct: win.state != "minimized"
    InspectWindow --> RestoreWindow: win.state == "minimized"
    RestoreWindow --> RunStep4AndReMinimize: state="normal", focused=true (+350ms settle)
    RunStep4AndReMinimize --> ReMinimizeWindow: finally -> state="minimized"
    RunStep4Direct --> [*]
    ReMinimizeWindow --> [*]
```
