import { useState } from 'react';
import {
    IconActivity,
    IconBolt,
    IconChartBar,
    IconCloudOff,
    IconGavel,
    IconHistory,
    IconLockCheck,
    IconUsers,
    IconWorldOff,
} from '@tabler/icons-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { LandingSection, useLandingMode, useLandingTranslation } from './landing-context';
import { SCREENSHOT_SLOTS, type ScreenshotSlot } from './screenshots';
import { ScreenshotFrame } from './ScreenshotFrame';
import { ScrollReveal } from './ScrollReveal';

interface EditorViewItem {
    id: string;
    tabLabel: string;
    title: string;
    description: string;
    icon: typeof IconActivity;
    slot: ScreenshotSlot;
}

export const EditorShowcaseSection = () => {
    const { isExport } = useLandingMode();
    const { t } = useLandingTranslation();
    const [activeView, setActiveView] = useState<string>('punishments');

    const views: EditorViewItem[] = [
        {
            id: 'punishments',
            tabLabel: t('landing.editor.tabs.punishments'),
            title: t('landing.editor.cards.punishmentsTitle'),
            description: t('landing.editor.cards.punishmentsDesc'),
            icon: IconGavel,
            slot: SCREENSHOT_SLOTS.editorPunishments,
        },
        {
            id: 'players',
            tabLabel: t('landing.editor.tabs.players'),
            title: t('landing.editor.cards.playersTitle'),
            description: t('landing.editor.cards.playersDesc'),
            icon: IconUsers,
            slot: SCREENSHOT_SLOTS.editorPlayers,
        },
        {
            id: 'actions',
            tabLabel: t('landing.editor.tabs.actions'),
            title: t('landing.editor.cards.actionsTitle'),
            description: t('landing.editor.cards.actionsDesc'),
            icon: IconHistory,
            slot: SCREENSHOT_SLOTS.editorActions,
        },
        {
            id: 'statistics',
            tabLabel: t('landing.editor.tabs.statistics'),
            title: t('landing.editor.cards.statisticsTitle'),
            description: t('landing.editor.cards.statisticsDesc'),
            icon: IconChartBar,
            slot: SCREENSHOT_SLOTS.editorStatistics,
        },
        {
            id: 'dashboard',
            tabLabel: t('landing.editor.tabs.dashboard'),
            title: t('landing.editor.cards.dashboardTitle'),
            description: t('landing.editor.cards.dashboardDesc'),
            icon: IconActivity,
            slot: SCREENSHOT_SLOTS.editorDashboard,
        },
    ];

    const pills = [
        { icon: IconBolt, label: t('landing.editor.pillLive') },
        { icon: IconCloudOff, label: t('landing.editor.pillNoHosting') },
        { icon: IconWorldOff, label: t('landing.editor.pillNoDomain') },
        { icon: IconLockCheck, label: t('landing.editor.pillNoPorts') },
    ];

    const current = views.find((v) => v.id === activeView) ?? views[0];

    return (
        <LandingSection
            id='web-editor'
            bbbId='02-editor-showcase'
            bbbTitle='Akko Real-Time Web Editor Showcase'
            className='border-t border-border/60'
        >
            <ScrollReveal className='mx-auto max-w-3xl text-center'>
                <p className='text-xs font-semibold tracking-[0.18em] text-landing-accent uppercase'>
                    {t('landing.editor.eyebrow')}
                </p>
                <h2 className='mt-2.5 font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl'>
                    {t('landing.editor.title')}
                </h2>
                <p className='mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base'>
                    {t('landing.editor.subtitle')}
                </p>

                <div className='mt-5 flex flex-wrap items-center justify-center gap-2'>
                    {pills.map(({ icon: Icon, label }) => (
                        <Badge key={label} variant='secondary' className='gap-1.5 px-2.5 py-1 text-xs font-medium'>
                            <Icon className='size-3.5 text-landing-accent' />
                            <span>{label}</span>
                        </Badge>
                    ))}
                </div>
            </ScrollReveal>

            {isExport ? (
                /* Export Mode: Expand the 4 additional editor views in a crisp 2x2 grid (Dashboard is in Hero) */
                <div className='mt-9 grid grid-cols-2 gap-5'>
                    {views.slice(0, 4).map((view) => {
                        const Icon = view.icon;
                        return (
                            <Card key={view.id} className='overflow-hidden border-border/80 bg-card/70 py-0'>
                                <CardContent className='flex flex-col gap-3.5 p-4'>
                                    <div className='flex items-start gap-2.5'>
                                        <div className='flex size-8 shrink-0 items-center justify-center rounded-lg border border-primary/25 bg-primary/10 text-landing-accent'>
                                            <Icon className='size-4' />
                                        </div>
                                        <div className='min-w-0'>
                                            <h3 className='text-sm font-semibold text-foreground'>{view.title}</h3>
                                            <p className='mt-0.5 text-xs leading-relaxed text-muted-foreground'>
                                                {view.description}
                                            </p>
                                        </div>
                                    </div>
                                    <ScreenshotFrame slot={view.slot} compact />
                                </CardContent>
                            </Card>
                        );
                    })}
                </div>
            ) : (
                /* Web Mode: Interactive Tabbed Showcase */
                <ScrollReveal delay={0.08} className='mt-10'>
                    <div
                        role='tablist'
                        aria-label={t('landing.editor.eyebrow')}
                        className='flex flex-wrap items-center justify-center gap-2'
                    >
                        {views.map((view) => {
                            const Icon = view.icon;
                            const selected = view.id === current.id;
                            return (
                                <button
                                    key={view.id}
                                    type='button'
                                    role='tab'
                                    aria-selected={selected}
                                    onClick={() => setActiveView(view.id)}
                                    className={cn(
                                        'inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-medium transition-all sm:text-sm',
                                        selected
                                            ? 'border-primary/40 bg-primary/12 text-foreground shadow-xs'
                                            : 'border-border/70 bg-card/60 text-muted-foreground hover:border-border hover:text-foreground'
                                    )}
                                >
                                    <Icon
                                        className={cn(
                                            'size-4',
                                            selected ? 'text-landing-accent' : 'text-muted-foreground'
                                        )}
                                    />
                                    <span>{view.tabLabel}</span>
                                </button>
                            );
                        })}
                    </div>

                    <div role='tabpanel' className='mt-6'>
                        <Card className='border-border/80 bg-card/60 py-0'>
                            <CardContent className='p-4 sm:p-6'>
                                <div className='mb-5 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between'>
                                    <div className='flex items-center gap-2.5'>
                                        <div className='flex size-9 shrink-0 items-center justify-center rounded-lg border border-primary/25 bg-primary/10 text-landing-accent'>
                                            <current.icon className='size-4' />
                                        </div>
                                        <div>
                                            <h3 className='text-base font-semibold text-foreground'>{current.title}</h3>
                                            <p className='text-xs text-muted-foreground sm:text-sm'>
                                                {current.description}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                                <ScreenshotFrame slot={current.slot} />
                            </CardContent>
                        </Card>
                    </div>
                </ScrollReveal>
            )}
        </LandingSection>
    );
};
