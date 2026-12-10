import * as React from 'react';
import { ArrowUpRight, BarChart3 } from 'lucide-react';
import { Link, useParams } from 'react-router';
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from 'recharts';
import { TimeRangeSelector, type StatsTimeRange } from '@/components/editor/shared/TimeRangeSelector';
import {
    Card,
    CardAction,
    CardContent,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from '@/components/ui/chart';
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty';
import { Skeleton } from '@/components/ui/skeleton';
import { useDaiana } from '@/hooks/daiana';
import { useTranslation } from '@/i18n/i18n';
import { normalizeTimestampMs } from '@/lib/utils';
import { useSettings } from '@/store/settings-store';
import {
    DailyStatisticsQueryRequest,
    DailyStatisticsQueryResponse,
    OnlineSnapshotQueryRequest,
    OnlineSnapshotQueryResponse,
} from '@/protocol/statistics';

interface ChartPoint {
    label: string;
    onlineCount: number;
    averagePlayers?: number;
}

interface PeriodSummary {
    peak: number;
    average: number;
    totalSessions?: number;
    uniquePlayers?: number;
    newPlayers?: number;
}

interface PlayerStatisticsProps {
    range?: StatsTimeRange;
    onRangeChange?: (range: StatsTimeRange) => void;
}

function toLocalIsoDate(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

export const PlayerStatistics = ({ range: controlledRange, onRangeChange }: PlayerStatisticsProps) => {
    const { roomId } = useParams();
    const { t, locale } = useTranslation();
    const { hour12 } = useSettings();
    const { serverApi, isAuthenticated } = useDaiana();

    const [internalRange, setInternalRange] = React.useState<StatsTimeRange>('today');
    const range = controlledRange ?? internalRange;
    const setRange = onRangeChange ?? setInternalRange;

    const [loading, setLoading] = React.useState(false);
    const [chartData, setChartData] = React.useState<ChartPoint[]>([]);
    const [summary, setSummary] = React.useState<PeriodSummary>({ peak: 0, average: 0 });

    const chartConfig = React.useMemo(
        () =>
            ({
                onlineCount: {
                    label:
                        range === '7d' || range === '30d'
                            ? t('dashboard.chart.peakPlayers')
                            : t('dashboard.chart.onlinePlayers'),
                    color: 'var(--chart-1)',
                },
                averagePlayers: {
                    label: t('dashboard.chart.avgPlayers'),
                    color: 'var(--chart-2)',
                },
            }) satisfies ChartConfig,
        [range, t]
    );

    React.useEffect(() => {
        if (!serverApi || !isAuthenticated) return;

        let cancelled = false;
        setLoading(true);

        const now = new Date();

        if (range === 'today' || range === 'yesterday') {
            let fromTimestamp: number;
            let toTimestamp: number;

            if (range === 'today') {
                toTimestamp = now.getTime();
                fromTimestamp = toTimestamp - 24 * 60 * 60 * 1000;
            } else {
                const startOfToday = new Date(now);
                startOfToday.setHours(0, 0, 0, 0);
                const startOfYesterday = new Date(startOfToday);
                startOfYesterday.setDate(startOfYesterday.getDate() - 1);
                fromTimestamp = startOfYesterday.getTime();
                toTimestamp = startOfToday.getTime() - 1;
            }

            const request = OnlineSnapshotQueryRequest.create({
                fromTimestamp,
                toTimestamp,
                limit: 1500,
            });

            serverApi
                .sendRequest(request, OnlineSnapshotQueryRequest, OnlineSnapshotQueryResponse)
                .then((res) => {
                    if (cancelled) return;
                    const formatter = new Intl.DateTimeFormat(locale === 'es' ? 'es-ES' : 'en-US', {
                        hour: '2-digit',
                        minute: '2-digit',
                        hour12,
                    });

                    const sorted = [...res.snapshots].sort(
                        (a, b) => normalizeTimestampMs(a.recordedAt) - normalizeTimestampMs(b.recordedAt)
                    );
                    setChartData(
                        sorted.map((s) => ({
                            label: formatter.format(new Date(normalizeTimestampMs(s.recordedAt))),
                            onlineCount: s.onlineCount,
                        }))
                    );
                    setSummary({
                        peak: res.peakOnline,
                        average: res.averageOnline,
                    });
                })
                .catch((err) => {
                    if (!cancelled) console.error('Failed to query OnlineSnapshotQueryRequest:', err);
                })
                .finally(() => {
                    if (!cancelled) setLoading(false);
                });
        } else {
            const days = range === '7d' ? 7 : 30;
            const fromDateObj = new Date(now);
            fromDateObj.setDate(fromDateObj.getDate() - (days - 1));

            const request = DailyStatisticsQueryRequest.create({
                fromDate: toLocalIsoDate(fromDateObj),
                toDate: toLocalIsoDate(now),
                page: 1,
                pageSize: days,
            });

            serverApi
                .sendRequest(request, DailyStatisticsQueryRequest, DailyStatisticsQueryResponse)
                .then((res) => {
                    if (cancelled) return;
                    const formatter = new Intl.DateTimeFormat(locale === 'es' ? 'es-ES' : 'en-US', {
                        month: 'short',
                        day: 'numeric',
                    });

                    const sorted = [...res.entries].sort((a, b) => a.dayDate.localeCompare(b.dayDate));
                    setChartData(
                        sorted.map((entry) => ({
                            label: formatter.format(new Date(`${entry.dayDate}T00:00:00`)),
                            onlineCount: entry.peakPlayers,
                            averagePlayers: Number(entry.averagePlayers.toFixed(1)),
                        }))
                    );

                    const peak = sorted.reduce((max, e) => Math.max(max, e.peakPlayers), 0);
                    const avg =
                        sorted.length > 0 ? sorted.reduce((sum, e) => sum + e.averagePlayers, 0) / sorted.length : 0;
                    const totalSessions = sorted.reduce((sum, e) => sum + e.totalSessions, 0);
                    const uniquePlayers = sorted.reduce((sum, e) => sum + e.uniquePlayers, 0);
                    const newPlayers = sorted.reduce((sum, e) => sum + e.newPlayers, 0);

                    setSummary({
                        peak,
                        average: avg,
                        totalSessions,
                        uniquePlayers,
                        newPlayers,
                    });
                })
                .catch((err) => {
                    if (!cancelled) console.error('Failed to query DailyStatisticsQueryRequest:', err);
                })
                .finally(() => {
                    if (!cancelled) setLoading(false);
                });
        }

        return () => {
            cancelled = true;
        };
    }, [hour12, isAuthenticated, locale, range, serverApi]);

    const subtitleMap: Record<StatsTimeRange, string> = {
        today: t('dashboard.chart.subtitleToday'),
        yesterday: t('dashboard.chart.subtitleYesterday'),
        '7d': t('dashboard.chart.subtitle7d'),
        '30d': t('dashboard.chart.subtitle30d'),
    };

    const isDailyMode = range === '7d' || range === '30d';

    return (
        <Card className='h-full'>
            <CardHeader className='flex-col gap-2 sm:flex-row sm:items-center sm:justify-between'>
                <div className='flex flex-col gap-1'>
                    <CardTitle>{t('dashboard.chart.title')}</CardTitle>
                    <CardDescription>{subtitleMap[range]}</CardDescription>
                </div>
                <CardAction>
                    <TimeRangeSelector value={range} onChange={setRange} />
                </CardAction>
            </CardHeader>

            <CardContent className='flex-1'>
                {loading ? (
                    <Skeleton className='h-64 w-full rounded-lg' />
                ) : chartData.length === 0 ? (
                    <Empty className='h-64 border'>
                        <EmptyHeader>
                            <EmptyMedia variant='icon'>
                                <BarChart3 />
                            </EmptyMedia>
                            <EmptyTitle>{t('dashboard.chart.noDataTitle')}</EmptyTitle>
                            <EmptyDescription>{t('dashboard.chart.noDataDesc')}</EmptyDescription>
                        </EmptyHeader>
                    </Empty>
                ) : (
                    <ChartContainer config={chartConfig} className='h-64 w-full'>
                        <AreaChart accessibilityLayer data={chartData} margin={{ left: 8, right: 8, top: 8 }}>
                            <CartesianGrid vertical={false} />
                            <XAxis dataKey='label' tickLine={false} axisLine={false} tickMargin={8} minTickGap={24} />
                            <YAxis allowDecimals={false} tickLine={false} axisLine={false} tickMargin={8} width={32} />
                            <ChartTooltip cursor={false} content={<ChartTooltipContent indicator='line' />} />
                            <Area
                                dataKey='onlineCount'
                                type='monotone'
                                fill='var(--color-onlineCount)'
                                fillOpacity={0.3}
                                stroke='var(--color-onlineCount)'
                                strokeWidth={2}
                            />
                            {isDailyMode && (
                                <Area
                                    dataKey='averagePlayers'
                                    type='monotone'
                                    fill='var(--color-averagePlayers)'
                                    fillOpacity={0.18}
                                    stroke='var(--color-averagePlayers)'
                                    strokeWidth={2}
                                />
                            )}
                        </AreaChart>
                    </ChartContainer>
                )}
            </CardContent>

            <CardFooter className='flex flex-wrap items-center gap-x-6 gap-y-2 py-3 text-xs'>
                <div className='flex items-center gap-1.5'>
                    <span className='text-muted-foreground'>{t('dashboard.chart.peakPlayers')}:</span>
                    <span className='font-semibold tabular-nums'>{summary.peak}</span>
                </div>
                <div className='flex items-center gap-1.5'>
                    <span className='text-muted-foreground'>{t('dashboard.chart.avgPlayers')}:</span>
                    <span className='font-semibold tabular-nums'>{summary.average.toFixed(1)}</span>
                </div>
                {summary.totalSessions !== undefined && (
                    <div className='flex items-center gap-1.5'>
                        <span className='text-muted-foreground'>{t('dashboard.chart.totalSessions')}:</span>
                        <span className='font-semibold tabular-nums'>{summary.totalSessions}</span>
                    </div>
                )}
                {summary.newPlayers !== undefined && (
                    <div className='flex items-center gap-1.5'>
                        <span className='text-muted-foreground'>{t('dashboard.chart.newPlayers')}:</span>
                        <span className='font-semibold tabular-nums'>{summary.newPlayers}</span>
                    </div>
                )}
                {roomId && (
                    <Link
                        to={`/editor/${roomId}/statistics`}
                        className='ml-auto inline-flex items-center gap-1 font-medium text-primary hover:underline'
                    >
                        <span>{t('statistics.viewFullStats')}</span>
                        <ArrowUpRight className='size-3.5' />
                    </Link>
                )}
            </CardFooter>
        </Card>
    );
};
