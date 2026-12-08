export interface CefQueryRequest {
    request: string;
    persistent?: boolean;
    onSuccess?: (response: string) => void;
    onFailure?: (error_code: number, error_message: string) => void;
}

declare global {
    interface Window {
        cefQuery?: (request: CefQueryRequest) => number;
        cefQueryCancel?: (queryId: number) => void;
    }
}

export {};
