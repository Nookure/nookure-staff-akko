import type * as React from 'react';
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty';
import { cn } from '@/lib/utils';

interface WidgetEmptyStateProps {
    title: string;
    description: string;
    icon?: React.ReactNode;
    className?: string;
}

/**
 * Shared empty state for dashboard widgets using a centered icon, title, and description.
 */
export function WidgetEmptyState({ title, description, icon, className }: WidgetEmptyStateProps) {
    return (
        <Empty className={cn('py-6', className)}>
            <EmptyHeader>
                {icon && <EmptyMedia variant='icon'>{icon}</EmptyMedia>}
                <EmptyTitle>{title}</EmptyTitle>
                <EmptyDescription>{description}</EmptyDescription>
            </EmptyHeader>
        </Empty>
    );
}
