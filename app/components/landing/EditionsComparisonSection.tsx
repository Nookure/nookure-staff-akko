import { IconCheck, IconMinus, IconSparkles } from '@tabler/icons-react';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { LandingSection, useLandingTranslation } from './landing-context';
import { ScrollReveal } from './ScrollReveal';

interface ComparisonRow {
    label: string;
    free: boolean;
    plus: boolean;
}

export const EditionsComparisonSection = () => {
    const { t } = useLandingTranslation();

    const rows: ComparisonRow[] = [
        { label: t('landing.comparison.rows.staffMode'), free: true, plus: true },
        { label: t('landing.comparison.rows.vanish'), free: true, plus: true },
        { label: t('landing.comparison.rows.freeze'), free: true, plus: true },
        { label: t('landing.comparison.rows.invsee'), free: true, plus: true },
        { label: t('landing.comparison.rows.notes'), free: true, plus: true },
        { label: t('landing.comparison.rows.staffChat'), free: true, plus: true },
        { label: t('landing.comparison.rows.sync'), free: true, plus: true },
        { label: t('landing.comparison.rows.akko'), free: false, plus: true },
        { label: t('landing.comparison.rows.punishments'), free: false, plus: true },
        { label: t('landing.comparison.rows.escalations'), free: false, plus: true },
        { label: t('landing.comparison.rows.alts'), free: false, plus: true },
        { label: t('landing.comparison.rows.evidence'), free: false, plus: true },
        { label: t('landing.comparison.rows.rollback'), free: false, plus: true },
        { label: t('landing.comparison.rows.actions'), free: false, plus: true },
        { label: t('landing.comparison.rows.folia'), free: false, plus: true },
        { label: t('landing.comparison.rows.cache'), free: false, plus: true },
        { label: t('landing.comparison.rows.papi'), free: false, plus: true },
        { label: t('landing.comparison.rows.glitchtip'), free: false, plus: true },
        { label: t('landing.comparison.rows.support'), free: false, plus: true },
    ];

    const includedLabel = t('landing.comparison.included');
    const notIncludedLabel = t('landing.comparison.notIncluded');

    return (
        <LandingSection
            id='comparison'
            bbbId='05-editions-comparison'
            bbbTitle='NookureStaff vs NookureStaff+ Comparison Table'
            className='border-t border-border/60'
        >
            <ScrollReveal className='mx-auto max-w-3xl text-center'>
                <p className='text-xs font-semibold tracking-[0.18em] text-landing-accent uppercase'>
                    {t('landing.comparison.eyebrow')}
                </p>
                <h2 className='mt-2.5 font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl'>
                    {t('landing.comparison.title')}
                </h2>
                <p className='mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base'>
                    {t('landing.comparison.subtitle')}
                </p>
            </ScrollReveal>

            <ScrollReveal
                delay={0.08}
                className='mt-9 overflow-hidden rounded-xl border border-border/80 bg-card/70 shadow-sm'
            >
                <div className='overflow-x-auto'>
                    <table className='w-full border-collapse text-left text-sm'>
                        <thead>
                            <tr className='border-b border-border/80 bg-muted/50'>
                                <th
                                    scope='col'
                                    className='px-3 py-3 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase sm:px-5 sm:py-4 sm:text-xs'
                                >
                                    {t('landing.comparison.colFeature')}
                                </th>
                                <th
                                    scope='col'
                                    className='w-24 px-2 py-3 text-center text-[11px] font-semibold tracking-wider text-muted-foreground uppercase sm:w-44 sm:px-4 sm:py-4 sm:text-xs'
                                >
                                    {t('landing.comparison.colFree')}
                                </th>
                                <th
                                    scope='col'
                                    className='w-28 border-l border-primary/25 bg-primary/10 px-2 py-3 text-center sm:w-52 sm:px-4 sm:py-4'
                                >
                                    <div className='flex flex-col items-center gap-1'>
                                        <span className='text-[11px] font-bold tracking-wider text-foreground uppercase sm:text-xs'>
                                            {t('landing.comparison.colPlus')}
                                        </span>
                                        <Badge
                                            variant='outline'
                                            className='hidden gap-1 border-primary/35 bg-primary/15 px-2 py-0 text-[10px] font-semibold text-landing-accent sm:inline-flex'
                                        >
                                            <IconSparkles className='size-2.5' />
                                            {t('landing.comparison.recommendedBadge')}
                                        </Badge>
                                    </div>
                                </th>
                            </tr>
                        </thead>
                        <tbody className='divide-y divide-border/60'>
                            {rows.map((row) => (
                                <tr
                                    key={row.label}
                                    className={cn(
                                        'transition-colors hover:bg-muted/25',
                                        !row.free && 'bg-primary/[0.02]'
                                    )}
                                >
                                    <th
                                        scope='row'
                                        className='px-3 py-2.5 text-xs font-medium text-foreground sm:px-5 sm:py-3 sm:text-sm'
                                    >
                                        {row.label}
                                    </th>
                                    <td className='px-2 py-2.5 text-center sm:px-4 sm:py-3'>
                                        {row.free ? (
                                            <span
                                                className='inline-flex size-6 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-500'
                                                aria-label={includedLabel}
                                                title={includedLabel}
                                            >
                                                <IconCheck className='size-3.5 stroke-[2.5]' />
                                            </span>
                                        ) : (
                                            <span
                                                className='inline-flex size-6 items-center justify-center rounded-full bg-muted text-muted-foreground/60'
                                                aria-label={notIncludedLabel}
                                                title={notIncludedLabel}
                                            >
                                                <IconMinus className='size-3.5' />
                                            </span>
                                        )}
                                    </td>
                                    <td className='border-l border-primary/20 bg-primary/[0.05] px-2 py-2.5 text-center sm:px-4 sm:py-3'>
                                        <span
                                            className='inline-flex size-6 items-center justify-center rounded-full bg-primary/20 text-landing-accent'
                                            aria-label={includedLabel}
                                            title={includedLabel}
                                        >
                                            <IconCheck className='size-3.5 stroke-[2.5]' />
                                        </span>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </ScrollReveal>
        </LandingSection>
    );
};
