import { create } from 'zustand';

export interface PageTitleConfig {
    title: string;
    subtitle?: string;
    documentTitle?: string;
}

interface PageTitleStore extends PageTitleConfig {
    ownerId: symbol | null;
    setPageTitle: (ownerId: symbol, config: PageTitleConfig) => void;
    clearPageTitle: (ownerId: symbol) => void;
}

export const usePageTitleStore = create<PageTitleStore>((set) => ({
    ownerId: null,
    title: '',
    subtitle: undefined,
    documentTitle: undefined,
    setPageTitle: (ownerId, config) =>
        set({
            ownerId,
            title: config.title,
            subtitle: config.subtitle,
            documentTitle: config.documentTitle,
        }),
    clearPageTitle: (ownerId) =>
        set((state) => {
            if (state.ownerId !== ownerId) {
                return state;
            }
            return {
                ownerId: null,
                title: '',
                subtitle: undefined,
                documentTitle: undefined,
            };
        }),
}));
