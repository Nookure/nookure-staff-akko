import { Activity, Cpu, Shield, Users } from 'lucide-react';
import { StatCard } from '@/components/editor/shared/StatCard';
import { Badge } from '@/components/ui/badge';
import { useTranslation } from '@/i18n/i18n';
import { useServerStore } from '@/store/server-store';
import { formatMegabytes } from '@/lib/memory';

export const DashboardStatsGrid = () => {
    const { t } = useTranslation();
    const players = useServerStore((state) => state.players);
    const telemetry = useServerStore((state) => state.telemetry);
    const serverBranding = useServerStore((state) => state.serverBranding);

    const staffPlayers = players.filter((p) => p.isStaff);
    const regularPlayersCount = players.length - staffPlayers.length;
    const staffModeCount = staffPlayers.filter((p) => p.staffMode).length;
    const vanishedCount = staffPlayers.filter((p) => p.vanished).length;
    const staffRatio = players.length > 0 ? Math.round((staffPlayers.length / players.length) * 100) : 0;

    const currentTps = telemetry.tps[0] ?? 20;
    const currentMspt = telemetry.mspt[0] ?? 0;
    const tpsPercent = Math.min(100, Math.round((currentTps / 20) * 100));

    const tpsBadge =
        currentTps >= 19.5 ? (
            <Badge
                variant='outline'
                className='border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
            >
                {t('stats.optimal')}
            </Badge>
        ) : currentTps >= 17 ? (
            <Badge variant='outline' className='border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300'>
                {t('stats.stable')}
            </Badge>
        ) : (
            <Badge variant='outline' className='border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-400'>
                {t('stats.degraded')}
            </Badge>
        );

    const memUsed = telemetry.memoryUsage[0] ?? 0;
    const memMax = telemetry.memoryUsage[1] ?? 0;
    const totalMb = telemetry.memoryUsage[3] ?? 0;
    const freeMb = telemetry.memoryUsage[4] ?? 0;

    const memPercent = memMax > 0 ? Math.min(100, Math.round((memUsed / memMax) * 100)) : 0;

    return (
        <div className='grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4'>
            <StatCard
                title={t('stats.totalPlayers')}
                value={players.length}
                icon={<Users className='size-4' aria-hidden='true' />}
                badge={
                    <Badge variant='secondary' className='text-[10px]'>
                        {t('stats.playersActive', { count: players.length })}
                    </Badge>
                }
                description={t('stats.staffCountDescription', {
                    staff: staffPlayers.length,
                    players: regularPlayersCount,
                })}
                footer={t('stats.realtimeConnections')}
            />

            <StatCard
                title={t('stats.tpsHealth')}
                value={currentTps}
                precision={1}
                suffix='TPS'
                icon={<Activity className='size-4' aria-hidden='true' />}
                badge={tpsBadge}
                progressValue={tpsPercent}
                footer={t('stats.msptFooter', { mspt: currentMspt.toFixed(1) })}
            />

            <StatCard
                title={t('stats.staffConnected')}
                value={staffPlayers.length}
                icon={<Shield className='size-4' aria-hidden='true' />}
                badge={
                    <Badge variant='outline' className='text-[10px] tabular-nums'>
                        {staffRatio}%
                    </Badge>
                }
                description={t('stats.staffDetails', {
                    staffMode: staffModeCount,
                    vanished: vanishedCount,
                })}
                footer={t('stats.staffRatio')}
            />

            <StatCard
                title={t('stats.memoryUsage')}
                value={memPercent}
                precision={0}
                suffix='%'
                icon={<Cpu className='size-4' aria-hidden='true' />}
                badge={
                    <Badge variant='outline' className='max-w-28 truncate text-[10px]'>
                        {telemetry.serverName || serverBranding.serverName}
                    </Badge>
                }
                progressValue={memPercent}
                description={
                    memMax > 0
                        ? t('stats.memoryRatio', {
                              used: formatMegabytes(memUsed),
                              max: formatMegabytes(memMax),
                          })
                        : t('stats.ramConsumption')
                }
                footer={t('stats.serverNode', {
                    name: telemetry.serverName || t('stats.staffInstance'),
                })}
            />
        </div>
    );
};
