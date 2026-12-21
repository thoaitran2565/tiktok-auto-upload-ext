# Implementation Plan: Auto-Restore Window for Hashtag Entry with Toggle Control

**Branch**: `005-auto-restore-step4` | **Date**: 2026-12-21 | **Spec**: [spec.md](./spec.md)

## Summary

Add a persistent toggle switch (`#autoRestoreStep4Toggle`) in the extension UI backed by `chrome.storage.local`. When enabled and Step 4 (`step4_FillCaptionAndHashtag`) begins, `runStepByStepWorkflow` inspects the TikTok tab's containing window via `chrome.windows.get`; if `state === 'minimized'`, it temporarily restores and focuses the window for Step 4 and automatically re-minimizes it in a `finally` block right after Step 4 finishes.

## Technical Context

**Language/Version**: JavaScript (ES2022+ ES Modules), HTML5, CSS3  
**Primary Dependencies**: Chrome Extension APIs (MV3: `chrome.windows`, `chrome.tabs`, `chrome.storage.local`)  
**Storage**: `chrome.storage.local` (`tiktok_auto_upload_auto_restore_step4`)  
**Target Platform**: Google Chrome / Chromium-based browsers (MV3)  

## Constitution Check

- **I. Resilient DOM Automation**: Restoring window guarantees reliable Draft.js focus/hashtag commit when enabled. **PASS**
- **II. Manifest V3 Compliance**: Uses standard `chrome.windows` and `chrome.storage.local` with zero remote code. **PASS**
- **III. Human-Like Execution**: User-controlled toggle switch. **PASS**
- **IV. Fail-Safe State**: `try/finally` ensures re-minimize on error/stop; non-minimized windows are never touched. **PASS**
- **V. Local-First Privacy**: Local preference only. **PASS**

## Project Structure

```text
tiktok-auto-upload-ext/
├── manifest.json                 # Bump version 1.6 -> 1.7
└── src/
    ├── core/storage.js           # Add loadAutoRestoreStep4 / saveAutoRestoreStep4
    ├── automation/workflow.js    # Restore minimized window before Step 4 & re-minimize in finally
    └── popup/
        ├── popup.html            # Add #autoRestoreStep4Toggle switch
        ├── popup.css             # Toggle switch styling
        └── popup.js              # Hydrate/save toggle & pass getter to workflow
```
