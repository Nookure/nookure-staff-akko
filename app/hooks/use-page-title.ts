import { usePageTitleStore } from '@/store/page-title-store';
import { useEffect, useRef } from 'react';

export interface UsePageTitleOptions {
    subtitle?: string;
    documentTitle?: string;
}

export function usePageTitle(title: string, options?: UsePageTitleOptions) {
    const setPageTitle = usePageTitleStore((state) => state.setPageTitle);
    const clearPageTitle = usePageTitleStore((state) => state.clearPageTitle);
    const ownerIdRef = useRef<symbol | null>(null);

    if (!ownerIdRef.current) {
        ownerIdRef.current = Symbol('page-title');
    }

    const subtitle = options?.subtitle;
    const documentTitle = options?.documentTitle;

    useEffect(() => {
        if (!ownerIdRef.current) return;
        setPageTitle(ownerIdRef.current, { title, subtitle, documentTitle });
    }, [title, subtitle, documentTitle, setPageTitle]);

    useEffect(() => {
        const ownerId = ownerIdRef.current;
        return () => {
            if (ownerId) {
                clearPageTitle(ownerId);
            }
        };
    }, [clearPageTitle]);
}
