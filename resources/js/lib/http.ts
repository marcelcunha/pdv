function xsrfToken(): string {
    const match = document.cookie.match(/(?:^|; )XSRF-TOKEN=([^;]*)/);

    return match ? decodeURIComponent(match[1]) : '';
}

export class HttpError extends Error {
    constructor(
        public status: number,
        public body: { message?: string; errors?: Record<string, string[]> },
    ) {
        super(body.message ?? `HTTP ${status}`);
    }
}

/** Small JSON fetch helper for the non-Inertia endpoints (POS lookups). */
export async function http<T>(
    url: string,
    init: { method?: string; body?: unknown; signal?: AbortSignal } = {},
): Promise<T> {
    const response = await fetch(url, {
        method: init.method ?? 'GET',
        signal: init.signal,
        credentials: 'same-origin',
        headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
            'X-Requested-With': 'XMLHttpRequest',
            'X-XSRF-TOKEN': xsrfToken(),
        },
        body: init.body === undefined ? undefined : JSON.stringify(init.body),
    });

    const data: unknown = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new HttpError(response.status, data as HttpError['body']);
    }

    return data as T;
}
