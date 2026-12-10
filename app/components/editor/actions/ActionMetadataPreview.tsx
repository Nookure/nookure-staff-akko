import { cn } from '@/lib/utils';
import { ActionType, type ActionEntry } from '@/protocol/action';
import { useUserStore } from '@/store/user-store';
import { ArrowRight, Eye, EyeOff, Globe, MessageSquare, Terminal } from 'lucide-react';

export const IP_METADATA_KEYS = new Set(['ip', 'ipaddress', 'ip_address', 'targetip', 'target_ip']);

export function getActionMetadataMap(action: ActionEntry): Record<string, string> {
    if (action.metadata && Object.keys(action.metadata).length > 0) {
        return action.metadata;
    }
    if (action.metadataJson) {
        try {
            const parsed = JSON.parse(action.metadataJson);
            if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
                return Object.fromEntries(Object.entries(parsed).map(([k, v]) => [k, v == null ? '' : String(v)]));
            }
        } catch {
            // Ignore malformed metadataJson
        }
    }
    return {};
}

function formatCoord(val?: string): string {
    if (!val) return '0';
    const num = Number(val);
    return Number.isNaN(num) ? val : String(Math.round(num));
}

export const ActionMetadataPreview = ({
    action,
    className,
    maxFallbackEntries = 3,
}: {
    action: ActionEntry;
    className?: string;
    maxFallbackEntries?: number;
}) => {
    const canSeeIps = useUserStore((state) => state.hasPermission('nookure.staff.iplookup'));
    const rawMeta = getActionMetadataMap(action);
    const meta = canSeeIps
        ? rawMeta
        : Object.fromEntries(Object.entries(rawMeta).filter(([k]) => !IP_METADATA_KEYS.has(k.toLowerCase())));
    const typeId = (action.actionTypeId || '').toUpperCase();

    // 1. Player Chat
    if (action.actionType === ActionType.PLAYER_CHAT || typeId === 'PLAYER_CHAT') {
        const message = meta.message || meta.msg || meta.content || meta.text;
        if (message) {
            const sender = action.actor?.username || '?';
            return (
                <div
                    className={cn(
                        'flex items-start gap-1.5 rounded-md border border-sky-500/20 bg-sky-500/5 px-2 py-1 text-xs text-foreground',
                        className
                    )}
                >
                    <MessageSquare className='mt-0.5 size-3.5 shrink-0 text-sky-500' />
                    <div className='min-w-0 break-words'>
                        <span className='font-semibold text-sky-600 dark:text-sky-400'>&lt;{sender}&gt;</span>{' '}
                        <span>{message}</span>
                    </div>
                </div>
            );
        }
    }

    // 2. Player Command
    if (action.actionType === ActionType.PLAYER_COMMAND || typeId === 'PLAYER_COMMAND') {
        const command = meta.command || meta.cmd;
        if (command) {
            const normalized = command.startsWith('/') ? command : `/${command}`;
            return (
                <div
                    className={cn(
                        'flex items-center gap-1.5 rounded-md border border-violet-500/20 bg-violet-500/5 px-2 py-1 font-mono text-xs text-foreground',
                        className
                    )}
                >
                    <Terminal className='size-3.5 shrink-0 text-violet-500' />
                    <span className='truncate' title={normalized}>
                        {normalized}
                    </span>
                </div>
            );
        }
    }

    // 3. Teleport (Player or Staff)
    if (
        action.actionType === ActionType.PLAYER_TELEPORT ||
        action.actionType === ActionType.STAFF_TELEPORT ||
        typeId === 'PLAYER_TELEPORT' ||
        typeId === 'STAFF_TELEPORT'
    ) {
        if (meta.from_world || meta.to_world) {
            const fromText = meta.from_world
                ? `${meta.from_world} (${formatCoord(meta.from_x)}, ${formatCoord(meta.from_y)}, ${formatCoord(meta.from_z)})`
                : '—';
            const toText = meta.to_world
                ? `${meta.to_world} (${formatCoord(meta.to_x)}, ${formatCoord(meta.to_y)}, ${formatCoord(meta.to_z)})`
                : '—';
            return (
                <div
                    className={cn(
                        'flex flex-wrap items-center gap-1.5 rounded-md border border-border/60 bg-muted/30 px-2 py-1 font-mono text-[11px] text-foreground',
                        className
                    )}
                >
                    <span>{fromText}</span>
                    <ArrowRight className='size-3 shrink-0 text-muted-foreground' />
                    <span>{toText}</span>
                    {meta.cause && (
                        <span className='rounded bg-muted px-1 py-0.5 text-[10px] text-muted-foreground'>
                            {meta.cause}
                        </span>
                    )}
                </div>
            );
        }
    }

    // 4. Player Login (IP)
    if (action.actionType === ActionType.PLAYER_LOGIN || typeId === 'PLAYER_LOGIN') {
        if (meta.ip) {
            return (
                <div
                    className={cn(
                        'inline-flex items-center gap-1.5 rounded-md border border-border/60 bg-muted/30 px-2 py-0.5 font-mono text-[11px] text-muted-foreground',
                        className
                    )}
                >
                    <Globe className='size-3 text-emerald-500' />
                    <span>IP: {meta.ip}</span>
                </div>
            );
        }
    }

    // 5. Staff Vanish Toggle
    if (action.actionType === ActionType.STAFF_VANISH_TOGGLE || typeId === 'STAFF_VANISH_TOGGLE') {
        if (meta.vanished !== undefined) {
            const isVanished = meta.vanished === 'true';
            return (
                <div
                    className={cn(
                        'inline-flex items-center gap-1.5 rounded-md border border-border/60 bg-muted/30 px-2 py-0.5 text-[11px]',
                        className
                    )}
                >
                    {isVanished ? (
                        <EyeOff className='size-3 text-purple-500' />
                    ) : (
                        <Eye className='size-3 text-emerald-500' />
                    )}
                    <span className='font-medium'>{isVanished ? 'Vanish ON' : 'Vanish OFF'}</span>
                </div>
            );
        }
    }

    // 6. Punishment / Escalation / Audit actions with reason, pardon_reason, note or review_note
    if (
        meta.reason ||
        meta.pardon_reason ||
        meta.note ||
        meta.review_note ||
        action.actionType === ActionType.STAFF_ESCALATION_APPROVE ||
        action.actionType === ActionType.STAFF_ESCALATION_REJECT
    ) {
        const text = meta.review_note || meta.reason || meta.pardon_reason || meta.note || meta.sanction_type || '';
        const refId = meta.punishment_id || meta.escalation_id || meta.escalationId;
        return (
            <div
                className={cn(
                    'flex flex-wrap items-center gap-1.5 rounded-md border border-border/60 bg-muted/25 px-2 py-1 text-xs text-foreground',
                    className
                )}
            >
                {refId && (
                    <span className='rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground'>
                        #{refId}
                    </span>
                )}
                {text && <span className='min-w-0 flex-1 break-words'>{text}</span>}
                {meta.category && (
                    <span className='rounded bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground'>
                        {meta.category}
                    </span>
                )}
            </div>
        );
    }

    // 7. Fallback: render structured key/value metadata chips
    const entries = Object.entries(meta).filter(([, value]) => value.trim().length > 0);
    if (entries.length === 0) return null;

    const visible = entries.slice(0, maxFallbackEntries);
    const remainingCount = entries.length - visible.length;

    return (
        <div className={cn('flex flex-wrap items-center gap-1.5 text-[11px]', className)}>
            {visible.map(([key, value]) => (
                <div
                    key={key}
                    className='inline-flex max-w-72 items-center gap-1 rounded-md border border-border/60 bg-muted/25 px-1.5 py-0.5'
                    title={`${key}: ${value}`}
                >
                    <span className='shrink-0 font-mono text-[10px] text-muted-foreground'>{key}:</span>
                    <span className='truncate font-mono text-foreground'>{value}</span>
                </div>
            ))}
            {remainingCount > 0 && (
                <span className='font-mono text-[10px] text-muted-foreground'>+{remainingCount}</span>
            )}
        </div>
    );
};
