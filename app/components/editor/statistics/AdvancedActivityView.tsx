import * as React from 'react';
import { BarChart3 } from 'lucide-react';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ComposedChart, Line, XAxis, YAxis } from 'recharts';
import {
    Card,
    CardAction,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import {
    ChartContainer,
    ChartLegend,
    ChartLegendContent,
    ChartTooltip,
    ChartTooltipContent,
    type ChartConfig,
} from '@/components/ui/chart';
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useTranslation } from '@/i18n/i18n';
import { normalizeTimestampMs } from '@/lib/utils';
import type { DailyStatisticsEntry, OnlineSnapshotEntry } from '@/protocol/statistics';
import { useSettings } from '@/store/settings-store';

type ChartViewMode = 'concurrency' | 'reach' | 'engagement';

interface AdvancedActivityViewProps {
    useSnapshots: boolean;
    snapshots: OnlineSnapshotEntry[];
    dailyEntries: DailyStatisticsEntry[];
    loading?: boolean;
}

export function AdvancedActivityView({
    useSnapshots,
    snapshots,
    dailyEntries,
    loading = false,
}: AdvancedActivityViewProps) {
    const { t, locale } = useTranslation();
    const { hour12 } = useSettings();
    const [mode, setMode] = React.useState<ChartViewMode>('concurrency');

    const snapshotChartData = React.useMemo(() => {
        const formatter = new Intl.DateTimeFormat(locale === 'es' ? 'es-ES' : 'en-US', {
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
            hour12,
        });
        return [...snapshots]
            .sort((a, b) => normalizeTimestampMs(a.recordedAt) - normalizeTimestampMs(b.recordedAt))
            .map((s) => ({
                label: formatter.format(new Date(normalizeTimestampMs(s.recordedAt))),
                onlineCount: s.onlineCount,
            }));
    }, [snapshots, locale, hour12]);

    const dailyChartData = React.useMemo(() => {
        const formatter = new Intl.DateTimeFormat(locale === 'es' ? 'es-ES' : 'en-US', {
            month: 'short',
            day: 'numeric',
        });
        return [...dailyEntries]
            .sort((a, b) => a.dayDate.localeCompare(b.dayDate))
            .map((e) => ({
                label: formatter.format(new Date(`${e.dayDate}T00:00:00`)),
                peakPlayers: e.peakPlayers,
                averagePlayers: Number(e.averagePlayers.toFixed(1)),
                uniquePlayers: e.uniquePlayers,
                newPlayers: e.newPlayers,
                totalSessions: e.totalSessions,
                avgSessionMinutes: Number((e.averageSessionDuration / 60).toFixed(1)),
            }));
    }, [dailyEntries, locale]);

    const snapshotConfig = React.useMemo(
        () =>
            ({
                onlineCount: {
                    label: t('statistics.activity.onlinePlayers'),
                    color: 'var(--chart-1)',
                },
            }) satisfies ChartConfig,
        [t]
    );

    const concurrencyConfig = React.useMemo(
        () =>
            ({
                peakPlayers: {
                    label: t('statistics.activity.peakPlayers'),
                    color: 'var(--chart-1)',
                },
                averagePlayers: {
                    label: t('statistics.activity.avgPlayers'),
                    color: 'var(--chart-2)',
                },
            }) satisfies ChartConfig,
        [t]
    );

    const reachConfig = React.useMemo(
        () =>
            ({
                uniquePlayers: {
                    label: t('statistics.activity.uniquePlayers'),
                    color: 'var(--chart-1)',
                },
                newPlayers: {
                    label: t('statistics.activity.newPlayers'),
                    color: 'var(--chart-3)',
                },
            }) satisfies ChartConfig,
        [t]
    );

    const engagementConfig = React.useMemo(
        () =>
            ({
                totalSessions: {
                    label: t('statistics.activity.totalSessions'),
                    color: 'var(--chart-2)',
                },
                avgSessionMinutes: {
                    label: t('statistics.activity.avgSessionMinutes'),
                    color: 'var(--chart-4)',
                },
            }) satisfies ChartConfig,
        [t]
    );

    const hasData = useSnapshots ? snapshotChartData.length > 0 : dailyChartData.length > 0;

    return (
        <Card>
            <CardHeader className='flex-col gap-2 sm:flex-row sm:items-center sm:justify-between'>
                <div className='flex flex-col gap-1'>
                    <CardTitle>{t('statistics.activity.chartTitle')}</CardTitle>
                    <CardDescription>
                        {useSnapshots
                            ? t('statistics.activity.chartSnapshotsDesc')
                            : t('statistics.activity.chartDailyDesc')}
                    </CardDescription>
                </div>
                {!useSnapshots && (
                    <CardAction>
                        <Tabs value={mode} onValueChange={(v) => setMode(v as ChartViewMode)}>
                            <TabsList className='h-8'>
                                <TabsTrigger value='concurrency' className='px-2.5 text-xs'>
                                    {t('statistics.activity.modeConcurrency')}
                                </TabsTrigger>
                                <TabsTrigger value='reach' className='px-2.5 text-xs'>
                                    {t('statistics.activity.modeReach')}
                                </TabsTrigger>
                                <TabsTrigger value='engagement' className='px-2.5 text-xs'>
                                    {t('statistics.activity.modeEngagement')}
                                </TabsTrigger>
                            </TabsList>
                        </Tabs>
                    </CardAction>
                )}
            </CardHeader>

            <CardContent>
                {loading ? (
                    <Skeleton className='h-80 w-full rounded-lg' />
                ) : !hasData ? (
                    <Empty className='h-80 border'>
                        <EmptyHeader>
                            <EmptyMedia variant='icon'>
                                <BarChart3 />
                            </EmptyMedia>
                            <EmptyTitle>{t('statistics.activity.noDataTitle')}</EmptyTitle>
                            <EmptyDescription>{t('statistics.activity.noDataDesc')}</EmptyDescription>
                        </EmptyHeader>
                    </Empty>
                ) : useSnapshots ? (
                    <ChartContainer config={snapshotConfig} className='h-80 w-full'>
                        <AreaChart accessibilityLayer data={snapshotChartData} margin={{ left: 8, right: 8, top: 8 }}>
                            <CartesianGrid vertical={false} />
                            <XAxis dataKey='label' tickLine={false} axisLine={false} tickMargin={8} minTickGap={28} />
                            <YAxis allowDecimals={false} tickLine={false} axisLine={false} tickMargin={8} width={36} />
                            <ChartTooltip cursor={false} content={<ChartTooltipContent indicator='line' />} />
                            <Area
                                dataKey='onlineCount'
                                type='monotone'
                                fill='var(--color-onlineCount)'
                                fillOpacity={0.28}
                                stroke='var(--color-onlineCount)'
                                strokeWidth={2}
                            />
                        </AreaChart>
                    </ChartContainer>
                ) : mode === 'concurrency' ? (
                    <ChartContainer config={concurrencyConfig} className='h-80 w-full'>
                        <AreaChart accessibilityLayer data={dailyChartData} margin={{ left: 8, right: 8, top: 8 }}>
                            <CartesianGrid vertical={false} />
                            <XAxis dataKey='label' tickLine={false} axisLine={false} tickMargin={8} minTickGap={24} />
                            <YAxis allowDecimals={false} tickLine={false} axisLine={false} tickMargin={8} width={36} />
                            <ChartTooltip cursor={false} content={<ChartTooltipContent indicator='line' />} />
                            <ChartLegend content={<ChartLegendContent />} />
                            <Area
                                dataKey='peakPlayers'
                                type='monotone'
                                fill='var(--color-peakPlayers)'
                                fillOpacity={0.28}
                                stroke='var(--color-peakPlayers)'
                                strokeWidth={2}
                            />
                            <Area
                                dataKey='averagePlayers'
                                type='monotone'
                                fill='var(--color-averagePlayers)'
                                fillOpacity={0.18}
                                stroke='var(--color-averagePlayers)'
                                strokeWidth={2}
                            />
                        </AreaChart>
                    </ChartContainer>
                ) : mode === 'reach' ? (
                    <ChartContainer config={reachConfig} className='h-80 w-full'>
                        <BarChart accessibilityLayer data={dailyChartData} margin={{ left: 8, right: 8, top: 8 }}>
                            <CartesianGrid vertical={false} />
                            <XAxis dataKey='label' tickLine={false} axisLine={false} tickMargin={8} minTickGap={24} />
                            <YAxis allowDecimals={false} tickLine={false} axisLine={false} tickMargin={8} width={36} />
                            <ChartTooltip content={<ChartTooltipContent />} />
                            <ChartLegend content={<ChartLegendContent />} />
                            <Bar dataKey='uniquePlayers' fill='var(--color-uniquePlayers)' radius={[4, 4, 0, 0]} />
                            <Bar dataKey='newPlayers' fill='var(--color-newPlayers)' radius={[4, 4, 0, 0]} />
                        </BarChart>
                    </ChartContainer>
                ) : (
                    <ChartContainer config={engagementConfig} className='h-80 w-full'>
                        <ComposedChart accessibilityLayer data={dailyChartData} margin={{ left: 8, right: 8, top: 8 }}>
                            <CartesianGrid vertical={false} />
                            <XAxis dataKey='label' tickLine={false} axisLine={false} tickMargin={8} minTickGap={24} />
                            <YAxis
                                yAxisId='left'
                                allowDecimals={false}
                                tickLine={false}
                                axisLine={false}
                                tickMargin={8}
                                width={36}
                            />
                            <YAxis
                                yAxisId='right'
                                orientation='right'
                                tickLine={false}
                                axisLine={false}
                                tickMargin={8}
                                width={40}
                            />
                            <ChartTooltip content={<ChartTooltipContent />} />
                            <ChartLegend content={<ChartLegendContent />} />
                            <Bar
                                yAxisId='left'
                                dataKey='totalSessions'
                                fill='var(--color-totalSessions)'
                                radius={[4, 4, 0, 0]}
                                fillOpacity={0.75}
                            />
                            <Line
                                yAxisId='right'
                                dataKey='avgSessionMinutes'
                                type='monotone'
                                stroke='var(--color-avgSessionMinutes)'
                                strokeWidth={2}
                                dot={false}
                            />
                        </ComposedChart>
                    </ChartContainer>
                )}
            </CardContent>
        </Card>
    );
}
