# Implementation Plan: Reliable Hashtag Entry When Minimized or Backgrounded

**Branch**: `004-minimized-hashtag-fix` | **Date**: 2026-12-21 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/004-minimized-hashtag-fix/spec.md`

## Summary

Fix the silent hashtag-loss bug when Chrome is minimized by upgrading `step4_FillCaptionAndHashtag` in `src/automation/tiktok-steps.js` to:
1. Programmatically anchor a collapsed `Selection`/`Range` at the end of the caption editor without depending on mouse focus.
2. Insert text/hashtags using a verified multi-strategy pipeline (`ClipboardEvent('paste')` -> `InputEvent('beforeinput')` -> `document.execCommand('insertText')`) that works in Draft.js even when `document.hidden === true` / `!document.hasFocus()`.
3. Verify that all expected hashtags exist in `editor.innerText` (with 1 retry pass) before resolving `{ success: true }`, preventing silent posts without hashtags.

## Technical Context

**Language/Version**: JavaScript (ES2022+)  
**Primary Dependencies**: Chrome Extension APIs (Manifest V3: `chrome.scripting.executeScript`)  
**Storage**: N/A  
**Testing**: Manual end-to-end verification on TikTok Studio in minimized and foreground modes per [quickstart.md](./quickstart.md)  
**Target Platform**: Google Chrome / Chromium-based browsers (Manifest V3)  
**Project Type**: Chrome Extension  
**Performance Goals**: Hashtag entry completes reliably even under Chrome background timer throttling  
**Constraints**: `step4_FillCaptionAndHashtag` MUST remain completely self-contained for `chrome.scripting.executeScript` serialization  

## Constitution Check

| Constitution Principle | Requirement | Plan Alignment & Gate Status |
|---|---|---|
| **I. Resilient DOM Automation** | Multi-strategy selectors & insertion, explicit verification, clear error reporting | Replaces single-strategy `execCommand` with multi-strategy `paste`/`beforeinput`/`execCommand` + DOM verification before posting. **PASS** |
| **II. Manifest V3 Compliance** | Strict MV3, local bundled code | Self-contained function inside `src/automation/tiktok-steps.js`. **PASS** |
| **III. Human-Like Execution** | Paced hashtag entry & stop respect | Preserves paced hashtag confirmation delays. **PASS** |
| **IV. Fail-Safe State** | Never silently succeed on failure | Halts submission and surfaces error if hashtags fail verification. **PASS** |
| **V. Local-First Privacy** | Local-only processing | Zero external calls. **PASS** |

*All gates passed with zero violations.*

## Project Structure

### Source Code (repository root)

```text
tiktok-auto-upload-ext/
├── manifest.json                     # Bump version 1.5 -> 1.6
└── src/
    └── automation/
        └── tiktok-steps.js           # Upgrade step4_FillCaptionAndHashtag
```

## Complexity Tracking

> **No Constitution violations detected. No complexity justification required.**
