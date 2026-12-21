/**
 * Pure scheduling helpers: FIFO allocation, schedule validation, and time formatting.
 */

/**
 * Sort slots chronologically and assign sequential FIFO file index ranges.
 * @param {Array} scheduleSlots
 */
export function allocateVideosToSlots(scheduleSlots) {
    let cursor = 0;
    scheduleSlots.sort((a, b) => a.startTime.localeCompare(b.startTime));
    scheduleSlots.forEach((slot) => {
        const count = parseInt(slot.videoCount, 10) || 0;
        slot.assignedStartIndex = cursor;
        slot.assignedEndIndex = cursor + count;
        cursor += count;
    });
}

/**
 * Convert an "HH:MM" string into today's Unix timestamp (ms).
 * @param {string} timeStr
 * @returns {number}
 */
export function getTargetTimestampForTimeStr(timeStr) {
    const [hh, mm] = timeStr.split(':').map(Number);
    const targetDate = new Date();
    targetDate.setHours(hh, mm, 0, 0);
    return targetDate.getTime();
}

/**
 * Validate configured schedule slots against selected file count and current system time.
 * @param {Array} scheduleSlots
 * @param {number} totalSelectedFiles
 * @returns {{ valid: boolean, message?: string }}
 */
export function validateSchedule(scheduleSlots, totalSelectedFiles) {
    if (!Array.isArray(scheduleSlots) || scheduleSlots.length === 0) {
        return { valid: false, message: 'Vui lòng thêm ít nhất một khung giờ hẹn!' };
    }

    const totalConfigured = scheduleSlots.reduce(
        (acc, s) => acc + (parseInt(s.videoCount, 10) || 0),
        0
    );

    if (totalConfigured !== totalSelectedFiles) {
        return {
            valid: false,
            message: `Tổng số video của các khung giờ (${totalConfigured}) không khớp số video đã chọn (${totalSelectedFiles})!`
        };
    }

    const now = Date.now();
    for (const slot of scheduleSlots) {
        if (!slot.startTime || !/^([01]\d|2[0-3]):([0-5]\d)$/.test(slot.startTime)) {
            return {
                valid: false,
                message: `Khung giờ "${slot.startTime}" không đúng định dạng HH:MM!`
            };
        }
        const targetTs = getTargetTimestampForTimeStr(slot.startTime);
        if (targetTs <= now) {
            return {
                valid: false,
                message: `Khung giờ ${slot.startTime} đã trôi qua so với giờ hiện tại! Vui lòng chọn giờ trong tương lai.`
            };
        }
    }

    return { valid: true };
}

/**
 * Format remaining milliseconds as MM:SS.
 * @param {number} remainingMs
 * @returns {string}
 */
export function formatMinutesSeconds(remainingMs) {
    const safeMs = Math.max(0, remainingMs);
    const minutesLeft = Math.floor(safeMs / 60000);
    const secondsLeft = Math.floor((safeMs % 60000) / 1000);
    return `${String(minutesLeft).padStart(2, '0')}:${String(secondsLeft).padStart(2, '0')}`;
}

/**
 * Format remaining milliseconds as HH:MM:SS.
 * @param {number} remainingMs
 * @returns {string}
 */
export function formatHoursMinutesSeconds(remainingMs) {
    const safeMs = Math.max(0, remainingMs);
    const hours = Math.floor(safeMs / 3600000);
    const mins = Math.floor((safeMs % 3600000) / 60000);
    const secs = Math.floor((safeMs % 60000) / 1000);
    return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
