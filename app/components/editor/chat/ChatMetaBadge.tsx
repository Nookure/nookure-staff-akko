import type * as React from 'react';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

export type ChatMetaBadgeTone = 'neutral' | 'server' | 'akko' | 'freezeTarget' | 'helpOpRequest' | 'helpOpReply';

const TONE_CLASSES: Record<ChatMetaBadgeTone, string> = {
    neutral: 'border-border bg-muted/60 text-muted-foreground',
    server: 'border-border/80 bg-secondary/70 text-secondary-foreground font-mono',
    akko: 'border-primary/30 bg-primary/10 text-primary',
    freezeTarget: 'border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-300',
    helpOpRequest: 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300',
    helpOpReply: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
};

interface ChatMetaBadgeProps {
    tone?: ChatMetaBadgeTone;
    icon?: React.ReactNode;
    children: React.ReactNode;
    title?: string;
    className?: string;
}

export function ChatMetaBadge({ tone = 'neutral', icon, children, title, className }: ChatMetaBadgeProps) {
    return (
        <Badge
            variant='outline'
            title={title}
            className={cn(
                'h-4.5 gap-1 rounded-md px-1.5 py-0 text-[10px] leading-none font-medium',
                TONE_CLASSES[tone],
                className
            )}
        >
            {icon}
            <span className='truncate'>{children}</span>
        </Badge>
    );
}
