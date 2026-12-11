import { IconBook, IconBrandDiscord, IconExternalLink, IconShoppingCart } from '@tabler/icons-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { LANDING_LINKS, LandingSection, useLandingMode, useLandingTranslation } from './landing-context';
import { ScrollReveal, ScrollStagger, ScrollStaggerItem } from './ScrollReveal';

export const FaqCtaSection = () => {
    const { isExport } = useLandingMode();
    const { t } = useLandingTranslation();

    const faqs = [
        { q: t('landing.faq.items.q1'), a: t('landing.faq.items.a1') },
        { q: t('landing.faq.items.q2'), a: t('landing.faq.items.a2') },
        { q: t('landing.faq.items.q3'), a: t('landing.faq.items.a3') },
        { q: t('landing.faq.items.q4'), a: t('landing.faq.items.a4') },
    ];

    return (
        <LandingSection
            id='faq'
            bbbId='07-faq-cta'
            bbbTitle='FAQ & Get NookureStaff+'
            className='border-t border-border/60'
        >
            <ScrollReveal className='mx-auto max-w-3xl text-center'>
                <p className='text-xs font-semibold tracking-[0.18em] text-landing-accent uppercase'>
                    {t('landing.faq.eyebrow')}
                </p>
                <h2 className='mt-2.5 font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl'>
                    {t('landing.faq.title')}
                </h2>
            </ScrollReveal>

            <ScrollStagger className={cn('mt-9 grid gap-4', isExport ? 'grid-cols-2' : 'grid-cols-1 md:grid-cols-2')}>
                {faqs.map((item) => (
                    <ScrollStaggerItem key={item.q} className='h-full'>
                        <Card className='h-full border-border/80 bg-card/70 py-0'>
                            <CardContent className='p-5'>
                                <h3 className='text-sm font-semibold text-foreground sm:text-base'>{item.q}</h3>
                                <p className='mt-2 text-xs leading-relaxed text-muted-foreground sm:text-sm'>
                                    {item.a}
                                </p>
                            </CardContent>
                        </Card>
                    </ScrollStaggerItem>
                ))}
            </ScrollStagger>

            {/* Final CTA Banner */}
            <ScrollReveal
                delay={0.08}
                className='relative mt-10 overflow-hidden rounded-2xl border border-primary/30 bg-card p-7 text-center shadow-lg sm:p-10'
            >
                <div
                    aria-hidden='true'
                    className='pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,color-mix(in_oklch,var(--primary)_18%,transparent)_0%,transparent_70%)]'
                />
                <div className='relative z-10 mx-auto max-w-2xl'>
                    <h3 className='font-heading text-xl font-bold tracking-tight text-foreground sm:text-2xl'>
                        {t('landing.faq.ctaTitle')}
                    </h3>
                    <p className='mt-2.5 text-xs leading-relaxed text-muted-foreground sm:text-sm'>
                        {t('landing.faq.ctaSubtitle')}
                    </p>

                    {isExport ? (
                        <div className='mt-6 flex flex-wrap items-center justify-center gap-3 text-xs font-medium text-muted-foreground'>
                            <span className='rounded-lg border border-primary/35 bg-primary/15 px-3.5 py-2 font-semibold text-landing-accent'>
                                builtbybit.com · NookureStaff+
                            </span>
                            <span className='rounded-lg border border-border/80 bg-background/70 px-3.5 py-2'>
                                docs.nookure.com
                            </span>
                            <span className='rounded-lg border border-border/80 bg-background/70 px-3.5 py-2'>
                                discord.nookure.com
                            </span>
                        </div>
                    ) : (
                        <div className='mt-6 flex flex-wrap items-center justify-center gap-3'>
                            <a href={LANDING_LINKS.builtByBit} target='_blank' rel='noopener noreferrer'>
                                <Button
                                    size='lg'
                                    className='h-11 gap-2 px-6 text-sm font-semibold shadow-md shadow-primary/20'
                                >
                                    <IconShoppingCart className='size-4' />
                                    <span>{t('landing.faq.ctaBuy')}</span>
                                    <IconExternalLink className='size-3.5 opacity-80' />
                                </Button>
                            </a>
                            <a href={LANDING_LINKS.docs} target='_blank' rel='noopener noreferrer'>
                                <Button variant='outline' size='lg' className='h-11 gap-2 px-5 text-sm'>
                                    <IconBook className='size-4' />
                                    <span>{t('landing.faq.ctaDocs')}</span>
                                </Button>
                            </a>
                            <a href={LANDING_LINKS.discord} target='_blank' rel='noopener noreferrer'>
                                <Button variant='ghost' size='lg' className='h-11 gap-2 px-5 text-sm'>
                                    <IconBrandDiscord className='size-4' />
                                    <span>{t('landing.faq.ctaDiscord')}</span>
                                </Button>
                            </a>
                        </div>
                    )}
                </div>
            </ScrollReveal>
        </LandingSection>
    );
};
