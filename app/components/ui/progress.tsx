import { Progress as ProgressPrimitive } from '@base-ui/react/progress';
import { cn } from '@/lib/utils';

function Progress({ className, value, ...props }: ProgressPrimitive.Root.Props) {
    return (
        <ProgressPrimitive.Root
            data-slot='progress'
            value={value}
            className={cn('relative h-2 w-full overflow-hidden rounded-full bg-primary/20', className)}
            {...props}
        >
            <ProgressPrimitive.Track className='h-full w-full'>
                <ProgressPrimitive.Indicator
                    data-slot='progress-indicator'
                    className='h-full bg-primary transition-all duration-200'
                />
            </ProgressPrimitive.Track>
        </ProgressPrimitive.Root>
    );
}

export { Progress };
