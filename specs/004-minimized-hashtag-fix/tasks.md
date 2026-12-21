# Tasks: Reliable Hashtag Entry When Minimized or Backgrounded

**Input**: Design documents from `specs/004-minimized-hashtag-fix/`  
**Prerequisites**: [plan.md](./plan.md) (required), [spec.md](./spec.md) (required), [research.md](./research.md), [data-model.md](./data-model.md), [contracts/step4-contract.md](./contracts/step4-contract.md), [quickstart.md](./quickstart.md)  
**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `- [ ] [TaskID] [P?] [Story?] Description with file path`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Maps task to user story (e.g., `[US1]`, `[US2]`)
- Exact file paths included in all task descriptions

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Prepare target file and review self-contained execution constraints.

- [X] T001 Verify `step4_FillCaptionAndHashtag` self-containment requirements (no external imports/closures) in `src/automation/tiktok-steps.js`

---

## Phase 2: User Story 1 - Reliable Hashtag Insertion While Minimized or Backgrounded (Priority: P1) 🎯 MVP

**Goal**: Ensure all configured hashtags are reliably inserted, committed, and verified in TikTok Studio's Draft.js caption editor even when Chrome is minimized or unfocused.

**Independent Test**: Start a 1-video upload, immediately minimize Chrome before Step 4 runs, wait for completion, and verify the published/draft post contains all configured hashtags (`#cuocsongchill22`, `#nhachay`, `#xuhuong`, `#viral`).

- [X] T002 [US1] Implement `placeCaretAtEnd(editor)` helper inside `step4_FillCaptionAndHashtag` in `src/automation/tiktok-steps.js` to programmatically set a collapsed `Selection`/`Range` at the end of `editor` without relying on mouse focus
- [X] T003 [US1] Implement multi-strategy `insertTextFocusSafe(editor, text)` inside `step4_FillCaptionAndHashtag` in `src/automation/tiktok-steps.js` trying synthetic `ClipboardEvent('paste')`, then `InputEvent('beforeinput')`, then `document.execCommand('insertText')`, checking `editor.innerText` after each strategy to prevent duplicates
- [X] T004 [US1] Upgrade newline separation and hashtag commit sequence inside `step4_FillCaptionAndHashtag` in `src/automation/tiktok-steps.js` to preserve pre-existing caption text, commit each hashtag with `Enter` + trailing space (`' '`) or autocomplete selection, and remain resilient to background timer throttling
- [X] T005 [US1] Add mandatory post-insertion verification & retry loop inside `step4_FillCaptionAndHashtag` in `src/automation/tiktok-steps.js` checking that every expected hashtag exists in `editor.innerText` (retrying missing tags once, and resolving `{ success: false, message }` if still missing so `step5_ClickPostButton` never posts without hashtags)

**Checkpoint**: Minimized and backgrounded uploads reliably include all hashtags and never silently post empty hashtags.

---

## Phase 3: User Story 2 - Foreground/Background Parity & Non-Intrusive Execution (Priority: P2)

**Goal**: Ensure foreground uploads continue working identically and background execution does not steal desktop focus.

**Independent Test**: Run a foreground upload and a minimized upload back-to-back and confirm both produce identical hashtags without focus-stealing regressions.

- [X] T006 [US2] Relax strict `document.activeElement` failure in `step4_FillCaptionAndHashtag` in `src/automation/tiktok-steps.js` when `editor` is present and visible in the DOM, allowing `placeCaretAtEnd` + synthetic `paste`/`beforeinput` to proceed cleanly when the window is minimized

---

## Phase 4: Polish & Cross-Cutting Concerns

**Purpose**: Version bump and final validation.

- [X] T007 [P] Bump extension version from `"1.5"` to `"1.6"` in `manifest.json` per Constitution § Development Workflow versioning rules
- [X] T008 Validate `manifest.json` JSON syntax and verify scenarios in `specs/004-minimized-hashtag-fix/quickstart.md`

---

## Dependencies & Execution Order

```mermaid
flowchart TD
    T001 --> T002 --> T003 --> T004 --> T005 --> T006 --> T008
    T007 --> T008
```
