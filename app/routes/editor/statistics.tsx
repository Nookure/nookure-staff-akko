import * as React from 'react';
import { ShieldAlert } from 'lucide-react';
import type { DateTimeRange } from '@/components/editor/shared/DateRangePicker';
import { ActivityHeatmap } from '@/components/editor/statistics/ActivityHeatmap';
import { AdvancedActivityView } from '@/components/editor/statistics/AdvancedActivityView';
import { SessionDurationChart } from '@/components/editor/statistics/SessionDurationChart';
import {
    StatisticsFilterBar,
    resolveStatisticsWindow,
    type StatisticsRangePreset,
} from '@/components/editor/statistics/StatisticsFilterBar';
import { StatisticsKpiGrid } from '@/components/editor/statistics/StatisticsKpiGrid';
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useDaiana } from '@/hooks/daiana';
import { useTranslation } from '@/i18n/i18n';
import { downloadCsv, downloadJson } from '@/lib/export';
import { canSeeStats } from '@/lib/player';
import {
    ActivityInsightsQueryRequest,
    ActivityInsightsQueryResponse,
    DailyStatisticsQueryRequest,
    DailyStatisticsQueryResponse,
    OnlineSnapshotQueryRequest,
    OnlineSnapshotQueryResponse,
    type DailyStatisticsEntry,
    type OnlineSnapshotEntry,
} from '@/protocol/statistics';
import { useUserStore } from '@/store/user-store';

export default function StatisticsActivityPage() {
    const { t } = useTranslation();
    const { serverApi, isAuthenticated } = useDaiana();
    const hasPermission = useUserStore((s) => s.hasPermission);

    const [preset, setPreset] = React.useState<StatisticsRangePreset>('7d');
    const [customRange, setCustomRange] = React.useState<DateTimeRange>({});
    const [selectedServer, setSelectedServer] = React.useState<string>('');
    const [refreshKey, setRefreshKey] = React.useState(0);

    const [loading, setLoading] = React.useState(false);
    const [insights, setInsights] = React.useState<ActivityInsightsQueryResponse | undefined>(undefined);
    const [snapshots, setSnapshots] = React.useState<OnlineSnapshotEntry[]>([]);
    const [dailyEntries, setDailyEntries] = React.useState<DailyStatisticsEntry[]>([]);

    const timezone = React.useMemo(() => {
        try {
            return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
        } catch {
            return 'UTC';
        }
    }, []);

    const window = React.useMemo(() => resolveStatisticsWindow(preset, customRange), [preset, customRange]);
    const useSnapshots = window.durationHours <= 48;

    React.useEffect(() => {
        if (!serverApi || !isAuthenticated || !canSeeStats(hasPermission)) return;
        let cancelled = false;
        setLoading(true);

        const insightsReq = ActivityInsightsQueryRequest.create({
            serverName: selectedServer || undefined,
            fromTimestamp: window.fromTimestamp,
            toTimestamp: window.toTimestamp,
            timezone,
        });

        const seriesPromise = useSnapshots
            ? serverApi
                  .sendRequest(
                      OnlineSnapshotQueryRequest.create({
                          serverName: selectedServer || undefined,
                          fromTimestamp: window.fromTimestamp,
                          toTimestamp: window.toTimestamp,
                          limit: 2000,
                      }),
                      OnlineSnapshotQueryRequest,
                      OnlineSnapshotQueryResponse
                  )
                  .then((res) => {
                      if (!cancelled) {
                          setSnapshots(res.snapshots);
                          setDailyEntries([]);
                      }
                  })
            : serverApi
                  .sendRequest(
                      DailyStatisticsQueryRequest.create({
                          serverName: selectedServer || undefined,
                          fromDate: window.fromDate,
                          toDate: window.toDate,
                          page: 1,
                          pageSize: 100,
                      }),
                      DailyStatisticsQueryRequest,
                      DailyStatisticsQueryResponse
                  )
                  .then((res) => {
                      if (!cancelled) {
                          setDailyEntries(res.entries);
                          setSnapshots([]);
                      }
                  });

        const insightsPromise = serverApi
            .sendRequest(insightsReq, ActivityInsightsQueryRequest, ActivityInsightsQueryResponse)
            .then((res) => {
                if (!cancelled) setInsights(res);
            });

        Promise.allSettled([insightsPromise, seriesPromise])
            .catch((err) => {
                if (!cancelled) console.error('Failed to load activity statistics:', err);
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });

        return () => {
            cancelled = true;
        };
    }, [serverApi, isAuthenticated, hasPermission, selectedServer, window, timezone, useSnapshots, refreshKey]);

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
        if (useSnapshots) {
            downloadCsv(
                snapshots.map((s) => ({
                    recordedAt: new Date(s.recordedAt).toISOString(),
                    server: s.serverName || 'PROXY',
                    onlineCount: s.onlineCount,
                })),
                `activity-snapshots-${preset}`
            );
        } else {
            downloadCsv(
                dailyEntries.map((e) => ({
                    dayDate: e.dayDate,
                    server: e.serverName || 'PROXY',
                    peakPlayers: e.peakPlayers,
                    averagePlayers: Number(e.averagePlayers.toFixed(2)),
                    uniquePlayers: e.uniquePlayers,
                    newPlayers: e.newPlayers,
                    totalSessions: e.totalSessions,
                    avgSessionSeconds: Math.round(e.averageSessionDuration),
                })),
                `activity-daily-${preset}`
            );
        }
    };

    const handleExportJson = () => {
        downloadJson(
            {
                range: preset,
                server: selectedServer || 'PROXY',
                timezone,
                insights,
                snapshots: useSnapshots ? snapshots : undefined,
                dailyEntries: useSnapshots ? undefined : dailyEntries,
            },
            `activity-statistics-${preset}`
        );
    };

    return (
        <div className='flex flex-1 flex-col gap-5 p-4 lg:p-6'>
            <div className='flex flex-col gap-3'>
                <div className='flex flex-col gap-1'>
                    <h2 className='font-heading text-xl font-semibold tracking-tight'>
                        {t('statistics.activity.title')}
                    </h2>
                    <p className='text-sm text-muted-foreground'>{t('statistics.activity.description')}</p>
                </div>

                <StatisticsFilterBar
                    preset={preset}
                    onPresetChange={setPreset}
                    customRange={customRange}
                    onCustomRangeChange={setCustomRange}
                    availableServers={insights?.availableServers ?? []}
                    selectedServer={selectedServer}
                    onServerChange={setSelectedServer}
                    loading={loading}
                    onRefresh={() => setRefreshKey((k) => k + 1)}
                    onExportCsv={handleExportCsv}
                    onExportJson={handleExportJson}
                />
            </div>

            <StatisticsKpiGrid
                current={insights?.currentPeriod}
                previous={insights?.previousPeriod}
                loading={loading}
            />

            <Tabs defaultValue='overview' className='flex flex-col gap-4'>
                <TabsList className='w-fit'>
                    <TabsTrigger value='overview' className='text-xs'>
                        {t('statistics.activity.tabOverview')}
                    </TabsTrigger>
                    <TabsTrigger value='heatmap' className='text-xs'>
                        {t('statistics.activity.tabHeatmap')}
                    </TabsTrigger>
                </TabsList>

                <TabsContent value='overview'>
                    <AdvancedActivityView
                        useSnapshots={useSnapshots}
                        snapshots={snapshots}
                        dailyEntries={dailyEntries}
                        loading={loading}
                    />
                </TabsContent>

                <TabsContent value='heatmap' className='grid grid-cols-1 gap-4 xl:grid-cols-12'>
                    <div className='xl:col-span-7'>
                        <ActivityHeatmap
                            cells={insights?.heatmap ?? []}
                            timezone={timezone}
                            loading={loading}
                        />
                    </div>
                    <div className='xl:col-span-5'>
                        <SessionDurationChart
                            buckets={insights?.sessionDurationBuckets ?? []}
                            loading={loading}
                        />
                    </div>
                </TabsContent>
            </Tabs>
        </div>
    );
}
