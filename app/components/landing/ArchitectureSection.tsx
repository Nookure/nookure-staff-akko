import { IconBrandDocker, IconCheck, IconCode, IconServerCog } from '@tabler/icons-react';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { LandingSection, useLandingMode, useLandingTranslation } from './landing-context';
import { ScrollReveal, ScrollStagger, ScrollStaggerItem } from './ScrollReveal';

export const ArchitectureSection = () => {
    const { isExport } = useLandingMode();
    const { t } = useLandingTranslation();

    const requirements = [
        t('landing.architecture.reqJava'),
        t('landing.architecture.reqPaper'),
        t('landing.architecture.reqVelocity'),
        t('landing.architecture.reqDb'),
    ];

    return (
        <LandingSection
            id='architecture'
            bbbId='06-architecture'
            bbbTitle='Architecture, Requirements & Self-Hosting'
            className='border-t border-border/60'
        >
            <ScrollReveal className='mx-auto max-w-3xl text-center'>
                <p className='text-xs font-semibold tracking-[0.18em] text-landing-accent uppercase'>
                    {t('landing.architecture.eyebrow')}
                </p>
                <h2 className='mt-2.5 font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl'>
                    {t('landing.architecture.title')}
                </h2>
                <p className='mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base'>
                    {t('landing.architecture.subtitle')}
                </p>
            </ScrollReveal>

            <ScrollStagger className={cn('mt-10 grid gap-5', isExport ? 'grid-cols-3' : 'grid-cols-1 lg:grid-cols-3')}>
                {/* System Requirements */}
                <ScrollStaggerItem className='h-full'>
                    <Card className='h-full border-border/80 bg-card/70 py-0'>
                        <CardContent className='flex h-full flex-col gap-4 p-5'>
                            <div className='flex items-center gap-3'>
                                <div className='flex size-10 shrink-0 items-center justify-center rounded-lg border border-primary/25 bg-primary/10 text-landing-accent'>
                                    <IconServerCog className='size-5' />
                                </div>
                                <h3 className='text-base font-semibold text-foreground'>
                                    {t('landing.architecture.reqTitle')}
                                </h3>
                            </div>
                            <ul className='space-y-2.5 text-xs text-muted-foreground sm:text-sm'>
                                {requirements.map((item) => (
                                    <li key={item} className='flex items-start gap-2'>
                                        <IconCheck className='mt-0.5 size-4 shrink-0 text-landing-accent' />
                                        <span>{item}</span>
                                    </li>
                                ))}
                            </ul>
                        </CardContent>
                    </Card>
                </ScrollStaggerItem>

                {/* Self-Host Akko & Daiana */}
                <ScrollStaggerItem className='h-full'>
                    <Card className='h-full border-border/80 bg-card/70 py-0'>
                        <CardContent className='flex h-full flex-col gap-4 p-5'>
                            <div className='flex items-center gap-3'>
                                <div className='flex size-10 shrink-0 items-center justify-center rounded-lg border border-primary/25 bg-primary/10 text-landing-accent'>
                                    <IconBrandDocker className='size-5' />
                                </div>
                                <h3 className='text-base font-semibold text-foreground'>
                                    {t('landing.architecture.selfHostTitle')}
                                </h3>
                            </div>
                            <p className='flex-1 text-xs leading-relaxed text-muted-foreground sm:text-sm'>
                                {t('landing.architecture.selfHostDesc')}
                            </p>
                            <code className='block truncate rounded-md border border-border/70 bg-muted/60 px-3 py-1.5 font-mono text-[11px] text-foreground'>
                                {t('landing.architecture.selfHostBadge')}
                            </code>
                        </CardContent>
                    </Card>
                </ScrollStaggerItem>

                {/* Developer API & Migrations */}
                <ScrollStaggerItem className='h-full'>
                    <Card className='h-full border-border/80 bg-card/70 py-0'>
                        <CardContent className='flex h-full flex-col gap-4 p-5'>
                            <div className='flex items-center gap-3'>
                                <div className='flex size-10 shrink-0 items-center justify-center rounded-lg border border-primary/25 bg-primary/10 text-landing-accent'>
                                    <IconCode className='size-5' />
                                </div>
                                <h3 className='text-base font-semibold text-foreground'>
                                    {t('landing.architecture.devTitle')}
                                </h3>
                            </div>
                            <p className='flex-1 text-xs leading-relaxed text-muted-foreground sm:text-sm'>
                                {t('landing.architecture.devDesc')}
                            </p>
                            <div className='rounded-md border border-border/70 bg-muted/60 px-3 py-1.5 font-mono text-[11px] text-foreground'>
                                {t('landing.architecture.devBadge')}
                            </div>
                        </CardContent>
                    </Card>
                </ScrollStaggerItem>
            </ScrollStagger>
        </LandingSection>
    );
};
