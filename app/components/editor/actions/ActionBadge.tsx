import { Badge } from '@/components/ui/badge';
import type { ActionEntry } from '@/protocol/action';
import { useActionStore } from '@/store/action-store';
import * as TablerIcons from '@tabler/icons-react';

const formatTablerIconName = (name?: string) => {
    if (!name) return '';
    if (name.startsWith('Icon')) return name;

    const pascalCase = name
        .split('-')
        .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
        .join('');

    return `Icon${pascalCase}`;
};

export const ActionBadge = ({ action }: { action: ActionEntry }) => {
    const actionRegistry = useActionStore((state) => state.actionRegistry);
    if (action.actionTypeId == null) {
        return <span className='text-sm text-gray-500'>Unknown Action</span>;
    }

    const actionDefinition = actionRegistry.get(action.actionTypeId);

    if (actionDefinition == null) {
        return <span className='text-sm text-gray-500'>{action.actionTypeId}</span>;
    }
    const key = formatTablerIconName(actionDefinition.icon) as keyof typeof TablerIcons;
    const IconComponent = TablerIcons[key] as React.ElementType;

    return (
        <Badge
            style={{
                backgroundColor: `color-mix(in srgb, ${actionDefinition.color} 10%, transparent)`,
                color: actionDefinition.color,
                textShadow: `0 0 2px ${actionDefinition.color}`,
            }}
            className='flex items-center gap-1 text-black dark:text-white'
        >
            <IconComponent className='mr-2 h-4 w-4' />
            {actionDefinition.displayName}
        </Badge>
    );
};
