import { Badge } from '@/components/ui/badge';
import { getActionIcon } from '@/lib/action-icons';
import { cn } from '@/lib/utils';
import type { ActionEntry } from '@/protocol/action';
import { useActionStore } from '@/store/action-store';
import type { CSSProperties } from 'react';

const normalizeBadgeColor = (color?: string): string | null => {
    const trimmed = color?.trim();
    if (!trimmed) return null;

    const candidate = /^[0-9a-f]{3,4}$|^[0-9a-f]{6}$|^[0-9a-f]{8}$/i.test(trimmed)
        ? `#${trimmed}`
        : trimmed;

    if (typeof CSS !== 'undefined' && typeof CSS.supports === 'function' && !CSS.supports('color', candidate)) {
        return null;
    }

    return candidate;
};

export const ActionBadge = ({ action, className }: { action: ActionEntry; className?: string }) => {
    const actionRegistry = useActionStore((state) => state.actionRegistry);
    if (action.actionTypeId == null) {
        return (
            <Badge variant='secondary' className={cn('text-muted-foreground', className)}>
                Unknown Action
            </Badge>
        );
    }

    const actionDefinition = actionRegistry.get(action.actionTypeId);

    if (actionDefinition == null) {
        return (
            <Badge variant='secondary' className={cn('font-mono text-muted-foreground', className)}>
                {action.actionTypeId}
            </Badge>
        );
    }

    const IconComponent = getActionIcon(actionDefinition.icon);
    const resolvedColor = normalizeBadgeColor(actionDefinition.color);

    return (
        <Badge
            variant={resolvedColor ? 'outline' : 'secondary'}
            style={resolvedColor ? ({ '--badge-color': resolvedColor } as CSSProperties) : undefined}
            className={cn(
                'inline-flex items-center gap-1.5 font-medium whitespace-nowrap',
                resolvedColor && 'action-badge-tinted',
                className
            )}
        >
            <IconComponent className='size-3.5 shrink-0' />
            <span>{actionDefinition.displayName}</span>
        </Badge>
    );
};
