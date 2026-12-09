import type { PermissionCheck } from '@/lib/player';

export function canViewEscalations(hasPermission: PermissionCheck): boolean {
    return (
        hasPermission('nookure.staff.warn.escalation.view') ||
        hasPermission('nookure.staff.warn.escalation.approve') ||
        hasPermission('nookure.staff.admin')
    );
}

export function canApproveEscalations(hasPermission: PermissionCheck): boolean {
    return hasPermission('nookure.staff.warn.escalation.approve') || hasPermission('nookure.staff.admin');
}

export function canForceApproveEscalations(hasPermission: PermissionCheck): boolean {
    return hasPermission('nookure.staff.warn.escalation.approve.force') || hasPermission('nookure.staff.admin');
}

export function formatEscalationDuration(seconds?: number): string | null {
    if (!seconds || seconds <= 0) return null;
    const total = Math.round(seconds);
    if (total < 60) return `${total}s`;
    const mins = Math.floor(total / 60);
    const remSec = total % 60;
    if (mins < 60) return remSec > 0 ? `${mins}m ${remSec}s` : `${mins}m`;
    const hours = Math.floor(mins / 60);
    const remMin = mins % 60;
    if (hours < 24) return remMin > 0 ? `${hours}h ${remMin}m` : `${hours}h`;
    const days = Math.floor(hours / 24);
    const remHours = hours % 24;
    return remHours > 0 ? `${days}d ${remHours}h` : `${days}d`;
}
