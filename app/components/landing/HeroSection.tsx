import {
    IconBook,
    IconBrandDiscord,
    IconCpu,
    IconDatabase,
    IconExternalLink,
    IconFlame,
    IconNetwork,
    IconServer,
    IconShoppingCart,
    IconSparkles,
} from '@tabler/icons-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { LANDING_LINKS, LandingSection, useLandingMode, useLandingTranslation } from './landing-context';
import { SCREENSHOT_SLOTS } from './screenshots';
import { ScreenshotFrame } from './ScreenshotFrame';
import { ScrollReveal } from './ScrollReveal';

export const HeroSection = () => {
    const { isExport } = useLandingMode();
    const { t } = useLandingTranslation();

    const specs = [
        { icon: IconServer, label: t('landing.hero.specPaper') },
        { icon: IconNetwork, label: t('landing.hero.specVelocity') },
        { icon: IconFlame, label: t('landing.hero.specFolia') },
        { icon: IconSparkles, label: t('landing.hero.specPerformance') },
        { icon: IconDatabase, label: t('landing.hero.specStorage') },
        { icon: IconCpu, label: t('landing.hero.specJava') },
    ];

    return (
        <LandingSection
            id='hero'
            bbbId='01-hero'
            bbbTitle='NookureStaff+ Hero Banner'
            className={cn('overflow-hidden', isExport ? 'pt-12 pb-10' : 'pt-14 pb-20 sm:pt-20 sm:pb-24')}
        >
            {/* Ambient crimson top glow */}
            <div
                aria-hidden='true'
                className='pointer-events-none absolute inset-x-0 -top-24 mx-auto h-96 max-w-4xl rounded-full bg-primary/15 blur-3xl dark:bg-primary/20'
            />

            <div className='relative z-10 flex flex-col items-center text-center'>
                {/* Brand Lockup in BuiltByBit Export Mode */}
                {isExport && (
                    <div className='mb-6 flex items-center gap-3'>
                        <img src='/logo.png' alt='NookureStaff+' className='size-11 rounded-xl object-contain' />
                        <span className='font-heading text-2xl font-bold tracking-tight text-foreground'>
                            NookureStaff<span className='text-landing-accent'>+</span>
                        </span>
                    </div>
                )}

                <h1
                    className={cn(
                        'max-w-4xl font-heading font-bold tracking-tight text-foreground',
                        isExport ? 'text-4xl leading-[1.15]' : 'text-3xl leading-[1.12] sm:text-5xl lg:text-[3.25rem]'
                    )}
                >
                    {t('landing.hero.title')}{' '}
                    <span className='text-landing-accent'>{t('landing.hero.titleHighlight')}</span>
                </h1>

                <p className='mt-5 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg'>
                    {t('landing.hero.subtitle')}
                </p>

                {/* Primary CTAs in Web Mode */}
                {!isExport && (
                    <div className='mt-8 flex flex-wrap items-center justify-center gap-3'>
                        <a href={LANDING_LINKS.builtByBit} target='_blank' rel='noopener noreferrer'>
                            <Button
                                size='lg'
                                className='h-11 gap-2 px-6 text-sm font-semibold shadow-md shadow-primary/20'
                            >
                                <IconShoppingCart className='size-4' />
                                <span>{t('landing.hero.ctaBuy')}</span>
                                <IconExternalLink className='size-3.5 opacity-80' />
                            </Button>
                        </a>
                        <a href={LANDING_LINKS.docs} target='_blank' rel='noopener noreferrer'>
                            <Button variant='outline' size='lg' className='h-11 gap-2 px-5 text-sm'>
                                <IconBook className='size-4' />
                                <span>{t('landing.hero.ctaDocs')}</span>
                            </Button>
                        </a>
                        <a href={LANDING_LINKS.discord} target='_blank' rel='noopener noreferrer'>
                            <Button
                                variant='ghost'
                                size='lg'
                                className='h-11 gap-2 px-5 text-sm text-muted-foreground hover:text-foreground'
                            >
                                <IconBrandDiscord className='size-4' />
                                <span>{t('landing.hero.ctaDiscord')}</span>
                            </Button>
                        </a>
                    </div>
                )}

                {/* Compatibility & Stack Spec Strip */}
                <div className='mt-8 flex flex-wrap items-center justify-center gap-2'>
                    {specs.map(({ icon: Icon, label }) => (
                        <div
                            key={label}
                            className='inline-flex items-center gap-1.5 rounded-full border border-border/80 bg-card/80 px-3 py-1 text-xs font-medium text-muted-foreground'
                        >
                            <Icon className='size-3.5 text-landing-accent' />
                            <span>{label}</span>
                        </div>
                    ))}
                </div>

                {/* Main Hero Screenshot: Akko Web Dashboard */}
                <ScrollReveal delay={0.1} y={24} className='mt-10 w-full'>
                    <ScreenshotFrame slot={SCREENSHOT_SLOTS.editorDashboard} priority />
                </ScrollReveal>
            </div>
        </LandingSection>
    );
};
