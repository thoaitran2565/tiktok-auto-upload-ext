# Quickstart Validation Guide: Minimized Hashtag Fix

**Feature**: `specs/004-minimized-hashtag-fix` | **Date**: 2026-12-21

## Prerequisites
1. Reload the extension in `chrome://extensions` (version `1.6`).
2. Open TikTok Studio Upload (`https://www.tiktok.com/tiktokstudio/upload`) and open the extension Side Panel.

## Scenarios

### Scenario 1: Minimized Browser Upload
1. Select 1 short test video and click **Start**.
2. Immediately **minimize** the Chrome browser window before Step 4 begins.
3. Wait until the upload completes and check the uploaded video on TikTok Studio Content page.
4. **Expected**: All configured hashtags (`#cuocsongchill22`, `#nhachay`, `#xuhuong`, `#viral`) are present in the video's caption.

### Scenario 2: Foreground Upload Parity
1. Select 1 short test video, keep Chrome **visible and focused**, and click **Start**.
2. **Expected**: All hashtags are entered and confirmed normally, matching Scenario 1.

### Scenario 3: Caption Verification Guard
1. Confirm no video is silently posted without hashtags if caption entry fails (error message surfaces in `#status` instead of clicking Post).
