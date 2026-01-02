// lib/time.js
export function getCurrentTime(req) {
    // Support deterministic time for testing
    if (process.env.TEST_MODE === '1' && req.headers['x-test-now-ms']) {
        return parseInt(req.headers['x-test-now-ms'], 10);
    }
    return Date.now();
}

export function isExpired(expiresAt, currentTime) {
    if (!expiresAt) return false;
    return currentTime >= expiresAt;
}
