import { IconBolt, IconGavel, IconRestore, IconShieldLock } from '@tabler/icons-react';
import { useLandingTranslation } from './landing-context';
import { SCREENSHOT_SLOTS } from './screenshots';
import { ScreenshotFrame } from './ScreenshotFrame';

/**
 * Alternative 2:1 aspect ratio Hero banner (960x480 -> 1920x960 at 2x DPR)
 * designed specifically for BuiltByBit resource covers / thumbnails.
 */
export const BuiltByBitCoverBanner = () => {
    const { t } = useLandingTranslation();

    const pills = [
        { icon: IconBolt, label: t('landing.cover.pillEditor') },
        { icon: IconShieldLock, label: t('landing.cover.pillStaffMode') },
        { icon: IconGavel, label: t('landing.cover.pillPunishments') },
        { icon: IconRestore, label: t('landing.cover.pillRollback') },
    ];

    return (
        <div
            data-bbb-cover='true'
            className='relative flex h-[480px] w-[960px] items-center overflow-hidden bg-background text-foreground'
        >
            {/* Subtle background grid */}
            <div
                aria-hidden='true'
                className='pointer-events-none absolute inset-0 opacity-20'
                style={{
                    backgroundImage:
                        'linear-gradient(to right, var(--border) 1px, transparent 1px), linear-gradient(to bottom, var(--border) 1px, transparent 1px)',
                    backgroundSize: '40px 40px',
                }}
            />

            {/* Ambient crimson glow behind right visual & top-left */}
            <div
                aria-hidden='true'
                className='pointer-events-none absolute -top-28 -left-24 size-96 rounded-full bg-primary/20 blur-3xl'
            />
            <div
                aria-hidden='true'
                className='pointer-events-none absolute -right-16 -bottom-24 size-[28rem] rounded-full bg-primary/25 blur-3xl'
            />

            {/* Content Grid: Left Brand + Copy, Right Elevated Akko Preview */}
            <div className='relative z-10 grid size-full grid-cols-12 items-center gap-7 px-11 py-9'>
                <div className='col-span-6 flex flex-col items-start text-left'>
                    {/* Brand Lockup */}
                    <div className='flex items-center gap-3'>
                        <img src='/logo.png' alt='NookureStaff+' className='size-11 rounded-xl object-contain' />
                        <div>
                            <div className='font-heading text-2xl leading-none font-bold tracking-tight text-foreground'>
                                NookureStaff<span className='text-landing-accent'>+</span>
                            </div>
                            <p className='mt-1 text-[10px] font-semibold tracking-[0.18em] text-landing-accent uppercase'>
                                {t('landing.cover.eyebrow')}
                            </p>
                        </div>
                    </div>

                    {/* High-Impact Cover Headline */}
                    <h1 className='mt-6 font-heading text-[2.15rem] leading-[1.12] font-bold tracking-tight text-foreground'>
                        {t('landing.cover.title')}{' '}
                        <span className='text-landing-accent'>{t('landing.cover.titleHighlight')}</span>
                    </h1>

                    <p className='mt-3.5 text-sm leading-relaxed text-muted-foreground'>
                        {t('landing.cover.subtitle')}
                    </p>

                    {/* Compact Feature Pills */}
                    <div className='mt-5 flex flex-wrap gap-2'>
                        {pills.map(({ icon: Icon, label }) => (
                            <div
                                key={label}
                                className='inline-flex items-center gap-1.5 rounded-full border border-border/80 bg-card/85 px-3 py-1 text-[11px] font-medium text-foreground/90'
                            >
                                <Icon className='size-3.5 text-landing-accent' />
                                <span>{label}</span>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Right: Framed Akko Dashboard Preview */}
                <div className='col-span-6 flex items-center justify-center'>
                    <div className='w-full rounded-2xl border border-primary/30 bg-card/40 p-2 shadow-2xl shadow-black/50'>
                        <ScreenshotFrame slot={SCREENSHOT_SLOTS.editorDashboard} priority compact />
                    </div>
                </div>
            </div>
        </div>
    );
};
