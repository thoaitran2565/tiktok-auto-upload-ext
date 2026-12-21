# Data Model: Reliable Hashtag Entry

**Feature**: `specs/004-minimized-hashtag-fix` | **Date**: 2026-12-21

## Hashtag Insertion State Flow

```mermaid
stateDiagram-v2
    [*] --> LocateEditor: Find caption contenteditable / textarea
    LocateEditor --> AnchorCaret: Set collapsed Selection at end of editor
    AnchorCaret --> InsertNewline: If pre-existing caption text > 0
    InsertNewline --> InsertHashtagLoop: For each hashtag
    InsertHashtagLoop --> TryPaste: Dispatch synthetic ClipboardEvent('paste')
    TryPaste --> ConfirmTag: Text present in editor.innerText
    TryPaste --> TryBeforeInput: Text missing -> dispatch beforeinput
    TryBeforeInput --> ConfirmTag: Text present
    TryBeforeInput --> TryExecCommand: Text missing -> execCommand('insertText')
    TryExecCommand --> ConfirmTag
    ConfirmTag --> InsertHashtagLoop: Dispatch Enter + trailing space, next tag
    InsertHashtagLoop --> VerifyAllTags: All tags processed
    VerifyAllTags --> [*]: All hashtags verified -> resolve(success=true)
    VerifyAllTags --> RetryMissing: Any hashtag missing (attempt 1)
    RetryMissing --> VerifyAllTags
    VerifyAllTags --> [*]: Still missing -> resolve(success=false)
```
