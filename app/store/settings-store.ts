import { useEffect } from 'react';
import { create } from 'zustand';

export type TimeFormat = '24h' | '12h';

const STORAGE_KEY = 'app-settings';

interface StoredSettings {
    timeFormat?: TimeFormat;
}

function readStoredSettings(): { timeFormat: TimeFormat } {
    if (typeof window === 'undefined') {
        return { timeFormat: '24h' };
    }
    try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (raw) {
            const parsed = JSON.parse(raw) as StoredSettings;
            if (parsed.timeFormat === '12h' || parsed.timeFormat === '24h') {
                return { timeFormat: parsed.timeFormat };
            }
        }
    } catch {
    }
    return { timeFormat: '24h' };
}

function writeStoredSettings(settings: StoredSettings): void {
    if (typeof window === 'undefined') {
        return;
    }
    try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch {
    }
}

interface SettingsState {
    timeFormat: TimeFormat;
    setTimeFormat: (timeFormat: TimeFormat) => void;
    syncFromEnvironment: () => void;
}

export const useSettingsStore = create<SettingsState>((set) => ({
    timeFormat: '24h',
    setTimeFormat: (timeFormat) => {
        writeStoredSettings({ timeFormat });
        set({ timeFormat });
    },
    syncFromEnvironment: () => {
        const { timeFormat } = readStoredSettings();
        set({ timeFormat });
    },
}));

let listenersAttached = false;

function ensureSettingsListeners(): void {
    if (listenersAttached || typeof window === 'undefined') {
        return;
    }
    listenersAttached = true;

    useSettingsStore.getState().syncFromEnvironment();

    const handleStorage = (event: StorageEvent) => {
        if (event.key === STORAGE_KEY || event.key === null) {
            useSettingsStore.getState().syncFromEnvironment();
        }
    };
    window.addEventListener('storage', handleStorage);
}

export function useSettings() {
    const { timeFormat, setTimeFormat } = useSettingsStore();

    useEffect(() => {
        ensureSettingsListeners();
    }, []);

    return {
        timeFormat,
        hour12: timeFormat === '12h',
        setTimeFormat,
    };
}
