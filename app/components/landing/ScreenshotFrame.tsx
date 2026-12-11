import { IconAppWindow, IconDeviceGamepad2, IconPhoto } from '@tabler/icons-react';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { useLandingMode, useLandingTranslation } from './landing-context';
import type { ScreenshotSlot } from './screenshots';

export interface ScreenshotFrameProps {
    slot: ScreenshotSlot;
    priority?: boolean;
    compact?: boolean;
    className?: string;
}

export const ScreenshotFrame = ({ slot, priority = false, compact = false, className }: ScreenshotFrameProps) => {
    const { isExport } = useLandingMode();
    const { t } = useLandingTranslation();
    const label = t(slot.labelKey);
    const hint = t(slot.hintKey);

    return (
        <figure
            className={cn(
                'group relative overflow-hidden rounded-xl border border-border/80 bg-card shadow-lg shadow-black/10 dark:shadow-black/40',
                className
            )}
        >
            {/* Window / Preview Header Bar */}
            {slot.frame === 'browser' ? (
                <div className='flex items-center gap-3 border-b border-border/70 bg-muted/50 px-3.5 py-2'>
                    <div className='flex items-center gap-1.5' aria-hidden='true'>
                        <span className='size-2.5 rounded-full bg-rose-500/70' />
                        <span className='size-2.5 rounded-full bg-amber-500/70' />
                        <span className='size-2.5 rounded-full bg-emerald-500/70' />
                    </div>
                    <div className='flex min-w-0 flex-1 items-center justify-center'>
                        <div className='flex max-w-full items-center gap-1.5 rounded-md border border-border/60 bg-background/70 px-2.5 py-1 font-sans text-[11px] leading-4 text-muted-foreground'>
                            <IconAppWindow className='size-3.5 shrink-0 text-landing-accent' />
                            <span className='truncate leading-4'>{slot.browserUrl ?? 'staff.nookure.com'}</span>
                        </div>
                    </div>
                    {!compact && <div className='w-10 shrink-0' aria-hidden='true' />}
                </div>
            ) : (
                <div className='flex items-center justify-between gap-2 border-b border-border/70 bg-muted/50 px-3.5 py-2'>
                    <div className='flex items-center gap-2 text-xs font-medium text-muted-foreground'>
                        <IconDeviceGamepad2 className='size-3.5 text-landing-accent' />
                        <span className='truncate'>{label}</span>
                    </div>
                    <Badge
                        variant='outline'
                        className='border-primary/30 bg-primary/10 px-1.5 py-0 text-[10px] font-semibold tracking-wider text-landing-accent'
                    >
                        {t('landing.screenshots.ingameBadge')}
                    </Badge>
                </div>
            )}

            {/* Image or Designed Placeholder */}
            <div className='relative aspect-video w-full overflow-hidden bg-muted/30'>
                {slot.src ? (
                    <img
                        src={slot.src}
                        alt={label}
                        loading={priority || isExport ? 'eager' : 'lazy'}
                        decoding='async'
                        fetchPriority={priority ? 'high' : 'auto'}
                        className='size-full object-cover object-top'
                    />
                ) : (
                    <div className='relative flex size-full flex-col items-center justify-center overflow-hidden p-5 text-center'>
                        {/* Subtle blueprint grid */}
                        <div
                            aria-hidden='true'
                            className='pointer-events-none absolute inset-0 opacity-40 dark:opacity-25'
                            style={{
                                backgroundImage:
                                    'linear-gradient(to right, var(--border) 1px, transparent 1px), linear-gradient(to bottom, var(--border) 1px, transparent 1px)',
                                backgroundSize: '32px 32px',
                            }}
                        />
                        {/* Soft crimson radial highlight */}
                        <div
                            aria-hidden='true'
                            className='pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,color-mix(in_oklch,var(--primary)_14%,transparent)_0%,transparent_70%)]'
                        />

                        <div className='relative z-10 flex max-w-md flex-col items-center gap-2.5'>
                            <div
                                className={cn(
                                    'flex items-center justify-center rounded-xl border border-primary/25 bg-primary/10 text-landing-accent shadow-sm',
                                    compact ? 'size-10' : 'size-12'
                                )}
                            >
                                <IconPhoto className={compact ? 'size-5' : 'size-6'} />
                            </div>

                            <div className='flex flex-wrap items-center justify-center gap-1.5'>
                                <Badge variant='secondary' className='font-mono text-[10px] tracking-wider uppercase'>
                                    {t('landing.screenshots.placeholderTag')}
                                </Badge>
                                <Badge variant='outline' className='font-mono text-[10px] text-muted-foreground'>
                                    {slot.recommendedSize}
                                </Badge>
                            </div>

                            <p className={cn('font-semibold text-foreground', compact ? 'text-sm' : 'text-base')}>
                                {label}
                            </p>

                            <p
                                className={cn(
                                    'text-muted-foreground',
                                    compact ? 'line-clamp-2 text-xs' : 'text-xs sm:text-sm'
                                )}
                            >
                                {hint}
                            </p>

                            {!compact && (
                                <code className='mt-1 rounded-md border border-border/70 bg-background/80 px-2.5 py-1 font-mono text-[11px] text-muted-foreground'>
                                    {t('landing.screenshots.replaceHint', { id: slot.id })}
                                </code>
                            )}
                        </div>
                    </div>
                )}
            </div>
        </figure>
    );
};
