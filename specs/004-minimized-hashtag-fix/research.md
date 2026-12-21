# Research: Reliable Hashtag Entry When Minimized or Backgrounded

**Feature**: `specs/004-minimized-hashtag-fix` | **Date**: 2026-12-21

## 1. Root Cause Analysis

### Observed Behavior
When the Chrome window is visible and focused, `step4_FillCaptionAndHashtag` inserts hashtags (`#cuocsongchill22`, `#nhachay`, `#xuhuong`, `#viral`) and TikTok publishes the video with those hashtags. When Chrome is **minimized**, the video still publishes, but the caption has **zero hashtags**.

### Why It Happens in `src/automation/tiktok-steps.js`
1. **Focus & Selection dependency of `document.execCommand('insertText')`**:
   - `step4_FillCaptionAndHashtag` relies solely on `editor.focus()`, `editor.click()`, and `document.execCommand('insertText', false, hashtagText)`.
   - When Chrome is minimized (`document.hidden === true` / `!document.hasFocus()`), `editor.click()` does not reliably place a DOM `Selection` caret inside the `contenteditable` Draft.js editor, and Chromium's `document.execCommand('insertText')` silently returns `false` without throwing when the window lacks focus or an active selection range.
2. **No post-insertion verification**:
   - The `for (let hashtagText of hashtags)` loop never checks whether `editor.innerText` actually received the hashtags. It unconditionally calls `resolve({ success: true })`, causing `step5_ClickPostButton` to publish the video with an empty hashtag list.

---

## 2. Multi-Strategy Focus-Independent Insertion for Draft.js

### Decision
Implement a **Selection-anchored, 3-tier insertion fallback** inside `step4_FillCaptionAndHashtag` with **DOM verification** after each step:
1. **Anchor Selection Range explicitly**: Before every insertion, programmatically place a collapsed `Range` at the end of `editor` via `window.getSelection()` + `document.createRange()`, without relying on mouse `click()` alone.
2. **Strategy 1 — Synthetic `ClipboardEvent('paste')`**:
   - Draft.js (`public-DraftEditor-content`) handles `paste` events via `e.clipboardData.getData('text/plain')` and updates its internal React `EditorState` directly in JavaScript—even when the browser window is minimized and `document.hasFocus()` is `false`.
3. **Strategy 2 — `InputEvent('beforeinput')`**:
   - Dispatch `new InputEvent('beforeinput', { inputType: 'insertText', data: text, bubbles: true, cancelable: true })` for editors relying on `beforeinput`.
4. **Strategy 3 — `document.execCommand('insertText', false, text)`**:
   - Kept as final fallback when foreground focus is available.
5. **Verify-before-next-strategy**:
   - Check `editor.innerText` after each strategy; only fall back to the next strategy if the text was not inserted, preventing duplicate text.
6. **Mandatory Final Verification & Retry**:
   - Verify all configured hashtags appear in `editor.innerText` before resolving `{ success: true }`. Retry missing hashtags once; if still missing, resolve `{ success: false, message: ... }` so `step5_ClickPostButton` is never called with missing hashtags.
