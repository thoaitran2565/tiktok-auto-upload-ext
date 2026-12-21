/**
 * Interruptible wall-clock timer controllers.
 *
 * Ensures that cancelling/skipping an active wait clears the underlying
 * timer AND immediately resolves the awaiting Promise so workflows never hang.
 */

/**
 * Wait for an inter-video delay using 250ms wall-clock polling.
 * Returns { promise, cancel }. Calling cancel() is idempotent and resolves immediately.
 */
export function createInterVideoDelayWait({ getDelayMs, isStopped, isSkipped, onTick }) {
    let timerId = null;
    let settled = false;
    let settleResolve = null;

    const finish = () => {
        if (settled) return;
        settled = true;
        if (timerId !== null) {
            clearTimeout(timerId);
            timerId = null;
        }
        if (settleResolve) {
            const r = settleResolve;
            settleResolve = null;
            r();
        }
    };

    const delayStartTime = Date.now();

    const promise = new Promise((resolve) => {
        settleResolve = resolve;

        const tick = () => {
            if (settled || isStopped() || isSkipped()) {
                return finish();
            }

            const targetDelayMs = getDelayMs();
            const elapsedMs = Date.now() - delayStartTime;
            const remainingMs = targetDelayMs - elapsedMs;

            if (remainingMs <= 0) {
                return finish();
            }

            if (onTick) {
                onTick(remainingMs);
            }

            timerId = setTimeout(tick, 250);
        };

        tick();
    });

    return {
        promise,
        cancel: finish
    };
}

/**
 * Wait until a scheduled slot's target timestamp is reached using 1000ms wall-clock polling.
 * Returns { promise, cancel }. Calling cancel() is idempotent and resolves immediately.
 */
export function createSlotTargetWait({ targetTimestamp, isStopped, isSkipped, onTick }) {
    let timerId = null;
    let settled = false;
    let settleResolve = null;

    const finish = () => {
        if (settled) return;
        settled = true;
        if (timerId !== null) {
            clearInterval(timerId);
            timerId = null;
        }
        if (settleResolve) {
            const r = settleResolve;
            settleResolve = null;
            r();
        }
    };

    const promise = new Promise((resolve) => {
        settleResolve = resolve;

        const checkCountdown = () => {
            if (settled || isStopped() || isSkipped()) {
                return finish();
            }

            const diffMs = targetTimestamp - Date.now();
            if (diffMs <= 0) {
                return finish();
            }

            if (onTick) {
                onTick(diffMs);
            }
        };

        checkCountdown();
        if (!settled) {
            timerId = setInterval(checkCountdown, 1000);
        }
    });

    return {
        promise,
        cancel: finish
    };
}
