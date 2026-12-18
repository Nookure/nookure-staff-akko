import * as React from 'react';
import { ShieldAlert } from 'lucide-react';
import type { DateTimeRange } from '@/components/editor/shared/DateRangePicker';
import { ModerationStatisticsView } from '@/components/editor/statistics/ModerationStatisticsView';
import {
    StatisticsFilterBar,
    resolveStatisticsWindow,
    type StatisticsRangePreset,
} from '@/components/editor/statistics/StatisticsFilterBar';
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty';
import { useDaiana } from '@/hooks/daiana';
import { usePageTitle } from '@/hooks/use-page-title';
import { useTranslation } from '@/i18n/i18n';
import { downloadCsv, downloadJson } from '@/lib/export';
import { canSeeStats } from '@/lib/player';
import { ModerationStatisticsQueryRequest, ModerationStatisticsQueryResponse } from '@/protocol/statistics';
import { useUserStore } from '@/store/user-store';

export default function StatisticsModerationPage() {
    const { t } = useTranslation();
    usePageTitle(t('header.statsModeration'));
    const { serverApi, isAuthenticated } = useDaiana();
    const hasPermission = useUserStore((s) => s.hasPermission);

    const [preset, setPreset] = React.useState<StatisticsRangePreset>('30d');
    const [customRange, setCustomRange] = React.useState<DateTimeRange>({});
    const [refreshKey, setRefreshKey] = React.useState(0);

    const [loading, setLoading] = React.useState(false);
    const [data, setData] = React.useState<ModerationStatisticsQueryResponse | undefined>(undefined);

    const window = React.useMemo(() => resolveStatisticsWindow(preset, customRange), [preset, customRange]);

    React.useEffect(() => {
        if (!serverApi || !isAuthenticated || !canSeeStats(hasPermission)) return;
        let cancelled = false;
        setLoading(true);

        const request = ModerationStatisticsQueryRequest.create({
            fromTimestamp: window.fromTimestamp,
            toTimestamp: window.toTimestamp,
            topStaffLimit: 25,
        });

        serverApi
            .sendRequest(request, ModerationStatisticsQueryRequest, ModerationStatisticsQueryResponse)
            .then((res) => {
                if (!cancelled) setData(res);
            })
            .catch((err) => {
                if (!cancelled) console.error('Failed to query ModerationStatisticsQueryRequest:', err);
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });

        return () => {
            cancelled = true;
        };
    }, [serverApi, isAuthenticated, hasPermission, window, refreshKey]);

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
        if (!data) return;
        const rankedStaff = data.topStaff
            .filter((s) => s.punishmentsIssued + s.pardonsIssued > 0)
            .sort((a, b) => b.punishmentsIssued + b.pardonsIssued - (a.punishmentsIssued + a.pardonsIssued));
        downloadCsv(
            rankedStaff.map((s, idx) => ({
                rank: idx + 1,
                staffName: s.staff?.username || s.staffName,
                uuid: s.staff?.uuid ?? '',
                punishmentsIssued: s.punishmentsIssued,
                pardonsIssued: s.pardonsIssued,
                total: s.punishmentsIssued + s.pardonsIssued,
            })),
            `moderation-staff-stats-${preset}`
        );
    };

    const handleExportJson = () => {
        if (!data) return;
        downloadJson(data, `moderation-stats-${preset}`);
    };

    return (
        <div className='flex flex-1 flex-col gap-5 p-4 lg:p-6'>
            <div className='flex flex-col gap-3'>
                <div className='flex flex-col gap-1'>
                    <h2 className='font-heading text-xl font-semibold tracking-tight'>
                        {t('statistics.moderation.title')}
                    </h2>
                    <p className='text-sm text-muted-foreground'>{t('statistics.moderation.description')}</p>
                </div>

                <StatisticsFilterBar
                    preset={preset}
                    onPresetChange={setPreset}
                    customRange={customRange}
                    onCustomRangeChange={setCustomRange}
                    showAllOption
                    loading={loading}
                    onRefresh={() => setRefreshKey((k) => k + 1)}
                    onExportCsv={handleExportCsv}
                    onExportJson={handleExportJson}
                />
            </div>

            <ModerationStatisticsView data={data} loading={loading} />
        </div>
    );
}
