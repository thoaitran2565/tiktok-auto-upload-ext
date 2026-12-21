# Quickstart Validation Guide: Auto-Restore Window for Step 4

**Feature**: `specs/005-auto-restore-step4` | **Date**: 2026-12-21

## Scenarios

### Scenario 1: Toggle ON + Minimized Browser
1. Reload extension (`v1.7`), confirm `#autoRestoreStep4Toggle` is ON by default.
2. Select 1 short video, click **Start**, and immediately **minimize** Chrome.
3. **Expected**: At Step 4, Chrome restores to normal view, inserts all hashtags, and immediately minimizes back down after Step 4 completes. Video posts with all hashtags.

### Scenario 2: Toggle ON + Normal (Non-Minimized) Browser
1. Keep Chrome open/normal (not minimized) with toggle ON.
2. **Expected**: Step 4 runs normally and Chrome stays open (does NOT minimize).

### Scenario 3: Toggle OFF + Minimized Browser
1. Turn `#autoRestoreStep4Toggle` OFF, close and reopen the panel to confirm OFF persists.
2. Start upload and minimize Chrome.
3. **Expected**: Chrome stays minimized throughout Step 4.
