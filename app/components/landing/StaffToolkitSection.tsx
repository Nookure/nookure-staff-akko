import {
    IconBackpack,
    IconEyeOff,
    IconMessageCircle,
    IconNetwork,
    IconShieldLock,
    IconSnowflake,
} from '@tabler/icons-react';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { LandingSection, useLandingMode, useLandingTranslation } from './landing-context';
import { SCREENSHOT_SLOTS } from './screenshots';
import { ScreenshotFrame } from './ScreenshotFrame';
import { ScrollReveal, ScrollStagger, ScrollStaggerItem } from './ScrollReveal';

export const StaffToolkitSection = () => {
    const { isExport } = useLandingMode();
    const { t } = useLandingTranslation();

    const features = [
        {
            icon: IconShieldLock,
            title: t('landing.toolkit.features.staffModeTitle'),
            description: t('landing.toolkit.features.staffModeDesc'),
        },
        {
            icon: IconEyeOff,
            title: t('landing.toolkit.features.vanishTitle'),
            description: t('landing.toolkit.features.vanishDesc'),
        },
        {
            icon: IconSnowflake,
            title: t('landing.toolkit.features.freezeTitle'),
            description: t('landing.toolkit.features.freezeDesc'),
        },
        {
            icon: IconBackpack,
            title: t('landing.toolkit.features.inspectionTitle'),
            description: t('landing.toolkit.features.inspectionDesc'),
        },
        {
            icon: IconMessageCircle,
            title: t('landing.toolkit.features.chatTitle'),
            description: t('landing.toolkit.features.chatDesc'),
        },
        {
            icon: IconNetwork,
            title: t('landing.toolkit.features.syncTitle'),
            description: t('landing.toolkit.features.syncDesc'),
        },
    ];

    return (
        <LandingSection
            id='staff-toolkit'
            bbbId='04-staff-toolkit'
            bbbTitle='Staff Toolkit & Multi-Server Sync'
            className='border-t border-border/60'
        >
            <ScrollReveal className='mx-auto max-w-3xl text-center'>
                <p className='text-xs font-semibold tracking-[0.18em] text-landing-accent uppercase'>
                    {t('landing.toolkit.eyebrow')}
                </p>
                <h2 className='mt-2.5 font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl'>
                    {t('landing.toolkit.title')}
                </h2>
                <p className='mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base'>
                    {t('landing.toolkit.subtitle')}
                </p>
            </ScrollReveal>

            <ScrollStagger
                className={cn(
                    'mt-10 grid gap-4',
                    isExport ? 'grid-cols-3' : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
                )}
            >
                {features.map(({ icon: Icon, title, description }) => (
                    <ScrollStaggerItem key={title} className='h-full'>
                        <Card className='h-full border-border/80 bg-card/70 py-0 transition-colors hover:border-primary/35'>
                            <CardContent className='flex h-full flex-col gap-3 p-5'>
                                <div className='flex size-10 items-center justify-center rounded-lg border border-border/80 bg-muted/60 text-landing-accent'>
                                    <Icon className='size-5' />
                                </div>
                                <h3 className='text-base font-semibold text-foreground'>{title}</h3>
                                <p className='text-xs leading-relaxed text-muted-foreground sm:text-sm'>
                                    {description}
                                </p>
                            </CardContent>
                        </Card>
                    </ScrollStaggerItem>
                ))}
            </ScrollStagger>

            {/* In-game screenshots for Staff Mode & Player Actions */}
            <ScrollReveal
                delay={0.1}
                className={cn('mt-8 grid gap-5', isExport ? 'grid-cols-2' : 'grid-cols-1 md:grid-cols-2')}
            >
                <ScreenshotFrame slot={SCREENSHOT_SLOTS.ingameStaffMode} compact={isExport} />
                <ScreenshotFrame slot={SCREENSHOT_SLOTS.ingamePlayerActions} compact={isExport} />
            </ScrollReveal>
        </LandingSection>
    );
};
