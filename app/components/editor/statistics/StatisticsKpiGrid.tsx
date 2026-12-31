import { StatCard } from '@/components/editor/shared/StatCard';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { useTranslation } from '@/i18n/i18n';
import { formatPlaytimeSeconds } from '@/lib/player';
import type { PeriodKpiSummary } from '@/protocol/statistics';
import { Activity, Clock, Hourglass, TrendingDown, TrendingUp, UserPlus, Users, Zap } from 'lucide-react';

interface StatisticsKpiGridProps {
    current?: PeriodKpiSummary;
    previous?: PeriodKpiSummary;
    loading?: boolean;
}

function DeltaBadge({ current, previous }: { current: number; previous?: number }) {
    if (previous === undefined || previous === null) return null;
    if (previous === 0 && current === 0) return null;

    let pct: number;
    if (previous === 0) {
        pct = 100;
    } else {
        pct = ((current - previous) / previous) * 100;
    }

    const rounded = Math.round(pct);
    if (rounded === 0) return null;

    const isPositive = rounded > 0;
    return (
        <Badge
            variant='secondary'
            className={
                isPositive
                    ? 'gap-0.5 bg-emerald-500/10 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400'
                    : 'gap-0.5 bg-rose-500/10 text-[10px] font-semibold text-rose-600 dark:text-rose-400'
            }
        >
            {isPositive ? <TrendingUp className='size-2.5' /> : <TrendingDown className='size-2.5' />}
            {isPositive ? `+${rounded}%` : `${rounded}%`}
        </Badge>
    );
}

export function StatisticsKpiGrid({ current, previous, loading }: StatisticsKpiGridProps) {
    const { t } = useTranslation();

    if (loading && !current) {
        return (
            <div className='grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6'>
                {Array.from({ length: 6 }).map((_, idx) => (
                    <Skeleton key={idx} className='h-28 w-full rounded-xl' />
                ))}
            </div>
        );
    }

    const kpi = current ?? {
        peakOnline: 0,
        averageOnline: 0,
        uniquePlayers: 0,
        newPlayers: 0,
        totalSessions: 0,
        totalPlaytimeSeconds: 0,
        nonAfkPlaytimeSeconds: 0,
        averageSessionDurationSeconds: 0,
        averageSessionsPerPlayer: 0,
    };

    return (
        <div className='grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6'>
            <StatCard
                title={t('statistics.kpi.peakOnline')}
                value={kpi.peakOnline}
                icon={<Zap className='size-3.5 text-amber-500' />}
                badge={<DeltaBadge current={kpi.peakOnline} previous={previous?.peakOnline} />}
                description={previous ? t('statistics.kpi.vsPrevPeriod') : undefined}
            />
            <StatCard
                title={t('statistics.kpi.avgOnline')}
                value={kpi.averageOnline}
                precision={1}
                icon={<Activity className='size-3.5 text-sky-500' />}
                badge={<DeltaBadge current={kpi.averageOnline} previous={previous?.averageOnline} />}
                description={previous ? t('statistics.kpi.vsPrevPeriod') : undefined}
            />
            <StatCard
                title={t('statistics.kpi.uniquePlayers')}
                value={kpi.uniquePlayers}
                icon={<Users className='size-3.5 text-indigo-500' />}
                badge={<DeltaBadge current={kpi.uniquePlayers} previous={previous?.uniquePlayers} />}
                description={t('statistics.kpi.sessionsPerPlayer', {
                    count: kpi.averageSessionsPerPlayer.toFixed(1),
                })}
            />
            <StatCard
                title={t('statistics.kpi.newPlayers')}
                value={kpi.newPlayers}
                icon={<UserPlus className='size-3.5 text-emerald-500' />}
                badge={<DeltaBadge current={kpi.newPlayers} previous={previous?.newPlayers} />}
                description={previous ? t('statistics.kpi.vsPrevPeriod') : undefined}
            />
            <StatCard
                title={t('statistics.kpi.totalPlaytime')}
                value={kpi.totalPlaytimeSeconds}
                formatValue={(v) => formatPlaytimeSeconds(v)}
                icon={<Clock className='size-3.5 text-violet-500' />}
                badge={<DeltaBadge current={kpi.totalPlaytimeSeconds} previous={previous?.totalPlaytimeSeconds} />}
                description={t('statistics.kpi.playtimeDetails', {
                    count: kpi.totalSessions,
                    nonAfkPlaytime: formatPlaytimeSeconds(kpi.nonAfkPlaytimeSeconds),
                })}
            />
            <StatCard
                title={t('statistics.kpi.avgSession')}
                value={kpi.averageSessionDurationSeconds}
                formatValue={(v) => formatPlaytimeSeconds(v)}
                icon={<Hourglass className='size-3.5 text-rose-500' />}
                badge={
                    <DeltaBadge
                        current={kpi.averageSessionDurationSeconds}
                        previous={previous?.averageSessionDurationSeconds}
                    />
                }
                description={previous ? t('statistics.kpi.vsPrevPeriod') : undefined}
            />
        </div>
    );
}
