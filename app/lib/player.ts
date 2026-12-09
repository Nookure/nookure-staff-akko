import type { PlayerNoteEntry } from '@/protocol/player';

export const MAX_NOTE_LENGTH = 1024;
export const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type PermissionCheck = (permission: string) => boolean;

export function isUuid(value?: string | null): boolean {
    if (!value) return false;
    return UUID_REGEX.test(value.trim());
}

export function formatPlaytimeSeconds(seconds: number): string {
    const safe = Math.max(0, Math.round(seconds));
    if (safe < 60) return `${safe}s`;
    const mins = Math.floor(safe / 60);
    const remSec = safe % 60;
    if (mins < 60) return remSec > 0 ? `${mins}m ${remSec}s` : `${mins}m`;
    const hours = Math.floor(mins / 60);
    const remMin = mins % 60;
    if (hours < 24) return remMin > 0 ? `${hours}h ${remMin}m` : `${hours}h`;
    const days = Math.floor(hours / 24);
    const remHours = hours % 24;
    return remHours > 0 ? `${days}d ${remHours}h` : `${days}d`;
}

export function canSeeAdminNotes(hasPermission: PermissionCheck): boolean {
    return hasPermission('nookure.staff.notes.admin') || hasPermission('nookure.staff.admin');
}

export function canSeeNotes(hasPermission: PermissionCheck): boolean {
    return (
        canSeeAdminNotes(hasPermission) ||
        hasPermission('nookure.staff.notes.list') ||
        hasPermission('nookure.staff.notes')
    );
}

export function canCreateNotes(hasPermission: PermissionCheck): boolean {
    return canSeeAdminNotes(hasPermission) || hasPermission('nookure.staff.notes.add');
}

export function canEditNote(
    note: PlayerNoteEntry,
    currentUserUuid: string,
    hasPermission: PermissionCheck
): boolean {
    if (canSeeAdminNotes(hasPermission)) return true;
    const isOwn =
        Boolean(currentUserUuid) &&
        Boolean(note.createdBy?.uuid) &&
        note.createdBy!.uuid.toLowerCase() === currentUserUuid.toLowerCase();
    if (isOwn) {
        return hasPermission('nookure.staff.notes.edit') || hasPermission('nookure.staff.notes.edit.others');
    }
    return hasPermission('nookure.staff.notes.edit.others');
}

export function canDeleteNote(
    note: PlayerNoteEntry,
    currentUserUuid: string,
    hasPermission: PermissionCheck
): boolean {
    if (canSeeAdminNotes(hasPermission)) return true;
    const isOwn =
        Boolean(currentUserUuid) &&
        Boolean(note.createdBy?.uuid) &&
        note.createdBy!.uuid.toLowerCase() === currentUserUuid.toLowerCase();
    if (isOwn) {
        return hasPermission('nookure.staff.notes.remove') || hasPermission('nookure.staff.notes.remove.others');
    }
    return hasPermission('nookure.staff.notes.remove.others');
}

export function canSeePunishments(hasPermission: PermissionCheck): boolean {
    return hasPermission('nookure.staff.history') || hasPermission('nookure.staff.admin');
}

export function canSeeAlts(hasPermission: PermissionCheck): boolean {
    return hasPermission('nookure.staff.dupeip') || hasPermission('nookure.staff.admin');
}

export function canSeeStats(hasPermission: PermissionCheck): boolean {
    return hasPermission('nookure.staff.statistics.view') || hasPermission('nookure.staff.admin');
}

export function canSeeActions(hasPermission: PermissionCheck): boolean {
    return hasPermission('nookure.staff.actions.view') || hasPermission('nookure.staff.admin');
}

export function canSeeInventories(hasPermission: PermissionCheck): boolean {
    return (
        hasPermission('nookure.staff.rollback.view') ||
        hasPermission('nookure.staff.rollback') ||
        hasPermission('nookure.staff.admin')
    );
}
