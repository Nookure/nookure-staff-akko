import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const alertVariants = cva(
    'relative grid w-full grid-cols-[0_1fr] items-start gap-y-0.5 rounded-lg border px-4 py-3 text-sm has-[>svg]:grid-cols-[calc(var(--spacing)*4)_1fr] has-[>svg]:gap-x-3 [&>svg]:size-4 [&>svg]:translate-y-0.5 [&>svg]:text-current',
    {
        variants: {
            variant: {
                default: 'bg-card text-card-foreground',
                destructive:
                    'border-destructive/30 bg-destructive/10 text-destructive *:data-[slot=alert-description]:text-destructive/90 [&>svg]:text-current',
                warning:
                    'border-amber-500/40 bg-amber-500/10 text-amber-600 *:data-[slot=alert-description]:text-amber-600/90 dark:text-amber-400 dark:*:data-[slot=alert-description]:text-amber-400/90 [&>svg]:text-amber-500',
                info: 'border-blue-500/30 bg-blue-500/10 text-blue-600 *:data-[slot=alert-description]:text-blue-600/90 dark:text-blue-400 dark:*:data-[slot=alert-description]:text-blue-400/90 [&>svg]:text-blue-500',
            },
        },
        defaultVariants: {
            variant: 'default',
        },
    }
);

function Alert({ className, variant, ...props }: React.ComponentProps<'div'> & VariantProps<typeof alertVariants>) {
    return <div data-slot='alert' role='alert' className={cn(alertVariants({ variant }), className)} {...props} />;
}

function AlertTitle({ className, ...props }: React.ComponentProps<'div'>) {
    return (
        <div
            data-slot='alert-title'
            className={cn('col-start-2 line-clamp-1 min-h-4 font-semibold tracking-tight', className)}
            {...props}
        />
    );
}

function AlertDescription({ className, ...props }: React.ComponentProps<'div'>) {
    return (
        <div
            data-slot='alert-description'
            className={cn(
                'col-start-2 grid justify-items-start gap-1 text-xs text-muted-foreground [&_p]:leading-relaxed',
                className
            )}
            {...props}
        />
    );
}

export { Alert, AlertTitle, AlertDescription };
