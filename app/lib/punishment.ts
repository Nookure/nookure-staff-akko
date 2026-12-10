import type { ActionEntry } from '@/protocol/action';
import { PunishmentType, type PunishmentEntry, type PunishmentEvidenceEntry } from '@/protocol/punishment';

export interface PunishmentTypeMeta {
    type: PunishmentType;
    key: 'unknown' | 'ban' | 'tempBan' | 'mute' | 'tempMute' | 'warn' | 'kick' | 'ipBan' | 'ipMute';
    badgeClass: string;
    dotClass: string;
    borderClass: string;
}

export const PUNISHMENT_TYPE_META: Record<PunishmentType, PunishmentTypeMeta> = {
    [PunishmentType.PUNISHMENT_TYPE_UNKNOWN]: {
        type: PunishmentType.PUNISHMENT_TYPE_UNKNOWN,
        key: 'unknown',
        badgeClass: 'border-zinc-500/30 bg-zinc-500/10 text-zinc-600 dark:text-zinc-400',
        dotClass: 'bg-zinc-400',
        borderClass: 'border-zinc-500/30',
    },
    [PunishmentType.BAN]: {
        type: PunishmentType.BAN,
        key: 'ban',
        badgeClass: 'border-rose-600/30 bg-rose-600/10 text-rose-700 dark:text-rose-400',
        dotClass: 'bg-rose-600',
        borderClass: 'border-rose-600/30',
    },
    [PunishmentType.TEMP_BAN]: {
        type: PunishmentType.TEMP_BAN,
        key: 'tempBan',
        badgeClass: 'border-red-500/30 bg-red-500/10 text-red-600 dark:text-red-400',
        dotClass: 'bg-red-500',
        borderClass: 'border-red-500/30',
    },
    [PunishmentType.MUTE]: {
        type: PunishmentType.MUTE,
        key: 'mute',
        badgeClass: 'border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400',
        dotClass: 'bg-amber-500',
        borderClass: 'border-amber-500/30',
    },
    [PunishmentType.TEMP_MUTE]: {
        type: PunishmentType.TEMP_MUTE,
        key: 'tempMute',
        badgeClass: 'border-yellow-500/30 bg-yellow-500/10 text-yellow-600 dark:text-yellow-400',
        dotClass: 'bg-yellow-500',
        borderClass: 'border-yellow-500/30',
    },
    [PunishmentType.WARN]: {
        type: PunishmentType.WARN,
        key: 'warn',
        badgeClass: 'border-purple-500/30 bg-purple-500/10 text-purple-600 dark:text-purple-400',
        dotClass: 'bg-purple-500',
        borderClass: 'border-purple-500/30',
    },
    [PunishmentType.KICK]: {
        type: PunishmentType.KICK,
        key: 'kick',
        badgeClass: 'border-cyan-500/30 bg-cyan-500/10 text-cyan-600 dark:text-cyan-400',
        dotClass: 'bg-cyan-500',
        borderClass: 'border-cyan-500/30',
    },
    [PunishmentType.IP_BAN]: {
        type: PunishmentType.IP_BAN,
        key: 'ipBan',
        badgeClass: 'border-rose-700/40 bg-rose-700/10 text-rose-700 dark:text-rose-400',
        dotClass: 'bg-rose-700',
        borderClass: 'border-rose-700/40',
    },
    [PunishmentType.IP_MUTE]: {
        type: PunishmentType.IP_MUTE,
        key: 'ipMute',
        badgeClass: 'border-amber-600/30 bg-amber-600/10 text-amber-700 dark:text-amber-400',
        dotClass: 'bg-amber-600',
        borderClass: 'border-amber-600/30',
    },
    [PunishmentType.UNRECOGNIZED]: {
        type: PunishmentType.UNRECOGNIZED,
        key: 'unknown',
        badgeClass: 'border-zinc-500/30 bg-zinc-500/10 text-zinc-500',
        dotClass: 'bg-zinc-400',
        borderClass: 'border-zinc-500/30',
    },
};

export const SELECTABLE_PUNISHMENT_TYPES: PunishmentType[] = [
    PunishmentType.BAN,
    PunishmentType.TEMP_BAN,
    PunishmentType.MUTE,
    PunishmentType.TEMP_MUTE,
    PunishmentType.WARN,
    PunishmentType.KICK,
    PunishmentType.IP_BAN,
    PunishmentType.IP_MUTE,
];

export const getPunishmentMeta = (type: PunishmentType): PunishmentTypeMeta => {
    return PUNISHMENT_TYPE_META[type] || PUNISHMENT_TYPE_META[PunishmentType.PUNISHMENT_TYPE_UNKNOWN];
};

export const isTemporaryPunishmentType = (type: PunishmentType): boolean => {
    return type === PunishmentType.TEMP_BAN || type === PunishmentType.TEMP_MUTE;
};

/**
 * Parses human-readable duration strings (e.g. "15m", "1h", "7d", "1d12h", "permanent") into seconds.
 * Returns undefined if permanent or empty.
 */
export const parseDurationToSeconds = (input: string): number | undefined => {
    const trimmed = input.trim().toLowerCase();
    if (!trimmed || trimmed === 'permanent' || trimmed === 'perm') {
        return undefined;
    }

    const tokenRegex = /(\d+)\s*([smhdwy]?)/g;
    let totalSeconds = 0;
    let matchedAny = false;

    for (const match of trimmed.matchAll(tokenRegex)) {
        if (!match[1]) continue;
        matchedAny = true;
        const val = parseInt(match[1], 10);
        const unit = match[2];
        switch (unit) {
            case 's':
                totalSeconds += val;
                break;
            case 'm':
                totalSeconds += val * 60;
                break;
            case 'h':
                totalSeconds += val * 3600;
                break;
            case 'd':
                totalSeconds += val * 86400;
                break;
            case 'w':
                totalSeconds += val * 604800;
                break;
            case 'y':
                totalSeconds += val * 31536000;
                break;
            default:
                totalSeconds += val;
                break;
        }
    }

    return matchedAny && totalSeconds > 0 ? totalSeconds : undefined;
};

export const formatTimeRemaining = (
    expiresAt?: number | string
): { text: string; isExpired: boolean; isPermanent: boolean } => {
    if (!expiresAt) {
        return { text: 'Permanent', isExpired: false, isPermanent: true };
    }
    const expTs = Number(expiresAt);
    if (Number.isNaN(expTs) || expTs === 0) {
        return { text: 'Permanent', isExpired: false, isPermanent: true };
    }
    const expMs = expTs < 1e11 ? expTs * 1000 : expTs;
    const diffMs = expMs - Date.now();

    if (diffMs <= 0) {
        return { text: 'Expired', isExpired: true, isPermanent: false };
    }

    const diffSec = Math.floor(diffMs / 1000);
    const days = Math.floor(diffSec / 86400);
    const hours = Math.floor((diffSec % 86400) / 3600);
    const minutes = Math.floor((diffSec % 3600) / 60);

    if (days > 0) return { text: `${days}d ${hours}h`, isExpired: false, isPermanent: false };
    if (hours > 0) return { text: `${hours}h ${minutes}m`, isExpired: false, isPermanent: false };
    return { text: `${Math.max(1, minutes)}m`, isExpired: false, isPermanent: false };
};

export const isVideoUrl = (url?: string | null): boolean => {
    if (!url) return false;
    return /\.(mp4|webm|ogg|ogv|mov|m4v|mkv|avi)([?#].*)?$/i.test(url);
};

export const isImageUrl = (url?: string | null): boolean => {
    if (!url) return false;
    return /\.(png|jpe?g|gif|webp|avif|bmp|svg)([?#].*)?$/i.test(url);
};

const EXTENSION_MIME_MAP: Record<string, string> = {
    mp4: 'video/mp4',
    webm: 'video/webm',
    ogg: 'video/ogg',
    ogv: 'video/ogg',
    mov: 'video/quicktime',
    m4v: 'video/x-m4v',
    mkv: 'video/x-matroska',
    avi: 'video/x-msvideo',
    png: 'image/png',
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    gif: 'image/gif',
    webp: 'image/webp',
    avif: 'image/avif',
    pdf: 'application/pdf',
};

export const resolveMediaMimeType = (file: File): string => {
    const rawType = file.type?.split(';')[0]?.trim().toLowerCase();
    if (rawType && rawType !== 'application/octet-stream') {
        return rawType;
    }
    const ext = file.name.split('.').pop()?.toLowerCase();
    if (ext && EXTENSION_MIME_MAP[ext]) {
        return EXTENSION_MIME_MAP[ext];
    }
    return 'application/octet-stream';
};

export const isVideoFile = (file: File): boolean =>
    resolveMediaMimeType(file).startsWith('video/') || isVideoUrl(file.name);

export const isImageFile = (file: File): boolean =>
    resolveMediaMimeType(file).startsWith('image/') || isImageUrl(file.name);

/**
 * Uploads a file directly to S3/R2 using the presigned PUT URL with progress updates (0-100).
 */
export const uploadFileDirectlyToS3 = (
    uploadUrl: string,
    file: File,
    onProgress?: (percentage: number) => void,
    contentType?: string
): Promise<void> => {
    return new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open('PUT', uploadUrl, true);
        xhr.setRequestHeader('Content-Type', contentType || resolveMediaMimeType(file));

        if (xhr.upload && onProgress) {
            xhr.upload.onprogress = (event) => {
                if (event.lengthComputable) {
                    const percentComplete = Math.round((event.loaded / event.total) * 100);
                    onProgress(percentComplete);
                }
            };
        }

        xhr.onload = () => {
            if (xhr.status >= 200 && xhr.status < 300) {
                onProgress?.(100);
                resolve();
            } else {
                reject(new Error(`S3 upload failed with status ${xhr.status}: ${xhr.statusText}`));
            }
        };

        xhr.onerror = () => {
            reject(new Error('Network error during direct S3 upload'));
        };

        xhr.send(file);
    });
};

export const isPunishmentExpired = (punishment: Pick<PunishmentEntry, 'expiresAt'>): boolean => {
    return formatTimeRemaining(punishment.expiresAt).isExpired;
};

export const isPunishmentEffectivelyActive = (
    punishment: Pick<PunishmentEntry, 'active' | 'expiresAt' | 'pardonedAt' | 'pardonReason'>
): boolean => {
    if (!punishment.active) return false;
    if (punishment.pardonedAt || punishment.pardonReason) return false;
    if (isPunishmentExpired(punishment)) return false;
    return true;
};

export function canUserPardonPunishment(
    punishment: PunishmentEntry,
    currentUserUuid: string | null | undefined,
    hasPermission: (perm: string) => boolean
): boolean {
    if (!isPunishmentEffectivelyActive(punishment)) return false;
    if (hasPermission('nookure.staff.admin')) return true;

    const isOwner = Boolean(
        currentUserUuid &&
        punishment.punisher?.uuid &&
        punishment.punisher.uuid.toLowerCase() === currentUserUuid.toLowerCase()
    );

    const canPardonOthers =
        hasPermission('nookure.staff.punishments.pardon.others') || hasPermission('nookure.staff.pardon.others');

    return isOwner || canPardonOthers;
}

export function canUserRemoveEvidence(
    evidence: PunishmentEvidenceEntry,
    punishment: PunishmentEntry | null,
    currentUserUuid: string | null | undefined,
    hasPermission: (perm: string) => boolean
): boolean {
    if (hasPermission('nookure.staff.admin')) return true;

    const isEvidenceCreator = Boolean(
        currentUserUuid &&
        evidence.createdBy?.uuid &&
        evidence.createdBy.uuid.toLowerCase() === currentUserUuid.toLowerCase()
    );

    const isPunishmentCreator = Boolean(
        currentUserUuid &&
        punishment?.punisher?.uuid &&
        punishment.punisher.uuid.toLowerCase() === currentUserUuid.toLowerCase()
    );

    const canRemoveOthers =
        hasPermission('nookure.staff.evidence.remove.others') || hasPermission('nookure.staff.evidence.admin');

    return isEvidenceCreator || isPunishmentCreator || canRemoveOthers;
}

export function getEvidenceActionEntries(
    ev: PunishmentEvidenceEntry,
    actionsById: Record<number, ActionEntry>
): Array<{ id: number; action?: ActionEntry }> {
    const inlineMap = new Map<number, ActionEntry>();
    for (const act of ev.attachedActions || []) {
        if (act.id) {
            inlineMap.set(Number(act.id), act);
        }
    }

    const orderedIds: number[] = [];
    const seen = new Set<number>();

    for (const rawId of ev.attachedActionIds || []) {
        const id = Number(rawId);
        if (id > 0 && !seen.has(id)) {
            seen.add(id);
            orderedIds.push(id);
        }
    }

    for (const [id] of inlineMap) {
        if (id > 0 && !seen.has(id)) {
            seen.add(id);
            orderedIds.push(id);
        }
    }

    return orderedIds.map((id) => ({
        id,
        action: inlineMap.get(id) ?? actionsById[id],
    }));
}
