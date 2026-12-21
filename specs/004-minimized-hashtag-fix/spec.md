# Feature Specification: Reliable Hashtag Entry When Minimized or Backgrounded

**Feature Branch**: `specs/004-minimized-hashtag-fix`

**Created**: 2026-12-21

**Status**: Ready for Planning

**Input**: User description: "Khi bật trang web lên xem nó đăng video thì khi đăng video đó có hashtag, còn ẩn nó dưới nền bấm minimize thì video lại không có hashtag nào. hãy kiểm tra và khắc phục lỗi này"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Reliable Hashtag Insertion While Browser Is Minimized or Backgrounded (Priority: P1)

As a content creator running automated TikTok video uploads in the background while working on other tasks or with the browser minimized, I want every uploaded video to receive all configured hashtags regardless of whether the browser window is focused, visible, or minimized, so that I do not have to keep the TikTok Studio window open and active on screen during batch uploads.

**Why this priority**: Core reliability bug. Users run batch or scheduled uploads specifically so they can minimize the browser and work on other things. Silently publishing videos without hashtags hurts content reach and defeats hands-free automation.

**Independent Test**: Can be fully tested by starting an upload, minimizing the browser window immediately after file selection/upload start, letting the workflow complete while minimized, and verifying on the published/draft TikTok post that all configured hashtags appear in the caption.

**Acceptance Scenarios**:

1. **Given** the browser window is minimized or unfocused during the caption and hashtag entry step, **When** the upload workflow fills the video caption, **Then** all configured hashtags are reliably inserted and committed into the caption field.
2. **Given** the browser tab is in the background (user switched to another application or minimized Chrome), **When** the video proceeds to submission, **Then** the posted video includes the exact same hashtags as when the browser window is actively viewed in the foreground.
3. **Given** the caption and hashtag entry fails to apply the expected hashtags in the editor, **When** the system checks the caption state before posting, **Then** it retries or reports a clear failure instead of silently publishing a video with missing hashtags.

---

### User Story 2 - Foreground/Background Parity & Non-Intrusive Execution (Priority: P2)

As a content creator, I want the upload automation to work consistently without forcing the minimized browser window to steal focus or pop up over my current work, while still preserving existing foreground behavior.

**Why this priority**: Ensures fixing background execution does not disrupt the user's active desktop workflow or regress normal foreground uploads.

**Independent Test**: Can be tested by running one video upload with the window visible in the foreground and another with the window minimized, confirming both complete with identical hashtags and without unexpected focus-stealing popups.

**Acceptance Scenarios**:

1. **Given** the browser window is visible and focused, **When** a video upload runs, **Then** hashtags are inserted and confirmed normally with no regression.
2. **Given** the browser window is minimized while the user works in another application, **When** the hashtag step executes, **Then** hashtags are applied without requiring manual window restoration.

---

### Edge Cases

- **Minimized window focus restrictions**: When a browser window is minimized, the page may not grant interactive keyboard focus to input fields; text entry must not silently no-op when focus is unavailable.
- **Background timer throttling**: When a tab or window is minimized, background timers may be throttled by the browser; the hashtag entry and confirmation sequence must remain resilient to delayed ticks.
- **Existing pre-filled caption text**: If TikTok Studio pre-fills the caption with the video filename, hashtags must still be appended on a new line without overwriting the existing title.
- **Verification before publishing**: If hashtags fail to appear in the caption editor after insertion attempts, the workflow must surface an error rather than clicking Post with an empty hashtag list.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The system MUST reliably insert and commit all configured hashtags into the TikTok Studio caption editor even when the browser window is minimized, hidden, or unfocused.
- **FR-002**: The system MUST preserve any pre-existing caption text (such as auto-populated video filenames) and append hashtags cleanly without replacing existing text.
- **FR-003**: The system MUST verify that the caption editor contains the expected hashtags after insertion before proceeding to submit the post.
- **FR-004**: If hashtag insertion fails to populate the caption after fallback/retry attempts, the system MUST halt submission for that video and display an informative error message rather than posting without hashtags.
- **FR-005**: The solution MUST maintain full parity with foreground execution so visible/focused uploads continue working reliably.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% of videos uploaded while the browser window is minimized include all configured hashtags in the published caption.
- **SC-002**: 0% of videos are silently published without hashtags if caption entry fails.
- **SC-003**: 100% of videos uploaded while the browser window is visible in the foreground continue to receive all configured hashtags without regression.

## Assumptions

- The TikTok Studio upload page remains open in a browser tab (even if minimized or in the background) while the extension Side Panel orchestrates the upload.
- Browser background tab throttling may slow down step intervals slightly when minimized, which is acceptable as long as all hashtags are accurately entered before posting.
