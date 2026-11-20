import * as React from 'react';
import { AnimatedNumber } from '@/components/ui/animated-number';
import { Card, CardAction, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';

interface StatCardProps {
    title: string;
    value: number;
    precision?: number;
    formatValue?: (value: number) => string;
    suffix?: string;
    icon?: React.ReactNode;
    badge?: React.ReactNode;
    description?: React.ReactNode;
    footer?: React.ReactNode;
    progressValue?: number;
    className?: string;
}

export function StatCard({
    title,
    value,
    precision = 0,
    formatValue,
    suffix,
    icon,
    badge,
    description,
    footer,
    progressValue,
    className,
}: StatCardProps) {
    return (
        <Card size='sm' className={cn('justify-between transition-colors hover:ring-foreground/20', className)}>
            <CardHeader className='pb-1'>
                <CardTitle className='flex items-center gap-2 text-xs font-medium text-muted-foreground'>
                    {icon && <span className='text-muted-foreground/80'>{icon}</span>}
                    <span className='truncate'>{title}</span>
                </CardTitle>
                {badge && <CardAction>{badge}</CardAction>}
            </CardHeader>

            <CardContent className='flex flex-col gap-2'>
                <div className='flex items-baseline gap-1.5'>
                    <span className='font-heading text-2xl font-semibold tracking-tight tabular-nums'>
                        <AnimatedNumber value={value} precision={precision} format={formatValue} />
                    </span>
                    {suffix && <span className='text-xs font-medium text-muted-foreground'>{suffix}</span>}
                </div>

                {progressValue !== undefined && (
                    <Progress value={Math.min(100, Math.max(0, progressValue))} className='h-1.5' />
                )}

                {description && <div className='text-xs text-muted-foreground'>{description}</div>}
            </CardContent>

            {footer && <CardFooter className='py-2 text-xs text-muted-foreground'>{footer}</CardFooter>}
        </Card>
    );
}
