import { useEffect } from 'react';
import { create } from 'zustand';

export type Theme = 'light' | 'dark' | 'system';
export type ResolvedTheme = 'light' | 'dark';

const STORAGE_KEY = 'color-scheme';

function readStoredTheme(): Theme {
    if (typeof window === 'undefined') {
        return 'system';
    }
    try {
        const stored = window.localStorage.getItem(STORAGE_KEY);
        if (stored === 'light' || stored === 'dark') {
            return stored;
        }
    } catch {
        // Ignore storage errors (e.g. blocked site data)
    }
    return 'system';
}

function writeStoredTheme(theme: Theme): void {
    if (typeof window === 'undefined') {
        return;
    }
    try {
        if (theme === 'system') {
            window.localStorage.removeItem(STORAGE_KEY);
        } else {
            window.localStorage.setItem(STORAGE_KEY, theme);
        }
    } catch {
        // Ignore storage errors (e.g. blocked site data)
    }
}

function getSystemTheme(): ResolvedTheme {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
        return 'light';
    }
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function resolveTheme(theme: Theme, systemTheme: ResolvedTheme): ResolvedTheme {
    return theme === 'system' ? systemTheme : theme;
}

function applyThemeToDocument(theme: Theme, resolvedTheme: ResolvedTheme): void {
    if (typeof document === 'undefined') {
        return;
    }
    const meta = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');
    if (meta) {
        meta.content = theme === 'system' ? 'light dark' : theme;
    }
    document.documentElement.classList.toggle('dark', resolvedTheme === 'dark');
}

interface ThemeState {
    theme: Theme;
    systemTheme: ResolvedTheme;
    setTheme: (theme: Theme) => void;
    syncFromEnvironment: () => void;
    toggleTheme: () => void;
}

export const useThemeStore = create<ThemeState>((set, get) => ({
    theme: 'system',
    systemTheme: 'light',
    setTheme: (theme) => {
        writeStoredTheme(theme);
        const systemTheme = getSystemTheme();
        const resolved = resolveTheme(theme, systemTheme);
        applyThemeToDocument(theme, resolved);
        set({ theme, systemTheme });
    },
    syncFromEnvironment: () => {
        const theme = readStoredTheme();
        const systemTheme = getSystemTheme();
        const resolved = resolveTheme(theme, systemTheme);
        applyThemeToDocument(theme, resolved);
        set({ theme, systemTheme });
    },
    toggleTheme: () => {
        const { theme, systemTheme, setTheme } = get();
        const currentResolved = resolveTheme(theme, systemTheme);
        const target: ResolvedTheme = currentResolved === 'dark' ? 'light' : 'dark';
        // Revert to system when toggling back to match current system preference
        setTheme(target === systemTheme ? 'system' : target);
    },
}));

let listenersAttached = false;

function ensureThemeListeners(): void {
    if (listenersAttached || typeof window === 'undefined') {
        return;
    }
    listenersAttached = true;

    useThemeStore.getState().syncFromEnvironment();

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleMediaChange = () => {
        const { theme } = useThemeStore.getState();
        const systemTheme = getSystemTheme();
        const resolved = resolveTheme(theme, systemTheme);
        applyThemeToDocument(theme, resolved);
        useThemeStore.setState({ systemTheme });
    };
    mediaQuery.addEventListener('change', handleMediaChange);

    const handleStorage = (event: StorageEvent) => {
        if (event.key === STORAGE_KEY || event.key === null) {
            useThemeStore.getState().syncFromEnvironment();
        }
    };
    window.addEventListener('storage', handleStorage);
}

/**
 * React Hook for reading and updating the active color scheme.
 */
export function useTheme() {
    const { theme, systemTheme, setTheme, toggleTheme } = useThemeStore();

    useEffect(() => {
        ensureThemeListeners();
    }, []);

    return {
        theme,
        systemTheme,
        resolvedTheme: resolveTheme(theme, systemTheme),
        setTheme,
        toggleTheme,
    };
}

export default useTheme;
