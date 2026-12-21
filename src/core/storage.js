/**
 * Persistent storage keys and chrome.storage.local helpers.
 */
export const STORAGE_KEY_DELAY = 'tiktok_auto_upload_delay_minutes';
export const STORAGE_KEY_SCHEDULE_SLOTS = 'tiktok_auto_upload_schedule_slots';
export const STORAGE_KEY_AUTO_RESTORE_STEP4 = 'tiktok_auto_upload_auto_restore_step4';

/**
 * Load saved immediate delay (in minutes) from chrome.storage.local.
 * @returns {Promise<number|null>}
 */
export function loadDelayMinutes() {
    return new Promise((resolve) => {
        chrome.storage.local.get([STORAGE_KEY_DELAY], (result) => {
            const saved = result[STORAGE_KEY_DELAY];
            if (saved !== undefined && saved !== null && !isNaN(parseFloat(saved)) && parseFloat(saved) >= 0) {
                resolve(parseFloat(saved));
            } else {
                resolve(null);
            }
        });
    });
}

/**
 * Persist immediate delay (in minutes) to chrome.storage.local.
 * @param {number} minutes
 */
export function saveDelayMinutes(minutes) {
    if (!isNaN(minutes) && minutes >= 0) {
        chrome.storage.local.set({ [STORAGE_KEY_DELAY]: minutes });
    }
}

/**
 * Load saved schedule slots from chrome.storage.local, falling back to a default slot.
 * @returns {Promise<Array>}
 */
export function loadScheduleSlots() {
    return new Promise((resolve) => {
        chrome.storage.local.get([STORAGE_KEY_SCHEDULE_SLOTS], (result) => {
            const savedSlots = result[STORAGE_KEY_SCHEDULE_SLOTS];
            if (Array.isArray(savedSlots) && savedSlots.length > 0) {
                resolve(savedSlots);
            } else {
                resolve([createDefaultSlot(15)]);
            }
        });
    });
}

/**
 * Persist schedule slots array to chrome.storage.local.
 * @param {Array} slots
 */
export function saveScheduleSlots(slots) {
    chrome.storage.local.set({ [STORAGE_KEY_SCHEDULE_SLOTS]: slots });
}

/**
 * Create a new default schedule slot offset by `offsetMinutes` from now.
 * @param {number} offsetMinutes
 */
export function createDefaultSlot(offsetMinutes = 30) {
    const target = new Date();
    target.setMinutes(target.getMinutes() + offsetMinutes);
    const hh = String(target.getHours()).padStart(2, '0');
    const mm = String(target.getMinutes()).padStart(2, '0');
    return {
        id: 'slot_' + Date.now() + '_' + Math.floor(Math.random() * 1000),
        startTime: `${hh}:${mm}`,
        videoCount: 1,
        intervalDelayMinutes: 5.0
    };
}

/**
 * Load auto-restore window preference for Step 4 (defaults to true).
 * @returns {Promise<boolean>}
 */
export function loadAutoRestoreStep4() {
    return new Promise((resolve) => {
        chrome.storage.local.get([STORAGE_KEY_AUTO_RESTORE_STEP4], (result) => {
            const saved = result[STORAGE_KEY_AUTO_RESTORE_STEP4];
            resolve(saved === undefined ? true : Boolean(saved));
        });
    });
}

/**
 * Persist auto-restore window preference for Step 4.
 * @param {boolean} enabled
 */
export function saveAutoRestoreStep4(enabled) {
    chrome.storage.local.set({ [STORAGE_KEY_AUTO_RESTORE_STEP4]: Boolean(enabled) });
}
