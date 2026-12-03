// Shared fetch utility with timeout handling
// Use this for all external API calls to prevent hanging requests

/**
 * Fetch with timeout support
 * @param url - URL to fetch
 * @param options - Fetch options
 * @param timeoutMs - Timeout in milliseconds (default: 10000ms)
 * @returns Promise<Response>
 * @throws Error if timeout or fetch fails
 */
export async function fetchWithTimeout(
    url: string,
    options: RequestInit = {},
    timeoutMs: number = 10000
): Promise<Response> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

    try {
        const response = await fetch(url, {
            ...options,
            signal: controller.signal,
        });
        clearTimeout(timeoutId);
        return response;
    } catch (error) {
        clearTimeout(timeoutId);
        if (error instanceof Error && error.name === 'AbortError') {
            throw new Error(`Request timeout after ${timeoutMs}ms`);
        }
        throw error;
    }
}

/** Logs errors to the console during development only. Nothing is sent anywhere. */
export function logError(message: string, context?: Record<string, unknown>): void {
    if (process.env.NODE_ENV === 'development') {
        console.error(`[ERROR] ${message}`, context);
    }
}
