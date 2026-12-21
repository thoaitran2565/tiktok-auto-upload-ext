# Interface Contracts: Auto-Restore Window Toggle

**Feature**: `specs/005-auto-restore-step4` | **Date**: 2026-12-21

## 1. UI Contract (`src/popup/popup.html`)
- Checkbox input: `#autoRestoreStep4Toggle` (`type="checkbox"`, default `checked`).
- Label: `Tự bật cửa sổ ở Bước 4 (nhập hashtag) rồi Minimize lại`.
- Events: `change` -> `saveAutoRestoreStep4(checked)`.

## 2. Storage Contract (`src/core/storage.js`)
- `STORAGE_KEY_AUTO_RESTORE_STEP4 = 'tiktok_auto_upload_auto_restore_step4'`
- `loadAutoRestoreStep4()` -> `Promise<boolean>` (defaults to `true`)
- `saveAutoRestoreStep4(enabled: boolean)` -> `void`

## 3. Workflow Contract (`src/automation/workflow.js`)
- `runStepByStepWorkflow(tabId, base64Data, fileName, fileType, onStep, checkStop, shouldAutoRestoreStep4)`
- `shouldAutoRestoreStep4`: optional `() => boolean` callback evaluated right before Step 4 executes.
