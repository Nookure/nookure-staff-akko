import { cn } from '@/lib/utils';
import { ActionType, type ActionEntry } from '@/protocol/action';
import { useUserStore } from '@/store/user-store';
import { getActionMetadataMap, IP_METADATA_KEYS } from './ActionMetadataPreview';

const HIGHLIGHTED_METADATA_KEYS = [
    'message',
    'msg',
    'command',
    'cmd',
    'reason',
    'note',
    'content',
    'text',
    'duration',
    'target_server',
    'to_server',
    'server',
    'world',
    'details',
    'description',
    'value',
] as const;

export function getHighlightedMetadata(action: ActionEntry, canSeeIps = true): { key: string; value: string } | null {
    const metadata = getActionMetadataMap(action);
    const entries = Object.entries(metadata).filter(
        ([key, value]) => value.trim().length > 0 && (canSeeIps || !IP_METADATA_KEYS.has(key.toLowerCase()))
    );
    if (entries.length === 0) return null;

    const byLowerKey = new Map(entries.map(([k, v]) => [k.toLowerCase(), { key: k, value: v }]));
    const typeId = action.actionTypeId?.toLowerCase() ?? '';

    let preferredKeys: readonly string[] = HIGHLIGHTED_METADATA_KEYS;
    if (action.actionType === ActionType.PLAYER_CHAT || typeId.includes('chat')) {
        preferredKeys = ['message', 'msg', 'content', 'text', ...HIGHLIGHTED_METADATA_KEYS];
    } else if (action.actionType === ActionType.PLAYER_COMMAND || typeId.includes('command')) {
        preferredKeys = ['command', 'cmd', 'message', ...HIGHLIGHTED_METADATA_KEYS];
    }

    for (const key of preferredKeys) {
        const match = byLowerKey.get(key);
        if (match) return match;
    }

    return { key: entries[0][0], value: entries[0][1] };
}

interface ActionMetadataCellProps {
    action: ActionEntry;
    className?: string;
}

export const ActionMetadataCell = ({ action, className }: ActionMetadataCellProps) => {
    const canSeeIps = useUserStore((state) => state.hasPermission('nookure.staff.iplookup'));
    const highlighted = getHighlightedMetadata(action, canSeeIps);

    if (!highlighted) {
        return <span className='text-xs text-muted-foreground'>—</span>;
    }

    return (
        <div
            className={cn('flex max-w-60 items-center gap-1.5 text-xs', className)}
            title={`${highlighted.key}: ${highlighted.value}`}
        >
            <span className='shrink-0 rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground'>
                {highlighted.key}
            </span>
            <span className='truncate font-mono text-foreground'>{highlighted.value}</span>
        </div>
    );
};
