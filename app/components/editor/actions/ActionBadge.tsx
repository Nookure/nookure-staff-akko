import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import type { ActionEntry } from '@/protocol/action';
import { useActionStore } from '@/store/action-store';
import * as TablerIcons from '@tabler/icons-react';
import type { CSSProperties } from 'react';

const formatTablerIconName = (name?: string) => {
    if (!name) return '';
    if (name.startsWith('Icon')) return name;

    const pascalCase = name
        .split('-')
        .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
        .join('');

    return `Icon${pascalCase}`;
};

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

    const key = formatTablerIconName(actionDefinition.icon) as keyof typeof TablerIcons;
    const IconComponent = key ? (TablerIcons[key] as React.ElementType | undefined) : undefined;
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
            {IconComponent && <IconComponent className='size-3.5 shrink-0' />}
            <span>{actionDefinition.displayName}</span>
        </Badge>
    );
};
