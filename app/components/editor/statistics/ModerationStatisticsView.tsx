import * as React from 'react';
import { Activity, CheckCircle2, Gavel, ShieldAlert, ShieldCheck } from 'lucide-react';
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from 'recharts';
import { PlayerIdentity } from '@/components/editor/shared/PlayerIdentity';
import { StatCard } from '@/components/editor/shared/StatCard';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
    ChartContainer,
    ChartLegend,
    ChartLegendContent,
    ChartTooltip,
    ChartTooltipContent,
    type ChartConfig,
} from '@/components/ui/chart';
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useTranslation } from '@/i18n/i18n';
import type { ModerationStatisticsQueryResponse } from '@/protocol/statistics';

interface ModerationStatisticsViewProps {
    data?: ModerationStatisticsQueryResponse;
    loading?: boolean;
}

function getPunishmentTypeStyle(type: string): string {
    const upper = type.toUpperCase();
    if (upper.includes('BAN')) return 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30';
    if (upper.includes('MUTE')) return 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30';
    if (upper.includes('WARN')) return 'bg-yellow-500/15 text-yellow-700 dark:text-yellow-400 border-yellow-500/30';
    if (upper.includes('KICK')) return 'bg-sky-500/15 text-sky-600 dark:text-sky-400 border-sky-500/30';
    return 'bg-muted text-muted-foreground';
}

export function ModerationStatisticsView({ data, loading = false }: ModerationStatisticsViewProps) {
    const { t, locale } = useTranslation();

    const trendData = React.useMemo(() => {
        if (!data) return [];
        const formatter = new Intl.DateTimeFormat(locale === 'es' ? 'es-ES' : 'en-US', {
            month: 'short',
            day: 'numeric',
        });
        return data.dailyTrend.map((point) => ({
            label: formatter.format(new Date(`${point.dayDate}T00:00:00`)),
            punishmentsCount: point.punishmentsCount,
            actionsCount: point.actionsCount,
        }));
    }, [data, locale]);

    const chartConfig = React.useMemo(
        () =>
            ({
                punishmentsCount: {
                    label: t('statistics.moderation.punishmentsSeries'),
                    color: 'var(--chart-1)',
                },
                actionsCount: {
                    label: t('statistics.moderation.actionsSeries'),
                    color: 'var(--chart-2)',
                },
            }) satisfies ChartConfig,
        [t]
    );

    if (loading && !data) {
        return (
            <div className='flex flex-col gap-4'>
                <div className='grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4'>
                    {Array.from({ length: 4 }).map((_, i) => (
                        <Skeleton key={i} className='h-28 w-full rounded-xl' />
                    ))}
                </div>
                <Skeleton className='h-80 w-full rounded-xl' />
            </div>
        );
    }

    if (data && !data.includePunishments && !data.includeActions) {
        return (
            <Empty className='h-72 border'>
                <EmptyHeader>
                    <EmptyMedia variant='icon'>
                        <ShieldAlert />
                    </EmptyMedia>
                    <EmptyTitle>{t('statistics.moderation.noDataTitle')}</EmptyTitle>
                    <EmptyDescription>{t('statistics.moderation.noPermDesc')}</EmptyDescription>
                </EmptyHeader>
            </Empty>
        );
    }

    const totalPunishments = data?.totalPunishments ?? 0;
    const activePunishments = data?.activePunishments ?? 0;
    const pardonedPunishments = data?.pardonedPunishments ?? 0;
    const totalActions = data?.totalActions ?? 0;
    const pardonRate = totalPunishments > 0 ? Math.round((pardonedPunishments / totalPunishments) * 100) : 0;

    return (
        <div className='flex flex-col gap-4'>
            <div className='grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4'>
                <StatCard
                    title={t('statistics.moderation.totalPunishments')}
                    value={totalPunishments}
                    icon={<Gavel className='size-3.5 text-rose-500' />}
                />
                <StatCard
                    title={t('statistics.moderation.activePunishments')}
                    value={activePunishments}
                    icon={<ShieldAlert className='size-3.5 text-amber-500' />}
                />
                <StatCard
                    title={t('statistics.moderation.pardonedPunishments')}
                    value={pardonedPunishments}
                    icon={<CheckCircle2 className='size-3.5 text-emerald-500' />}
                    description={t('statistics.moderation.pardonRate', { rate: pardonRate })}
                />
                <StatCard
                    title={t('statistics.moderation.totalActions')}
                    value={totalActions}
                    icon={<Activity className='size-3.5 text-sky-500' />}
                />
            </div>

            <Tabs defaultValue='overview' className='flex flex-col gap-4'>
                <TabsList className='w-fit'>
                    <TabsTrigger value='overview' className='text-xs'>
                        {t('statistics.moderation.tabOverview')}
                    </TabsTrigger>
                    <TabsTrigger value='staff' className='text-xs'>
                        {t('statistics.moderation.tabStaff')}
                    </TabsTrigger>
                </TabsList>

                <TabsContent value='overview' className='grid grid-cols-1 gap-4 xl:grid-cols-12'>
                    <Card className='xl:col-span-8'>
                        <CardHeader>
                            <CardTitle>{t('statistics.moderation.trendTitle')}</CardTitle>
                            <CardDescription>{t('statistics.moderation.trendDesc')}</CardDescription>
                        </CardHeader>
                        <CardContent>
                            {trendData.length === 0 ? (
                                <Empty className='h-72 border'>
                                    <EmptyHeader>
                                        <EmptyMedia variant='icon'>
                                            <ShieldCheck />
                                        </EmptyMedia>
                                        <EmptyTitle>{t('statistics.moderation.noDataTitle')}</EmptyTitle>
                                        <EmptyDescription>{t('statistics.moderation.noDataDesc')}</EmptyDescription>
                                    </EmptyHeader>
                                </Empty>
                            ) : (
                                <ChartContainer config={chartConfig} className='h-72 w-full'>
                                    <AreaChart
                                        accessibilityLayer
                                        data={trendData}
                                        margin={{ left: 8, right: 8, top: 8 }}
                                    >
                                        <CartesianGrid vertical={false} />
                                        <XAxis
                                            dataKey='label'
                                            tickLine={false}
                                            axisLine={false}
                                            tickMargin={8}
                                            minTickGap={24}
                                        />
                                        <YAxis
                                            allowDecimals={false}
                                            tickLine={false}
                                            axisLine={false}
                                            tickMargin={8}
                                            width={32}
                                        />
                                        <ChartTooltip content={<ChartTooltipContent indicator='line' />} />
                                        <ChartLegend content={<ChartLegendContent />} />
                                        {data?.includePunishments && (
                                            <Area
                                                dataKey='punishmentsCount'
                                                type='monotone'
                                                fill='var(--color-punishmentsCount)'
                                                fillOpacity={0.28}
                                                stroke='var(--color-punishmentsCount)'
                                                strokeWidth={2}
                                            />
                                        )}
                                        {data?.includeActions && (
                                            <Area
                                                dataKey='actionsCount'
                                                type='monotone'
                                                fill='var(--color-actionsCount)'
                                                fillOpacity={0.18}
                                                stroke='var(--color-actionsCount)'
                                                strokeWidth={2}
                                            />
                                        )}
                                    </AreaChart>
                                </ChartContainer>
                            )}
                        </CardContent>
                    </Card>

                    <Card className='xl:col-span-4'>
                        <CardHeader>
                            <CardTitle>{t('statistics.moderation.byTypeTitle')}</CardTitle>
                            <CardDescription>{t('statistics.moderation.byTypeDesc')}</CardDescription>
                        </CardHeader>
                        <CardContent>
                            {!data || data.byType.length === 0 ? (
                                <Empty className='h-72 border'>
                                    <EmptyHeader>
                                        <EmptyMedia variant='icon'>
                                            <Gavel />
                                        </EmptyMedia>
                                        <EmptyTitle>{t('statistics.moderation.noDataTitle')}</EmptyTitle>
                                        <EmptyDescription>{t('statistics.moderation.noDataDesc')}</EmptyDescription>
                                    </EmptyHeader>
                                </Empty>
                            ) : (
                                <div className='flex flex-col gap-3'>
                                    {data.byType.map((item) => {
                                        const pct = totalPunishments > 0 ? (item.count / totalPunishments) * 100 : 0;
                                        return (
                                            <div key={item.punishmentType} className='flex flex-col gap-1.5'>
                                                <div className='flex items-center justify-between gap-2 text-xs'>
                                                    <Badge
                                                        variant='outline'
                                                        className={`font-mono text-[10px] ${getPunishmentTypeStyle(item.punishmentType)}`}
                                                    >
                                                        {item.punishmentType.replace(/_/g, ' ')}
                                                    </Badge>
                                                    <span className='font-medium tabular-nums'>
                                                        {item.count}{' '}
                                                        <span className='text-muted-foreground'>
                                                            ({pct.toFixed(1)}%)
                                                        </span>
                                                    </span>
                                                </div>
                                                <Progress value={pct} className='h-1.5' />
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </TabsContent>

                <TabsContent value='staff'>
                    <Card>
                        <CardHeader>
                            <CardTitle>{t('statistics.moderation.staffRankingTitle')}</CardTitle>
                            <CardDescription>{t('statistics.moderation.staffRankingDesc')}</CardDescription>
                        </CardHeader>
                        <CardContent>
                            {!data || data.topStaff.length === 0 ? (
                                <Empty className='h-64 border'>
                                    <EmptyHeader>
                                        <EmptyMedia variant='icon'>
                                            <ShieldCheck />
                                        </EmptyMedia>
                                        <EmptyTitle>{t('statistics.moderation.noDataTitle')}</EmptyTitle>
                                        <EmptyDescription>{t('statistics.moderation.noDataDesc')}</EmptyDescription>
                                    </EmptyHeader>
                                </Empty>
                            ) : (
                                <div className='overflow-x-auto rounded-lg border'>
                                    <Table>
                                        <TableHeader>
                                            <TableRow>
                                                <TableHead className='w-14'>#</TableHead>
                                                <TableHead>{t('statistics.moderation.colStaff')}</TableHead>
                                                <TableHead className='text-right'>
                                                    {t('statistics.moderation.colPunishments')}
                                                </TableHead>
                                                <TableHead className='text-right'>
                                                    {t('statistics.moderation.colPardons')}
                                                </TableHead>
                                                <TableHead className='text-right'>
                                                    {t('statistics.moderation.colActions')}
                                                </TableHead>
                                                <TableHead className='text-right'>
                                                    {t('statistics.moderation.colTotal')}
                                                </TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {data.topStaff.map((staff, idx) => {
                                                const total =
                                                    staff.punishmentsIssued +
                                                    staff.pardonsIssued +
                                                    staff.actionsLogged;
                                                return (
                                                    <TableRow key={staff.staff?.uuid || staff.staffName || idx}>
                                                        <TableCell className='font-mono text-xs text-muted-foreground'>
                                                            #{idx + 1}
                                                        </TableCell>
                                                        <TableCell>
                                                            <PlayerIdentity
                                                                username={staff.staff?.username || staff.staffName}
                                                                uuid={staff.staff?.uuid}
                                                                inspectable={Boolean(staff.staff?.uuid)}
                                                                copyable={Boolean(staff.staff?.uuid)}
                                                            />
                                                        </TableCell>
                                                        <TableCell className='text-right text-xs font-medium tabular-nums'>
                                                            {staff.punishmentsIssued}
                                                        </TableCell>
                                                        <TableCell className='text-right text-xs text-muted-foreground tabular-nums'>
                                                            {staff.pardonsIssued}
                                                        </TableCell>
                                                        <TableCell className='text-right text-xs text-muted-foreground tabular-nums'>
                                                            {staff.actionsLogged}
                                                        </TableCell>
                                                        <TableCell className='text-right'>
                                                            <Badge
                                                                variant='secondary'
                                                                className='font-mono text-xs tabular-nums'
                                                            >
                                                                {total}
                                                            </Badge>
                                                        </TableCell>
                                                    </TableRow>
                                                );
                                            })}
                                        </TableBody>
                                    </Table>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </TabsContent>
            </Tabs>
        </div>
    );
}
