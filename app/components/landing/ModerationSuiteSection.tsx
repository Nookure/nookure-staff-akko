import {
    IconAlertTriangle,
    IconCloudUpload,
    IconGauge,
    IconGavel,
    IconRestore,
    IconUserSearch,
} from '@tabler/icons-react';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { LandingSection, useLandingMode, useLandingTranslation } from './landing-context';
import { SCREENSHOT_SLOTS } from './screenshots';
import { ScreenshotFrame } from './ScreenshotFrame';
import { ScrollReveal, ScrollStagger, ScrollStaggerItem } from './ScrollReveal';

export const ModerationSuiteSection = () => {
    const { isExport } = useLandingMode();
    const { t } = useLandingTranslation();

    const features = [
        {
            icon: IconGavel,
            title: t('landing.moderation.features.punishmentsTitle'),
            description: t('landing.moderation.features.punishmentsDesc'),
        },
        {
            icon: IconAlertTriangle,
            title: t('landing.moderation.features.escalationsTitle'),
            description: t('landing.moderation.features.escalationsDesc'),
        },
        {
            icon: IconCloudUpload,
            title: t('landing.moderation.features.evidenceTitle'),
            description: t('landing.moderation.features.evidenceDesc'),
        },
        {
            icon: IconUserSearch,
            title: t('landing.moderation.features.altsTitle'),
            description: t('landing.moderation.features.altsDesc'),
        },
        {
            icon: IconRestore,
            title: t('landing.moderation.features.rollbackTitle'),
            description: t('landing.moderation.features.rollbackDesc'),
        },
        {
            icon: IconGauge,
            title: t('landing.moderation.features.auditingTitle'),
            description: t('landing.moderation.features.auditingDesc'),
        },
    ];

    return (
        <LandingSection
            id='moderation'
            bbbId='03-moderation-suite'
            bbbTitle='NookureStaff+ Moderation, Evidence & Rollback Suite'
            className='border-t border-border/60'
        >
            <ScrollReveal className='mx-auto max-w-3xl text-center'>
                <p className='text-xs font-semibold tracking-[0.18em] text-landing-accent uppercase'>
                    {t('landing.moderation.eyebrow')}
                </p>
                <h2 className='mt-2.5 font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl'>
                    {t('landing.moderation.title')}
                </h2>
                <p className='mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base'>
                    {t('landing.moderation.subtitle')}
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
                                <div className='flex size-10 items-center justify-center rounded-lg border border-primary/25 bg-primary/10 text-landing-accent'>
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

            {/* In-game screenshots for Punishments & Rollback */}
            <ScrollReveal
                delay={0.1}
                className={cn('mt-8 grid gap-5', isExport ? 'grid-cols-2' : 'grid-cols-1 md:grid-cols-2')}
            >
                <ScreenshotFrame slot={SCREENSHOT_SLOTS.ingamePunishGui} compact={isExport} />
                <ScreenshotFrame slot={SCREENSHOT_SLOTS.ingameRollbackGui} compact={isExport} />
            </ScrollReveal>
        </LandingSection>
    );
};
