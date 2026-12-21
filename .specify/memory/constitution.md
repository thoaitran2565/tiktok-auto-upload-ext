<!--
Sync Impact Report:
- Version change: Initial adoption (Unversioned Template -> 1.0.0)
- Modified principles:
  - [PRINCIPLE_1_NAME] -> I. Resilient DOM Automation & Non-Intrusive Ingestion
  - [PRINCIPLE_2_NAME] -> II. Manifest V3 Compliance & Strict Sandboxing
  - [PRINCIPLE_3_NAME] -> III. Human-Like Execution & Bot-Throttling Mitigation
  - [PRINCIPLE_4_NAME] -> IV. Fail-Safe State & Progress Persistence
  - [PRINCIPLE_5_NAME] -> V. Local-First Privacy & Zero Telemetry
- Added sections:
  - Technical Stack & Architectural Constraints
  - Development Workflow & Quality Assurance
- Removed sections: None (all template placeholders defined)
- Follow-up TODOs: None
-->

# TikTok Studio Auto Uploader Constitution

## Core Principles

### I. Resilient DOM Automation & Non-Intrusive Ingestion
Automation scripts and extension interactions with the TikTok Studio Web UI MUST NOT rely on fragile, single-point selectors (such as auto-generated hashed CSS class names). The extension MUST implement multi-strategy selector resolution (combining ARIA roles, input element attributes, normalized text content, and stable structural hierarchy). All asynchronous actions (file injection, upload monitoring, form completion, and submission) MUST enforce explicit timeout limits, interval polling or MutationObserver strategies, and clear visual error reporting.
*Rationale: TikTok continuously updates Studio web layouts and obfuscated CSS classes. Robust multi-strategy selection prevents silent failures, aborted uploads, and orphaned queue states.*

### II. Manifest V3 Compliance & Strict Sandboxing
The extension MUST strictly adhere to Chrome Extension Manifest V3 specifications. Background processing MUST utilize ephemeral lifecycle patterns or direct Side Panel messaging without leaking persistent state or holding zombie execution contexts. Host permissions MUST remain restricted strictly to target domains (`https://*.tiktok.com/*`). Content scripts and extension pages MUST NOT execute remote code, eval-based logic, or untrusted third-party scripts. All required static assets and dependencies MUST be bundled within the extension package.
*Rationale: Chrome Web Store compliance, system security, and extension sandbox integrity require minimal permissions and verifiable local code execution.*

### III. Human-Like Execution & Bot-Throttling Mitigation
Automated video queuing and publishing workflows MUST incorporate customizable, realistic execution pacing (including user-configurable delays between successive video posts). The extension MUST provide responsive user controls to immediately pause, resume, or cancel active upload jobs at any phase. Automated interactions MUST avoid burst operations that could mimic abusive bot behavior.
*Rationale: High-frequency automated submissions trigger platform bot protections, rate limiting, and account risk. Safe execution pacing and immediate user interruptibility protect creator accounts.*

### IV. Fail-Safe State & Progress Persistence
Queue states, upload counts, completed video identifiers, and runtime errors MUST be reliably tracked and persisted using `chrome.storage.local`. In the event of a tab crash, page reload, or accidental navigation, the extension MUST recover the active session state and clearly display which videos succeeded, failed, or remain pending. The system MUST NEVER re-upload an already completed video in the current queue without explicit user confirmation.
*Rationale: Batch uploads can run over extended periods; state loss wastes bandwidth, triggers duplicate posts, and degrades user confidence.*

### V. Local-First Privacy & Zero Telemetry
All video files, metadata, titles, descriptions, and account credentials MUST remain strictly within the user's local browser environment. The extension MUST NOT transmit video content, account tokens, or telemetry data to any external server.
*Rationale: Creator data privacy, copyright security, and user trust require strict local-only data handling.*

## Technical Stack & Architectural Constraints

- **Extension Framework**: Chrome Extension Manifest V3 utilizing the Side Panel API, Scripting API, ActiveTab, and Storage APIs.
- **Client Architecture**: Lightweight, dependency-free vanilla HTML5, CSS3, and modern JavaScript (ES2022+), maintaining negligible memory footprint and instant startup.
- **File Management**: Web File API and `DataTransfer` abstractions for handling local media queues without requiring local native host daemons.
- **Target Interface**: TikTok Studio Web interface (`https://www.tiktok.com/tiktokstudio/*`). Companion automation scripts (such as Python Playwright tools) MUST mirror these same selector contracts and safety constraints.

## Development Workflow & Quality Assurance

- **Code Quality & Defensive Guards**: All DOM queries and browser API interactions MUST include explicit null-guards and informative error handling.
- **Selector Verification**: Any update affecting selector logic or upload flows MUST be validated against the active TikTok Studio interface across diverse video resolutions and file sizes.
- **Graceful Error Handling**: Selector misses, file access denials, and network disconnections MUST surface human-readable status feedback in the UI rather than unhandled JavaScript exceptions.
- **Version Control & Releases**: Semantic commit conventions MUST be used for all repository changes. Every functional change impacting the upload workflow MUST be reflected in `manifest.json` versioning.

## Governance

- **Precedence**: This constitution supersedes all informal development practices. All future feature specifications, implementation plans, and code reviews MUST conform to these principles.
- **Amendment Policy**: Amendments require explicit documentation of rationale and a version increment according to Semantic Versioning:
  - **MAJOR**: Breaking changes to core principles, security posture, or fundamental architecture.
  - **MINOR**: Addition of new principles, architectural sections, or materially expanded governance rules.
  - **PATCH**: Non-semantic clarifications, typographical fixes, and wording refinements.
- **Compliance**: Pull requests and Spec Kit artifacts (`spec.md`, `plan.md`, `tasks.md`) MUST explicitly verify compliance with this constitution before execution.

**Version**: 1.0.0 | **Ratified**: 2026-11-01 | **Last Amended**: 2026-11-04
