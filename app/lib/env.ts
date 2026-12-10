declare global {
    interface Window {
        __ENV__?: {
            DAIANA_HOST?: string;
        };
    }
}

export function getDaianaHost(): string {
    if (typeof window !== 'undefined' && window.__ENV__?.DAIANA_HOST) {
        return window.__ENV__.DAIANA_HOST;
    }

    return import.meta.env.VITE_DAIANA_HOST || 'https://daiana.nookure.com';
}
