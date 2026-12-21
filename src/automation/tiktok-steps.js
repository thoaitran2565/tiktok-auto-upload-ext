/**
 * Self-contained DOM automation functions injected into TikTok Studio tabs
 * via chrome.scripting.executeScript.
 *
 * IMPORTANT: Each exported function is serialized via .toString() and executed
 * in the target page context, so they must NOT reference external closures or imports.
 */

export function step012_DropFile(base64Data, fileName, fileType) {
    return new Promise(async (resolve) => {
        try {
            let dropZoneReadyAttempts = 0;
            const waitForDropZone = () => {
                return new Promise((res, rej) => {
                    const interval = setInterval(() => {
                        dropZoneReadyAttempts++;
                        let fileInput = document.querySelector('input[type="file"]');
                        let dropZone = fileInput ? (fileInput.closest('div[class*="upload"]') || fileInput.parentElement) : null;

                        if (!dropZone) {
                            const allDivs = document.querySelectorAll('div');
                            for (let div of allDivs) {
                                if (div.innerText && (div.innerText.includes('Kéo thả video') || div.innerText.includes('Chọn video'))) {
                                    dropZone = div;
                                    break;
                                }
                            }
                        }

                        if (dropZone) {
                            clearInterval(interval);
                            res({ dropZone, fileInput });
                        } else if (dropZoneReadyAttempts >= 45) {
                            clearInterval(interval);
                            rej(new Error('Không tìm thấy khung kéo thả video!'));
                        }
                    }, 1000);
                });
            };

            const target = await waitForDropZone();
            const arr = base64Data.split(',');
            const mime = arr[0].match(/:(.*?);/)[1];
            const bstr = atob(arr[1]);
            let n = bstr.length;
            const u8arr = new Uint8Array(n);
            while (n--) { u8arr[n] = bstr.charCodeAt(n); }
            const videoFile = new File([u8arr], fileName, { type: fileType || mime });

            const dataTransfer = new DataTransfer();
            dataTransfer.items.add(videoFile);
            ['dragenter', 'dragover', 'drop'].forEach(eventType => {
                target.dropZone.dispatchEvent(new DragEvent(eventType, { bubbles: true, cancelable: true, dataTransfer }));
            });

            if (target.fileInput) {
                target.fileInput.files = dataTransfer.files;
                target.fileInput.dispatchEvent(new Event('change', { bubbles: true }));
                target.fileInput.dispatchEvent(new Event('input', { bubbles: true }));
            }

            resolve({ success: true });
        } catch (err) {
            resolve({ success: false, message: err.message });
        }
    });
}

export function step3_WaitForUploadComplete() {
    return new Promise((resolve) => {
        let attempts = 0;
        const interval = setInterval(() => {
            attempts++;
            let targetBtn = document.querySelector('button[data-e2e="post_video_button"]') ||
                Array.from(document.querySelectorAll('button, div[role="button"]')).find(el => {
                    let text = el.innerText ? el.innerText.trim() : '';
                    return (text === 'Đăng' || text === 'Post');
                });

            if (targetBtn) {
                let isDisabled = targetBtn.disabled || targetBtn.getAttribute('aria-disabled') === 'true' || targetBtn.getAttribute('data-disabled') === 'true';
                let isLoading = targetBtn.getAttribute('data-loading') === 'true' || targetBtn.querySelector('.Button__spinnerBox--loading-true');

                if (!isDisabled && !isLoading) {
                    clearInterval(interval);
                    resolve({ success: true });
                }
            }

            if (attempts >= 120) {
                clearInterval(interval);
                resolve({ success: false, message: 'Hết thời gian chờ video tải lên xong!' });
            }
        }, 1000);
    });
}

export function step4_FillCaptionAndHashtag() {
    return new Promise(async (resolve) => {
        const getEditorText = (el) => {
            if (!el) return '';
            return el.value !== undefined ? String(el.value) : String(el.innerText || el.textContent || '');
        };

        const placeCaretAtEnd = (el) => {
            if (el.tagName === 'TEXTAREA' || el.tagName === 'INPUT') {
                const len = el.value.length;
                el.setSelectionRange(len, len);
                return;
            }
            const range = document.createRange();
            range.selectNodeContents(el);
            range.collapse(false);
            const sel = window.getSelection();
            if (sel) {
                sel.removeAllRanges();
                sel.addRange(range);
            }
        };

        const dispatchEnter = (el) => {
            ['keydown', 'keypress', 'keyup'].forEach((type) => {
                el.dispatchEvent(new KeyboardEvent(type, {
                    key: 'Enter',
                    code: 'Enter',
                    keyCode: 13,
                    which: 13,
                    bubbles: true,
                    cancelable: true
                }));
            });
        };

        /**
         * Insert text without requiring OS/window focus (works when minimized).
         * Tries synthetic ClipboardEvent('paste') -> InputEvent('beforeinput') -> execCommand('insertText'),
         * verifying editor content after each strategy to prevent duplicates.
         */
        async function insertTextFocusSafe(el, text, verifyToken) {
            const hasToken = () => {
                if (!verifyToken) return true;
                return getEditorText(el).toLowerCase().includes(verifyToken.toLowerCase());
            };

            try { el.focus({ preventScroll: true }); } catch (_) {}
            placeCaretAtEnd(el);

            // Strategy 1: Synthetic paste (handled directly by Draft.js even when window is minimized)
            try {
                const dt = new DataTransfer();
                dt.setData('text/plain', text);
                el.dispatchEvent(new ClipboardEvent('paste', {
                    bubbles: true,
                    cancelable: true,
                    clipboardData: dt
                }));
            } catch (_) {}

            await new Promise(r => setTimeout(r, 150));
            if (verifyToken && hasToken()) return true;

            // Strategy 2: beforeinput InputEvent
            if (!verifyToken || !hasToken()) {
                placeCaretAtEnd(el);
                try {
                    el.dispatchEvent(new InputEvent('beforeinput', {
                        inputType: 'insertText',
                        data: text,
                        bubbles: true,
                        cancelable: true
                    }));
                } catch (_) {}
                await new Promise(r => setTimeout(r, 150));
                if (verifyToken && hasToken()) return true;
            }

            // Strategy 3: execCommand fallback (works when window is focused)
            placeCaretAtEnd(el);
            try {
                el.focus({ preventScroll: true });
                document.execCommand('insertText', false, text);
            } catch (_) {}
            await new Promise(r => setTimeout(r, 150));
            if (verifyToken && hasToken()) return true;

            // Strategy 4: Direct value fallback for plain textarea/input
            if (el.tagName === 'TEXTAREA' || el.tagName === 'INPUT') {
                el.value = (el.value || '') + text;
                el.dispatchEvent(new Event('input', { bubbles: true }));
                el.dispatchEvent(new Event('change', { bubbles: true }));
            }

            return hasToken();
        }

        async function inputSingleHashtag(editor, hashtagText) {
            await insertTextFocusSafe(editor, hashtagText, hashtagText);

            // Allow TikTok hashtag suggestion list to appear (resilient to minimized timer throttling)
            await new Promise(r => setTimeout(r, 1500));

            placeCaretAtEnd(editor);
            dispatchEnter(editor);
            await new Promise(r => setTimeout(r, 300));

            // Add a trailing space to ensure Draft.js commits the hashtag token cleanly
            await insertTextFocusSafe(editor, ' ', null);
            await new Promise(r => setTimeout(r, 300));
        }

        try {
            const editor =
                document.querySelector('div[data-e2e="caption_container"] div[contenteditable="true"][role="combobox"]') ||
                document.querySelector('div[contenteditable="true"][role="combobox"]') ||
                document.querySelector('textarea');

            if (!editor) {
                return resolve({ success: false, message: 'Không tìm thấy ô nhập mô tả!' });
            }

            const style = window.getComputedStyle(editor);
            if (style.display === 'none' || style.visibility === 'hidden') {
                return resolve({ success: false, message: 'Ô nhập mô tả hiện không hiển thị hoặc chưa sẵn sàng để tương tác!' });
            }

            try { editor.focus({ preventScroll: true }); } catch (_) {}
            try { editor.click(); } catch (_) {}
            await new Promise(r => setTimeout(r, 200));

            // Preserve any pre-filled caption text (e.g. filename) by moving to a new line
            const currentText = getEditorText(editor).trim();
            if (currentText.length > 0) {
                placeCaretAtEnd(editor);
                dispatchEnter(editor);
                await new Promise(r => setTimeout(r, 300));
            }

            const hashtags = ['#cuocsongchill22', '#nhachay', '#xuhuong', '#viral'];

            for (const hashtagText of hashtags) {
                await inputSingleHashtag(editor, hashtagText);
            }

            // Mandatory verification & single retry for any missing hashtags
            let contentLower = getEditorText(editor).toLowerCase();
            let missingTags = hashtags.filter(tag => !contentLower.includes(tag.toLowerCase()));

            if (missingTags.length > 0) {
                for (const missingTag of missingTags) {
                    await inputSingleHashtag(editor, missingTag);
                }
                contentLower = getEditorText(editor).toLowerCase();
                missingTags = hashtags.filter(tag => !contentLower.includes(tag.toLowerCase()));
            }

            if (missingTags.length > 0) {
                return resolve({
                    success: false,
                    message: `Không thể nhập hashtag vào ô mô tả (${missingTags.join(', ')})!`
                });
            }

            editor.dispatchEvent(new Event('input', { bubbles: true }));
            editor.dispatchEvent(new Event('change', { bubbles: true }));

            resolve({ success: true });
        } catch (err) {
            resolve({ success: false, message: err.message });
        }
    });
}

export function step5_ClickPostButton() {
    return new Promise((resolve) => {
        let targetBtn = document.querySelector('button[data-e2e="post_video_button"]') ||
            Array.from(document.querySelectorAll('button, div[role="button"]')).find(el => {
                let text = el.innerText ? el.innerText.trim() : '';
                return (text === 'Đăng' || text === 'Post');
            });

        if (targetBtn) {
            targetBtn.click();
            resolve({ success: true });
        } else {
            resolve({ success: false, message: 'Không tìm thấy nút Đăng!' });
        }
    });
}

export function step6_ConfirmPopup() {
    return new Promise((resolve) => {
        setTimeout(() => {
            let popupBtns = Array.from(document.querySelectorAll('button, div[role="button"]'));
            let popupConfirm = popupBtns.find(el => el.innerText && (el.innerText.trim() === 'Đăng ngay' || el.innerText.trim() === 'Xác nhận'));
            if (popupConfirm) {
                popupConfirm.click();
            }
            resolve({ success: true });
        }, 1500);
    });
}

export function step7_WaitForContentPage() {
    return new Promise((resolve) => {
        let attempts = 0;
        const interval = setInterval(() => {
            attempts++;
            if (window.location.href.includes('/tiktokstudio/content')) {
                clearInterval(interval);
                resolve({ success: true });
            } else if (attempts >= 45) {
                clearInterval(interval);
                resolve({ success: false, message: 'Hết thời gian chuyển sang trang nội dung!' });
            }
        }, 1000);
    });
}

export function step8_ClickUploadEntrance() {
    return new Promise((resolve) => {
        let attempts = 0;
        const interval = setInterval(() => {
            attempts++;
            let uploadBtnElem = document.querySelector('button[data-tt="Sidebar_UploadEntrance_WideButton"]') ||
                Array.from(document.querySelectorAll('button, div[role="button"]')).find(el => {
                    let text = el.innerText ? el.innerText.trim() : '';
                    return text.includes('Tải lên') || text.includes('Upload');
                });

            if (uploadBtnElem) {
                let isDisabled = uploadBtnElem.disabled || uploadBtnElem.getAttribute('aria-disabled') === 'true';
                if (!isDisabled) {
                    clearInterval(interval);
                    uploadBtnElem.click();
                    resolve({ success: true });
                }
            }

            if (attempts >= 30) {
                clearInterval(interval);
                resolve({ success: false, message: 'Không tìm thấy nút Tải lên trên trang nội dung!' });
            }
        }, 1000);
    });
}

export function step9_WaitForUploadPage() {
    return new Promise((resolve) => {
        let attempts = 0;
        const interval = setInterval(() => {
            attempts++;
            if (window.location.href.includes('/tiktokstudio/upload')) {
                clearInterval(interval);
                resolve({ success: true });
            } else if (attempts >= 30) {
                clearInterval(interval);
                resolve({ success: false, message: 'Hết thời gian quay lại trang upload!' });
            }
        }, 1000);
    });
}
