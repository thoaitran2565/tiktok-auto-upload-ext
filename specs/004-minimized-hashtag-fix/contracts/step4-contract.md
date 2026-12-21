# Contract: `step4_FillCaptionAndHashtag` (`src/automation/tiktok-steps.js`)

**Feature**: `specs/004-minimized-hashtag-fix` | **Date**: 2026-12-21

## Input / Output Contract

- **Input**: None (reads active TikTok Studio upload DOM in target tab via `chrome.scripting.executeScript`).
- **Precondition**: Caption editor (`div[data-e2e="caption_container"] div[contenteditable="true"][role="combobox"]`, `div[contenteditable="true"][role="combobox"]`, or `textarea`) exists in DOM.
- **Output**:
  - `{ success: true }`: Only returned when **all** configured hashtags are verified present in `editor.innerText` (case-insensitive).
  - `{ success: false, message: string }`: Returned if editor is missing, not ready, or hashtags could not be verified in `editor.innerText` after retry. Halts `runStepByStepWorkflow` before `step5_ClickPostButton`.
- **Constraint**: Function MUST remain 100% self-contained (no external imports or closure variables) because `chrome.scripting.executeScript` serializes it via `.toString()`.
