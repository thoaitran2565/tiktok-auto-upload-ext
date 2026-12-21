import {
    loadDelayMinutes,
    saveDelayMinutes,
    loadScheduleSlots,
    saveScheduleSlots,
    createDefaultSlot,
    loadAutoRestoreStep4,
    saveAutoRestoreStep4
} from '../core/storage.js';
import {
    allocateVideosToSlots,
    getTargetTimestampForTimeStr,
    validateSchedule,
    formatMinutesSeconds,
    formatHoursMinutesSeconds
} from '../core/scheduler.js';
import {
    createInterVideoDelayWait,
    createSlotTargetWait
} from '../core/timers.js';
import {
    runStepByStepWorkflow,
    convertFileToBase64
} from '../automation/workflow.js';

document.addEventListener('DOMContentLoaded', () => {
    const statusDiv = document.getElementById('status');
    const videoFileInput = document.getElementById('videoFile');
    const delayMinutesInput = document.getElementById('delayMinutes');
    const delayCol = document.getElementById('delayCol');
    const uploadBtn = document.getElementById('uploadBtn');
    const fileLabel = document.getElementById('fileLabel');
    const estTimeBadge = document.getElementById('estTimeBadge');
    const rowFileInput = document.getElementById('rowFileInput');
    const autoRestoreRow = document.getElementById('autoRestoreRow');
    const autoRestoreStep4Toggle = document.getElementById('autoRestoreStep4Toggle');
    const guidePanel = document.getElementById('guidePanel');
    const modeSelector = document.getElementById('modeSelector');
    const tabImmediate = document.getElementById('tabImmediate');
    const tabScheduled = document.getElementById('tabScheduled');
    const scheduleSection = document.getElementById('scheduleSection');
    const addSlotBtn = document.getElementById('addSlotBtn');
    const scheduleSummaryBadge = document.getElementById('scheduleSummaryBadge');

    const progressPanel = document.getElementById('progressPanel');
    const videoCountText = document.getElementById('videoCountText');
    const percentText = document.getElementById('percentText');
    const progressBarFill = document.getElementById('progressBarFill');
    const workflowBox = document.getElementById('workflowBox');
    const stepProgressBarFill = document.getElementById('stepProgressBarFill');
    const delayPanel = document.getElementById('delayPanel');
    const delayTimerText = document.getElementById('delayTimerText');
    const skipDelayBtn = document.getElementById('skipDelayBtn');

    const scheduleProgressPanel = document.getElementById('scheduleProgressPanel');
    const currentSlotTitle = document.getElementById('currentSlotTitle');
    const nextSlotCountdown = document.getElementById('nextSlotCountdown');
    const skipToSlotBtn = document.getElementById('skipToSlotBtn');
    const cancelScheduleBtn = document.getElementById('cancelScheduleBtn');

    let accumulatedFiles = [];
    let isRunning = false;
    let isStopRequested = false;
    let successfullyUploadedFiles = [];
    let isSkipDelayRequested = false;
    let currentVideoIndex = 0;

    // Active interruptible wait handles (guarantees skip/stop settles Promises immediately)
    let activeDelayWait = null;
    let activeScheduleWait = null;

    // Scheduler states
    let currentMode = 'immediate'; // 'immediate' | 'scheduled'
    let scheduleSlots = [];
    let currentSlotIndex = 0;
    let isSkipSlotRequested = false;

    // Hydrate saved preferences from chrome.storage.local
    loadDelayMinutes().then((savedDelay) => {
        if (savedDelay !== null) {
            delayMinutesInput.value = savedDelay;
        }
        updateEstimatedCompletionTime();
    });

    loadScheduleSlots().then((slots) => {
        scheduleSlots = slots;
        renderSlotCards();
        updateScheduleSummaryBadge();
    });

    loadAutoRestoreStep4().then((enabled) => {
        if (autoRestoreStep4Toggle) {
            autoRestoreStep4Toggle.checked = enabled;
        }
    });

    if (autoRestoreStep4Toggle) {
        autoRestoreStep4Toggle.addEventListener('change', () => {
            saveAutoRestoreStep4(autoRestoreStep4Toggle.checked);
        });
    }

    // Mode switcher tab listeners
    tabImmediate.addEventListener('click', () => {
        if (isRunning) return;
        currentMode = 'immediate';
        tabImmediate.classList.add('active');
        tabScheduled.classList.remove('active');
        delayCol.style.display = 'block';
        guidePanel.style.display = 'block';
        scheduleSection.style.display = 'none';
        uploadBtn.innerText = 'Start';
        updateEstimatedCompletionTime();
    });

    tabScheduled.addEventListener('click', () => {
        if (isRunning) return;
        currentMode = 'scheduled';
        tabScheduled.classList.add('active');
        tabImmediate.classList.remove('active');
        delayCol.style.display = 'none';
        guidePanel.style.display = 'none';
        scheduleSection.style.display = 'block';
        uploadBtn.innerText = 'Start Lịch';
        updateScheduleSummaryBadge();
    });

    videoFileInput.addEventListener('change', (e) => {
        const newFiles = Array.from(e.target.files);
        newFiles.forEach((newFile) => {
            const isDuplicate = accumulatedFiles.some(
                (f) => f.name === newFile.name && f.size === newFile.size
            );
            if (!isDuplicate) {
                accumulatedFiles.push(newFile);
            }
        });

        const dt = new DataTransfer();
        accumulatedFiles.forEach((file) => dt.items.add(file));
        videoFileInput.files = dt.files;

        updateUIOnFilesSelected();
        updateScheduleSummaryBadge();
    });

    function handleDelayChange() {
        const val = parseFloat(delayMinutesInput.value);
        saveDelayMinutes(val);
        updateEstimatedCompletionTime();
    }
    delayMinutesInput.addEventListener('input', handleDelayChange);
    delayMinutesInput.addEventListener('change', handleDelayChange);

    // Fix: Cancel AND immediately resolve the active inter-video delay wait
    skipDelayBtn.addEventListener('click', () => {
        isSkipDelayRequested = true;
        if (activeDelayWait) {
            activeDelayWait.cancel();
            activeDelayWait = null;
        }
    });

    // Fix: Cancel AND immediately resolve the active scheduled slot wait
    skipToSlotBtn.addEventListener('click', () => {
        isSkipSlotRequested = true;
        if (activeScheduleWait) {
            activeScheduleWait.cancel();
            activeScheduleWait = null;
        }
    });

    // Fix: Cancel AND immediately resolve active waits when cancelling schedule
    cancelScheduleBtn.addEventListener('click', () => {
        isStopRequested = true;
        isSkipDelayRequested = true;
        isSkipSlotRequested = true;
        if (activeDelayWait) {
            activeDelayWait.cancel();
            activeDelayWait = null;
        }
        if (activeScheduleWait) {
            activeScheduleWait.cancel();
            activeScheduleWait = null;
        }
        statusDiv.style.color = '#ff4d4d';
        statusDiv.innerText = 'Đã hủy lịch trình!';
    });

    addSlotBtn.addEventListener('click', () => {
        scheduleSlots.push(createDefaultSlot(30));
        saveScheduleSlots(scheduleSlots);
        renderSlotCards();
        updateScheduleSummaryBadge();
    });

    function renderSlotCards() {
        const container = document.getElementById('slotListContainer');
        if (!container) return;
        container.innerHTML = '';

        scheduleSlots.forEach((slot) => {
            const card = document.createElement('div');
            card.className = 'slot-card';
            card.id = `slot-card-${slot.id}`;
            card.innerHTML = `
                <div class="slot-field">
                    <span class="slot-label">Giờ bắt đầu</span>
                    <input type="time" class="slot-time" data-id="${slot.id}" value="${slot.startTime || '12:00'}">
                </div>
                <div class="slot-field">
                    <span class="slot-label">Số video</span>
                    <input type="number" class="slot-count" data-id="${slot.id}" min="1" step="1" value="${slot.videoCount || 1}">
                </div>
                <div class="slot-field">
                    <span class="slot-label">Delay (phút)</span>
                    <input type="number" class="slot-delay" data-id="${slot.id}" min="0" step="0.5" value="${slot.intervalDelayMinutes !== undefined ? slot.intervalDelayMinutes : 5}">
                </div>
                <button type="button" class="slot-delete-btn" data-id="${slot.id}" title="Xóa khung giờ">✖</button>
            `;
            container.appendChild(card);
        });

        container.querySelectorAll('.slot-time').forEach((input) => {
            input.addEventListener('change', (e) => {
                const id = e.target.getAttribute('data-id');
                const slot = scheduleSlots.find((s) => s.id === id);
                if (slot) {
                    slot.startTime = e.target.value;
                    saveScheduleSlots(scheduleSlots);
                    updateScheduleSummaryBadge();
                }
            });
        });

        container.querySelectorAll('.slot-count').forEach((input) => {
            const handler = (e) => {
                const id = e.target.getAttribute('data-id');
                const slot = scheduleSlots.find((s) => s.id === id);
                if (slot) {
                    const count = parseInt(e.target.value, 10);
                    slot.videoCount = (!isNaN(count) && count >= 1) ? count : 1;
                    saveScheduleSlots(scheduleSlots);
                    updateScheduleSummaryBadge();
                }
            };
            input.addEventListener('input', handler);
            input.addEventListener('change', handler);
        });

        container.querySelectorAll('.slot-delay').forEach((input) => {
            const handler = (e) => {
                const id = e.target.getAttribute('data-id');
                const slot = scheduleSlots.find((s) => s.id === id);
                if (slot) {
                    const delay = parseFloat(e.target.value);
                    slot.intervalDelayMinutes = (!isNaN(delay) && delay >= 0) ? delay : 0;
                    saveScheduleSlots(scheduleSlots);
                }
            };
            input.addEventListener('input', handler);
            input.addEventListener('change', handler);
        });

        container.querySelectorAll('.slot-delete-btn').forEach((btn) => {
            btn.addEventListener('click', (e) => {
                const id = e.target.getAttribute('data-id');
                scheduleSlots = scheduleSlots.filter((s) => s.id !== id);
                saveScheduleSlots(scheduleSlots);
                renderSlotCards();
                updateScheduleSummaryBadge();
            });
        });
    }

    function updateScheduleSummaryBadge() {
        if (!scheduleSummaryBadge) return;
        const totalSelected = accumulatedFiles.length;
        const totalConfigured = scheduleSlots.reduce(
            (acc, s) => acc + (parseInt(s.videoCount, 10) || 0),
            0
        );
        scheduleSummaryBadge.innerText = `Đã cấu hình: ${totalConfigured}/${totalSelected} video`;
        if (totalConfigured !== totalSelected || totalConfigured === 0) {
            scheduleSummaryBadge.classList.add('mismatch');
        } else {
            scheduleSummaryBadge.classList.remove('mismatch');
        }
    }

    function updateUIOnFilesSelected() {
        if (accumulatedFiles.length > 0) {
            fileLabel.innerHTML = `<span>📁</span> Đã chọn (${accumulatedFiles.length})`;
            estTimeBadge.style.display = 'inline-block';
            updateEstimatedCompletionTime();
        } else {
            fileLabel.innerHTML = `<span>📁</span> Choose Files`;
            estTimeBadge.style.display = 'none';
        }
    }

    function updateEstimatedCompletionTime() {
        if (accumulatedFiles.length === 0) {
            estTimeBadge.style.display = 'none';
            return;
        }

        const remainingVideos = isRunning
            ? Math.max(0, accumulatedFiles.length - currentVideoIndex)
            : accumulatedFiles.length;

        const rawDelay = parseFloat(delayMinutesInput.value);
        const delayMins = (!isNaN(rawDelay) && rawDelay >= 0) ? rawDelay : 0;

        const processingTimePerVideoMins = 1.5;
        const remainingDelayIntervals = Math.max(0, remainingVideos - 1);
        const totalRemainingMins =
            (remainingVideos * processingTimePerVideoMins) + (remainingDelayIntervals * delayMins);

        const completionTime = new Date(Date.now() + totalRemainingMins * 60000);
        const hours = String(completionTime.getHours()).padStart(2, '0');
        const minutes = String(completionTime.getMinutes()).padStart(2, '0');

        estTimeBadge.style.display = 'inline-block';
        estTimeBadge.innerText = `Dự kiến: ${hours}:${minutes}`;
    }

    function updateStepsUI(currentStep) {
        for (let i = 0; i <= 9; i++) {
            const stepEl = document.getElementById(`step-${i}`);
            if (!stepEl) continue;
            const iconEl = stepEl.querySelector('.step-icon');

            stepEl.classList.remove('active', 'done');
            iconEl.classList.remove('spinning');

            if (i < currentStep) {
                stepEl.classList.add('done');
                iconEl.innerText = '✓';
            } else if (i === currentStep) {
                stepEl.classList.add('active');
                iconEl.innerHTML = '<span class="spinning">⏳</span>';
            } else {
                iconEl.innerText = '○';
            }
        }
        const stepPercent = Math.min(100, Math.max(0, (currentStep / 9) * 100));
        stepProgressBarFill.style.width = `${stepPercent}%`;
    }

    async function runInterVideoDelay(getDelayMs) {
        const initialDelayMs = getDelayMs();
        if (initialDelayMs <= 0 || isStopRequested) return;

        workflowBox.style.display = 'none';
        delayPanel.style.display = 'block';
        isSkipDelayRequested = false;

        activeDelayWait = createInterVideoDelayWait({
            getDelayMs,
            isStopped: () => isStopRequested,
            isSkipped: () => isSkipDelayRequested,
            onTick: (remainingMs) => {
                delayTimerText.innerText = formatMinutesSeconds(remainingMs);
                updateEstimatedCompletionTime();
            }
        });

        await activeDelayWait.promise;
        activeDelayWait = null;
        delayPanel.style.display = 'none';
        isSkipDelayRequested = false;
    }

    // Main Start/Stop button handler
    uploadBtn.addEventListener('click', async () => {
        if (!isRunning) {
            if (accumulatedFiles.length === 0) {
                statusDiv.style.color = '#ff4d4d';
                statusDiv.innerText = 'Vui lòng chọn ít nhất một file video!';
                return;
            }

            const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
            if (!tab || !tab.url || !tab.url.includes('tiktok.com')) {
                statusDiv.style.color = '#ff4d4d';
                statusDiv.innerText = 'Hãy mở trang TikTok Studio trước!';
                return;
            }

            if (currentMode === 'scheduled') {
                const validation = validateSchedule(scheduleSlots, accumulatedFiles.length);
                if (!validation.valid) {
                    statusDiv.style.color = '#ff4d4d';
                    statusDiv.innerText = validation.message;
                    return;
                }
                await startScheduledWorkflow(tab.id);
            } else {
                await startImmediateWorkflow(tab.id);
            }
        } else {
            isStopRequested = true;
            isSkipDelayRequested = true;
            isSkipSlotRequested = true;
            if (activeDelayWait) {
                activeDelayWait.cancel();
                activeDelayWait = null;
            }
            if (activeScheduleWait) {
                activeScheduleWait.cancel();
                activeScheduleWait = null;
            }
            statusDiv.style.color = '#ff4d4d';
            statusDiv.innerText = 'Đã dừng tiến trình!';
        }
    });

    async function startImmediateWorkflow(tabId) {
        isRunning = true;
        isStopRequested = false;
        isSkipDelayRequested = false;
        successfullyUploadedFiles = [];
        currentVideoIndex = 0;

        uploadBtn.innerText = '■ Stop';
        uploadBtn.style.background = 'linear-gradient(135deg, #333, #222)';
        uploadBtn.style.border = '1px solid #fe2c55';

        guidePanel.style.display = 'none';
        modeSelector.style.display = 'none';
        progressPanel.style.display = 'block';
        statusDiv.innerText = '';

        videoFileInput.disabled = true;
        fileLabel.classList.add('disabled');

        const filesArray = accumulatedFiles;
        const totalVideos = filesArray.length;

        for (let i = 0; i < totalVideos; i++) {
            if (isStopRequested) break;
            currentVideoIndex = i;
            const file = filesArray[i];

            const percent = Math.round((i / totalVideos) * 100);
            videoCountText.innerText = `Đã đăng: ${i}/${totalVideos}`;
            percentText.innerText = `${percent}%`;
            progressBarFill.style.width = `${percent}%`;
            updateEstimatedCompletionTime();

            workflowBox.style.display = 'block';
            delayPanel.style.display = 'none';
            updateStepsUI(0);

            try {
                const base64Data = await convertFileToBase64(file);
                if (isStopRequested) break;

                const successWorkflow = await runStepByStepWorkflow(
                    tabId,
                    base64Data,
                    file.name,
                    file.type,
                    (stepIdx) => updateStepsUI(stepIdx),
                    () => isStopRequested,
                    () => !autoRestoreStep4Toggle || autoRestoreStep4Toggle.checked
                );

                if (!successWorkflow || isStopRequested) break;

                successfullyUploadedFiles.push(file.name);
                const finalCompleted = i + 1;
                const finalPercent = Math.round((finalCompleted / totalVideos) * 100);
                videoCountText.innerText = `Đã đăng: ${finalCompleted}/${totalVideos}`;
                percentText.innerText = `${finalPercent}%`;
                progressBarFill.style.width = `${finalPercent}%`;
                updateStepsUI(10);
                currentVideoIndex = finalCompleted;
                updateEstimatedCompletionTime();

                if (i < totalVideos - 1 && !isStopRequested) {
                    await runInterVideoDelay(() => {
                        const latestRaw = parseFloat(delayMinutesInput.value);
                        return (!isNaN(latestRaw) && latestRaw >= 0) ? latestRaw * 60000 : 0;
                    });
                }
            } catch (err) {
                if (!isStopRequested) {
                    statusDiv.style.color = '#ff4d4d';
                    statusDiv.innerText = `Lỗi ở video ${file.name}: ${err.message}`;
                }
                break;
            }
        }

        finalizeAndShowThankYou();
    }

    async function startScheduledWorkflow(tabId) {
        allocateVideosToSlots(scheduleSlots);
        renderSlotCards();

        currentSlotIndex = 0;
        isRunning = true;
        isStopRequested = false;
        isSkipSlotRequested = false;
        successfullyUploadedFiles = [];

        uploadBtn.innerText = '■ Stop';
        uploadBtn.style.background = 'linear-gradient(135deg, #333, #222)';
        uploadBtn.style.border = '1px solid #fe2c55';

        videoFileInput.disabled = true;
        fileLabel.classList.add('disabled');
        modeSelector.style.display = 'none';
        scheduleSection.style.display = 'none';
        statusDiv.innerText = '';

        while (currentSlotIndex < scheduleSlots.length && !isStopRequested) {
            const slot = scheduleSlots[currentSlotIndex];
            const targetTs = getTargetTimestampForTimeStr(slot.startTime);
            isSkipSlotRequested = false;

            scheduleProgressPanel.style.display = 'block';
            progressPanel.style.display = 'none';
            currentSlotTitle.innerText = `Đang chờ khung giờ ${slot.startTime} (${slot.videoCount} video)`;

            activeScheduleWait = createSlotTargetWait({
                targetTimestamp: targetTs,
                isStopped: () => isStopRequested,
                isSkipped: () => isSkipSlotRequested,
                onTick: (diffMs) => {
                    nextSlotCountdown.innerText = formatHoursMinutesSeconds(diffMs);
                }
            });

            await activeScheduleWait.promise;
            activeScheduleWait = null;

            if (isStopRequested) break;

            scheduleProgressPanel.style.display = 'none';
            progressPanel.style.display = 'block';

            const slotFiles = accumulatedFiles.slice(slot.assignedStartIndex, slot.assignedEndIndex);
            const slotTotal = slotFiles.length;

            for (let j = 0; j < slotTotal; j++) {
                if (isStopRequested) break;
                const globalIndex = slot.assignedStartIndex + j;
                currentVideoIndex = globalIndex;
                const file = slotFiles[j];

                const overallPercent = Math.round((globalIndex / accumulatedFiles.length) * 100);
                videoCountText.innerText = `Khung ${slot.startTime} - Đã đăng: ${globalIndex}/${accumulatedFiles.length}`;
                percentText.innerText = `${overallPercent}%`;
                progressBarFill.style.width = `${overallPercent}%`;
                updateEstimatedCompletionTime();

                workflowBox.style.display = 'block';
                delayPanel.style.display = 'none';
                updateStepsUI(0);

                try {
                    const base64Data = await convertFileToBase64(file);
                    if (isStopRequested) break;

                    const successWorkflow = await runStepByStepWorkflow(
                        tabId,
                        base64Data,
                        file.name,
                        file.type,
                        (stepIdx) => updateStepsUI(stepIdx),
                        () => isStopRequested,
                        () => !autoRestoreStep4Toggle || autoRestoreStep4Toggle.checked
                    );

                    if (!successWorkflow || isStopRequested) break;

                    successfullyUploadedFiles.push(file.name);
                    const completedCount = globalIndex + 1;
                    const completedPercent = Math.round((completedCount / accumulatedFiles.length) * 100);
                    videoCountText.innerText = `Khung ${slot.startTime} - Đã đăng: ${completedCount}/${accumulatedFiles.length}`;
                    percentText.innerText = `${completedPercent}%`;
                    progressBarFill.style.width = `${completedPercent}%`;
                    updateStepsUI(10);
                    currentVideoIndex = completedCount;
                    updateEstimatedCompletionTime();

                    if (j < slotTotal - 1 && !isStopRequested) {
                        const slotDelayMs = (slot.intervalDelayMinutes || 0) * 60000;
                        await runInterVideoDelay(() => slotDelayMs);
                    }
                } catch (err) {
                    if (!isStopRequested) {
                        statusDiv.style.color = '#ff4d4d';
                        statusDiv.innerText = `Lỗi ở video ${file.name}: ${err.message}`;
                    }
                    break;
                }
            }

            currentSlotIndex++;
        }

        finalizeAndShowThankYou();
    }

    async function finalizeAndShowThankYou() {
        isRunning = false;

        videoFileInput.disabled = false;
        fileLabel.classList.remove('disabled');
        modeSelector.style.display = 'flex';
        if (currentMode === 'scheduled') {
            scheduleSection.style.display = 'block';
        }

        currentVideoIndex = 0;
        updateEstimatedCompletionTime();

        const textToCopy = successfullyUploadedFiles.join('\n');
        if (textToCopy.length > 0) {
            if (navigator.clipboard && navigator.clipboard.writeText) {
                try {
                    await navigator.clipboard.writeText(textToCopy);
                } catch (err) {
                    copyUsingFallback(textToCopy);
                }
            } else {
                copyUsingFallback(textToCopy);
            }
        }

        function copyUsingFallback(text) {
            const textarea = document.createElement('textarea');
            textarea.value = text;
            document.body.appendChild(textarea);
            textarea.select();
            try {
                document.execCommand('copy');
            } catch (err) {
                console.error('Lỗi sao chép clipboard:', err);
            }
            document.body.removeChild(textarea);
        }

        if (rowFileInput) rowFileInput.style.display = 'none';
        if (autoRestoreRow) autoRestoreRow.style.display = 'none';
        if (guidePanel) guidePanel.style.display = 'none';
        if (scheduleSection) scheduleSection.style.display = 'none';
        if (modeSelector) modeSelector.style.display = 'none';
        progressPanel.style.display = 'none';
        scheduleProgressPanel.style.display = 'none';
        statusDiv.style.display = 'none';

        const thankYouHtml = `
            <div id="thankYouPanel" style="display: block;">
                <h4>Cảm ơn bạn!</h4>
                <p>Tiến trình đăng video đã hoàn tất hoặc đã dừng.</p>
                <p style="color: #00ffcc; margin-top: 6px; font-size: 10px;">Đã copy ${successfullyUploadedFiles.length} tên file vào clipboard!</p>
                <p style="color: #a0a0ab; margin-top: 10px; font-size: 9px;">Popup sẽ tự động đóng sau 5 giây...</p>
            </div>
        `;

        const container = document.getElementById('popupThankYou');
        if (container) {
            container.innerHTML = thankYouHtml;
            container.style.display = 'block';
        }

        setTimeout(() => {
            window.close();
        }, 5000);
    }
});
