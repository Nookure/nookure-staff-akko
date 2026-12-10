import * as React from 'react';
import { Clock } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from '@/components/ui/chart';
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty';
import { Skeleton } from '@/components/ui/skeleton';
import { useTranslation } from '@/i18n/i18n';
import type { DurationBucket } from '@/protocol/statistics';

interface SessionDurationChartProps {
    buckets: DurationBucket[];
    loading?: boolean;
}

export function SessionDurationChart({ buckets, loading = false }: SessionDurationChartProps) {
    const { t } = useTranslation();

    const chartData = React.useMemo(() => {
        const labelMap: Record<string, string> = {
            lt_5m: t('statistics.activity.buckets.lt_5m'),
            '5m_15m': t('statistics.activity.buckets.5m_15m'),
            '15m_30m': t('statistics.activity.buckets.15m_30m'),
            '30m_60m': t('statistics.activity.buckets.30m_60m'),
            '1h_2h': t('statistics.activity.buckets.1h_2h'),
            gt_2h: t('statistics.activity.buckets.gt_2h'),
        };
        return buckets.map((b) => ({
            key: b.key,
            label: labelMap[b.key] ?? b.key,
            count: b.count,
        }));
    }, [buckets, t]);

    const total = React.useMemo(() => chartData.reduce((acc, b) => acc + b.count, 0), [chartData]);

    const chartConfig = React.useMemo(
        () =>
            ({
                count: {
                    label: t('statistics.activity.durationSessions'),
                    color: 'var(--chart-2)',
                },
            }) satisfies ChartConfig,
        [t]
    );

    return (
        <Card className='h-full'>
            <CardHeader>
                <CardTitle>{t('statistics.activity.durationTitle')}</CardTitle>
                <CardDescription>{t('statistics.activity.durationDesc')}</CardDescription>
            </CardHeader>
            <CardContent>
                {loading ? (
                    <Skeleton className='h-56 w-full rounded-lg' />
                ) : total === 0 ? (
                    <Empty className='h-56 border'>
                        <EmptyHeader>
                            <EmptyMedia variant='icon'>
                                <Clock />
                            </EmptyMedia>
                            <EmptyTitle>{t('statistics.activity.noDataTitle')}</EmptyTitle>
                            <EmptyDescription>{t('statistics.activity.durationNoData')}</EmptyDescription>
                        </EmptyHeader>
                    </Empty>
                ) : (
                    <ChartContainer config={chartConfig} className='h-56 w-full'>
                        <BarChart accessibilityLayer data={chartData} margin={{ left: 4, right: 8, top: 8 }}>
                            <CartesianGrid vertical={false} />
                            <XAxis dataKey='label' tickLine={false} axisLine={false} tickMargin={8} />
                            <YAxis allowDecimals={false} tickLine={false} axisLine={false} tickMargin={8} width={32} />
                            <ChartTooltip content={<ChartTooltipContent />} />
                            <Bar dataKey='count' fill='var(--color-count)' radius={[6, 6, 0, 0]} />
                        </BarChart>
                    </ChartContainer>
                )}
            </CardContent>
        </Card>
    );
}
