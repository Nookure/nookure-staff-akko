import * as React from 'react';
import { ShieldAlert } from 'lucide-react';
import type { DateTimeRange } from '@/components/editor/shared/DateRangePicker';
import { SessionsExplorer } from '@/components/editor/statistics/SessionsExplorer';
import {
    StatisticsFilterBar,
    resolveStatisticsWindow,
    type StatisticsRangePreset,
} from '@/components/editor/statistics/StatisticsFilterBar';
import { TopPlayersLeaderboard } from '@/components/editor/statistics/TopPlayersLeaderboard';
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { usePageTitle } from '@/hooks/use-page-title';
import { useTranslation } from '@/i18n/i18n';
import { downloadCsv, downloadJson } from '@/lib/export';
import { canSeeStats } from '@/lib/player';
import type { PlayerSessionEntry, TopPlayerEntry } from '@/protocol/statistics';
import { useUserStore } from '@/store/user-store';

export default function StatisticsPlayersPage() {
    const { t } = useTranslation();
    usePageTitle(t('header.statsActivePlayers'));
    const hasPermission = useUserStore((s) => s.hasPermission);

    const [preset, setPreset] = React.useState<StatisticsRangePreset>('30d');
    const [customRange, setCustomRange] = React.useState<DateTimeRange>({});
    const [activeTab, setActiveTab] = React.useState<'ranking' | 'sessions'>('ranking');
    const [refreshKey, setRefreshKey] = React.useState(0);

    const [lastTopPlayers, setLastTopPlayers] = React.useState<TopPlayerEntry[]>([]);
    const [lastSessions, setLastSessions] = React.useState<PlayerSessionEntry[]>([]);

    const window = React.useMemo(() => resolveStatisticsWindow(preset, customRange), [preset, customRange]);

    if (!canSeeStats(hasPermission)) {
        return (
            <div className='flex flex-1 flex-col p-4 lg:p-6'>
                <Empty className='h-80 border'>
                    <EmptyHeader>
                        <EmptyMedia variant='icon'>
                            <ShieldAlert />
                        </EmptyMedia>
                        <EmptyTitle>{t('statistics.noPermissionTitle')}</EmptyTitle>
                        <EmptyDescription>{t('statistics.noPermissionDesc')}</EmptyDescription>
                    </EmptyHeader>
                </Empty>
            </div>
        );
    }

    const handleExportCsv = () => {
        if (activeTab === 'ranking') {
            downloadCsv(
                lastTopPlayers.map((p, idx) => ({
                    rank: idx + 1,
                    username: p.player?.username ?? '',
                    uuid: p.player?.uuid ?? '',
                    totalPlaytimeSeconds: p.totalPlaytimeSeconds,
                    nonAfkPlaytimeSeconds: p.nonAfkPlaytimeSeconds,
                    sessionCount: p.sessionCount,
                    averageSessionSeconds: Math.round(p.averageSessionSeconds),
                    longestSessionSeconds: p.longestSessionSeconds,
                    online: p.online,
                })),
                `top-active-players-${preset}`
            );
        } else {
            downloadCsv(
                lastSessions.map((s) => ({
                    id: s.id,
                    username: s.player?.username ?? '',
                    uuid: s.player?.uuid ?? '',
                    startedAt: new Date(s.startedAt).toISOString(),
                    endedAt: new Date(s.endedAt).toISOString(),
                    durationSeconds: s.durationSeconds,
                    nonAfkDurationSeconds: s.nonAfkDurationSeconds,
                })),
                `player-sessions-${preset}`
            );
        }
    };

    const handleExportJson = () => {
        if (activeTab === 'ranking') {
            downloadJson(lastTopPlayers, `top-active-players-${preset}`);
        } else {
            downloadJson(lastSessions, `player-sessions-${preset}`);
        }
    };

    return (
        <div className='flex flex-1 flex-col gap-5 p-4 lg:p-6'>
            <div className='flex flex-col gap-3'>
                <div className='flex flex-col gap-1'>
                    <h2 className='font-heading text-xl font-semibold tracking-tight'>
                        {t('statistics.topPlayers.title')}
                    </h2>
                    <p className='text-sm text-muted-foreground'>{t('statistics.topPlayers.description')}</p>
                </div>

                <StatisticsFilterBar
                    preset={preset}
                    onPresetChange={setPreset}
                    customRange={customRange}
                    onCustomRangeChange={setCustomRange}
                    showAllOption
                    onRefresh={() => setRefreshKey((k) => k + 1)}
                    onExportCsv={handleExportCsv}
                    onExportJson={handleExportJson}
                />
            </div>

            <Tabs
                value={activeTab}
                onValueChange={(v) => setActiveTab(v as 'ranking' | 'sessions')}
                className='flex flex-col gap-4'
            >
                <TabsList className='w-fit'>
                    <TabsTrigger value='ranking' className='text-xs'>
                        {t('statistics.topPlayers.tabRanking')}
                    </TabsTrigger>
                    <TabsTrigger value='sessions' className='text-xs'>
                        {t('statistics.topPlayers.tabSessions')}
                    </TabsTrigger>
                </TabsList>

                <TabsContent value='ranking'>
                    <TopPlayersLeaderboard
                        fromTimestamp={window.fromTimestamp}
                        toTimestamp={window.toTimestamp}
                        refreshKey={refreshKey}
                        onDataLoaded={setLastTopPlayers}
                    />
                </TabsContent>

                <TabsContent value='sessions'>
                    <SessionsExplorer
                        fromTimestamp={window.fromTimestamp}
                        toTimestamp={window.toTimestamp}
                        refreshKey={refreshKey}
                        onDataLoaded={setLastSessions}
                    />
                </TabsContent>
            </Tabs>
        </div>
    );
}
