# Implementation Plan: Project Structure Refactoring & Skip-Wait Bug Fix

**Branch**: `003-project-refactor-skip-fix` | **Date**: 2026-12-19 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/003-project-refactor-skip-fix/spec.md`

## Summary

1. **Fix Skip-Wait & Cancel Hang**: Replace raw `clearTimeout`/`clearInterval` calls with an interruptible Promise-based timer controller (`src/core/timers.js`) that clears the active timer **and** immediately invokes its stored `resolve()` callback, resolving the hang across `#skipDelayBtn`, `#skipToSlotBtn`, `#cancelScheduleBtn`, and `#uploadBtn` (Stop).
2. **Professional Modular Directory Structure**: Reorganize the flat repository root into clean directories (`assets/icons/`, `src/popup/`, `src/core/`, `src/automation/`, `scripts/`) using native ES Modules (`<script type="module">`) with zero build steps, keeping `manifest.json` at the root with updated resource paths.

## Technical Context

**Language/Version**: JavaScript (ES2022+ native ES Modules), HTML5, CSS3  
**Primary Dependencies**: Chrome Extension APIs (Manifest V3: `chrome.storage.local`, `chrome.tabs`, `chrome.scripting`, `chrome.sidePanel`)  
**Storage**: `chrome.storage.local` (preserving `tiktok_auto_upload_delay_minutes` and `tiktok_auto_upload_schedule_slots`)  
**Testing**: Manual end-to-end verification in Chrome Developer Mode following [quickstart.md](./quickstart.md)  
**Target Platform**: Google Chrome / Chromium-based browsers (Manifest V3 Action Popup & Side Panel)  
**Project Type**: Chrome Extension  
**Performance Goals**: Skip-Wait, Run-Now, Stop, and Cancel settle active waits in `< 500ms` (practically `< 10ms`)  
**Constraints**: Zero remote code, zero external bundlers, `manifest.json` remains at repository root  

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Constitution Principle | Requirement | Plan Alignment & Gate Status |
|---|---|---|
| **I. Resilient DOM Automation** | Multi-strategy selectors, bounded timeouts, non-intrusive automation | All TikTok DOM automation steps (`step012`–`step9`) are preserved intact inside `src/automation/tiktok-steps.js`. **PASS** |
| **II. Manifest V3 Compliance** | Strict MV3 standards, no remote code, local bundled assets | Uses native local ES Modules (`<script type="module">`) with all assets bundled locally. **PASS** |
| **III. Human-Like Execution** | Configurable pacing, responsive stops and pause controls | Directly fixes responsiveness of Skip Wait, Run Now, Stop, and Cancel controls. **PASS** |
| **IV. Fail-Safe State** | Persist queue state and configuration in `chrome.storage.local` | Preserves existing `chrome.storage.local` keys and safely cleans up timers on stop/cancel. **PASS** |
| **V. Local-First Privacy** | Zero telemetry, local-only processing | 100% local processing, no external requests. **PASS** |

*All gates passed with zero violations.*

## Project Structure

### Documentation (this feature)

```text
specs/003-project-refactor-skip-fix/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── module-contract.md
├── checklists/
│   └── requirements.md
└── tasks.md
```

### Source Code (repository root)

```text
tiktok-auto-upload-ext/
├── manifest.json                     # MV3 manifest (updated paths, version 1.5)
├── assets/
│   └── icons/
│       └── icon.png                  # Extension icon
├── src/
│   ├── popup/
│   │   ├── popup.html                # UI markup (links popup.css & type="module" popup.js)
│   │   ├── popup.css                 # Extracted styles
│   │   └── popup.js                  # UI bindings & upload/schedule orchestration
│   ├── core/
│   │   ├── storage.js                # chrome.storage.local constants & helpers
│   │   ├── scheduler.js              # Slot validation, FIFO allocation, time formatting
│   │   └── timers.js                 # Interruptible Promise-based delay & countdown waits
│   └── automation/
│       ├── workflow.js               # runStepByStepWorkflow, executeScriptOnTab, convertFileToBase64
│       └── tiktok-steps.js           # Injected page-context step012..step9 functions
└── scripts/
    ├── auto_tiktok.py                # Companion Python Playwright script
    └── reference/
        └── page.html                 # TikTok Studio caption DOM reference snapshot
```

**Structure Decision**: Clean, layered Chrome Extension MV3 structure using native ES Modules. Separates UI (`src/popup/`), domain/timer/storage logic (`src/core/`), browser-tab automation (`src/automation/`), static assets (`assets/`), and companion scripts (`scripts/`), while keeping `manifest.json` at the root for direct Developer Mode loading.

## Complexity Tracking

> **No Constitution violations detected. No complexity justification required.**
