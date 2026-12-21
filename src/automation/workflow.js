import {
    step012_DropFile,
    step3_WaitForUploadComplete,
    step4_FillCaptionAndHashtag,
    step5_ClickPostButton,
    step6_ConfirmPopup,
    step7_WaitForContentPage,
    step8_ClickUploadEntrance,
    step9_WaitForUploadPage
} from './tiktok-steps.js';

/**
 * Execute an exported self-contained function in the target TikTok Studio tab.
 */
export function executeScriptOnTab(tabId, func, args = []) {
    return new Promise((resolve) => {
        chrome.scripting.executeScript({
            target: { tabId },
            func,
            args
        }, (results) => {
            if (chrome.runtime.lastError || !results || !results[0]) {
                return resolve({
                    success: false,
                    message: chrome.runtime.lastError
                        ? chrome.runtime.lastError.message
                        : 'Lỗi thực thi script'
                });
            }
            resolve(results[0].result);
        });
    });
}

/**
 * Get the window object hosting `tabId`.
 */
function getTabWindow(tabId) {
    return new Promise((resolve) => {
        chrome.tabs.get(tabId, (tab) => {
            if (chrome.runtime.lastError || !tab || tab.windowId === undefined) {
                return resolve(null);
            }
            chrome.windows.get(tab.windowId, (win) => {
                if (chrome.runtime.lastError || !win) {
                    return resolve(null);
                }
                resolve(win);
            });
        });
    });
}

/**
 * Update browser window state safely.
 */
function updateWindowState(windowId, updateInfo) {
    return new Promise((resolve) => {
        chrome.windows.update(windowId, updateInfo, () => {
            resolve();
        });
    });
}

/**
 * Orchestrate the 10-step upload workflow (0 through 9) for a single video file.
 */
export async function runStepByStepWorkflow(
    tabId,
    base64Data,
    fileName,
    fileType,
    onStep,
    checkStop,
    shouldAutoRestoreStep4 = () => false
) {
    if (checkStop()) return false;

    // Steps 0, 1, 2: Wait for dropzone, decode file, drag & drop
    onStep(0);
    let res = await executeScriptOnTab(tabId, step012_DropFile, [base64Data, fileName, fileType]);
    if (!res.success || checkStop()) return false;

    // Step 3: Wait for video upload & processing to finish
    onStep(3);
    res = await executeScriptOnTab(tabId, step3_WaitForUploadComplete);
    if (!res.success || checkStop()) return false;

    // Step 4: Fill caption & hashtags (optionally auto-restore minimized window)
    onStep(4);
    let restoredWindowId = null;
    if (shouldAutoRestoreStep4()) {
        const win = await getTabWindow(tabId);
        if (win && win.state === 'minimized') {
            restoredWindowId = win.id;
            await updateWindowState(restoredWindowId, { state: 'normal', focused: true });
            await new Promise(r => setTimeout(r, 350));
        }
    }

    try {
        res = await executeScriptOnTab(tabId, step4_FillCaptionAndHashtag);
    } finally {
        if (restoredWindowId !== null) {
            await updateWindowState(restoredWindowId, { state: 'minimized' });
        }
    }
    if (!res.success || checkStop()) return false;

    // Step 5: Click Post button
    onStep(5);
    res = await executeScriptOnTab(tabId, step5_ClickPostButton);
    if (!res.success || checkStop()) return false;

    // Step 6: Confirm immediate post popup if shown
    onStep(6);
    await executeScriptOnTab(tabId, step6_ConfirmPopup);
    await new Promise(r => setTimeout(r, 1500));
    if (checkStop()) return false;

    // Step 7: Wait for redirect to Content page
    onStep(7);
    res = await executeScriptOnTab(tabId, step7_WaitForContentPage);
    if (!res.success || checkStop()) return false;

    // Step 8: Click Upload entrance button
    onStep(8);
    res = await executeScriptOnTab(tabId, step8_ClickUploadEntrance);
    if (!res.success || checkStop()) return false;

    // Step 9: Wait for return to Upload page
    onStep(9);
    res = await executeScriptOnTab(tabId, step9_WaitForUploadPage);
    if (!res.success || checkStop()) return false;

    return true;
}

/**
 * Convert a File object into a Base64 data URL.
 * @param {File} file
 * @returns {Promise<string>}
 */
export function convertFileToBase64(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => resolve(reader.result);
        reader.onerror = (error) => reject(error);
    });
}
