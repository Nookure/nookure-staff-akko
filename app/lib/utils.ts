import type { ActionLocation } from '@/protocol/action';
import { useSettingsStore } from '@/store/settings-store';

export { cn } from 'cn';

export const formatLocation = (loc?: ActionLocation | null): string => {
    if (!loc) return '';
    const x = Math.round(loc.x);
    const y = Math.round(loc.y);
    const z = Math.round(loc.z);
    return `${loc.world} (${x}, ${y}, ${z})`;
};

export const normalizeTimestampMs = (timestamp: number): number => {
    return timestamp < 1e11 ? timestamp * 1000 : timestamp;
};

export const formatActionTimestamp = (timestamp: number): string => {
    if (!timestamp) return '–';
    const tsMs = normalizeTimestampMs(timestamp);
    const date = new Date(tsMs);
    if (isNaN(date.getTime())) return '–';

    const hour12 = useSettingsStore.getState().timeFormat === '12h';
    return date.toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12,
    });
};

export const formatActionFullDate = (timestamp: number): string => {
    if (!timestamp) return '–';
    const tsMs = timestamp < 1e11 ? timestamp * 1000 : timestamp;
    const date = new Date(tsMs);
    if (isNaN(date.getTime())) return '–';

    const hour12 = useSettingsStore.getState().timeFormat === '12h';
    return `${date.toLocaleDateString()} ${date.toLocaleTimeString([], { hour12 })}`;
};

export const formatTimeAgo = (timestamp: number): string => {
    if (!timestamp) return '';
    const tsMs = timestamp < 1e11 ? timestamp * 1000 : timestamp;
    const now = Date.now();
    const diffSec = Math.max(0, Math.floor((now - tsMs) / 1000));

    if (diffSec < 5) return 'just now';
    if (diffSec < 60) return `${diffSec}s`;
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return `${diffMin}m`;
    const diffHours = Math.floor(diffMin / 60);
    if (diffHours < 24) return `${diffHours}h`;
    const diffDays = Math.floor(diffHours / 24);
    return `${diffDays}d`;
};
