import { ActionsWidget } from '@/components/editor/actions/ActionsWidget';
import { DashboardStatsGrid } from '@/components/editor/dashboard/DashboardStatsGrid';
import { OnlinePlayersWidget } from '@/components/editor/dashboard/OnlinePlayersWidget';
import { PunishmentsWidget } from '@/components/editor/punishments/PunishmentsWidget';
import type { StatsTimeRange } from '@/components/editor/shared/TimeRangeSelector';
import { PlayerStatistics } from '@/components/editor/statistics/PlayerStatistics';
import { usePageTitle } from '@/hooks/use-page-title';
import { useTranslation } from '@/i18n/i18n';
import { useGlobalModalsStore } from '@/store/player-inspect-store';
import { useState } from 'react';

const Dashboard = () => {
    const { t } = useTranslation();
    usePageTitle(t('header.dashboard'));

    const [statsRange, setStatsRange] = useState<StatsTimeRange>('today');
    const inspectPlayer = useGlobalModalsStore((state) => state.inspectPlayer);
    const openCreatePunishment = useGlobalModalsStore((state) => state.openCreatePunishment);

    return (
        <div className='flex flex-1 flex-col gap-4 p-4 lg:p-6'>
            <DashboardStatsGrid />

            <div className='grid grid-cols-1 gap-4 xl:grid-cols-12'>
                <div className='xl:col-span-7'>
                    <PlayerStatistics range={statsRange} onRangeChange={setStatsRange} />
                </div>
                <div className='xl:col-span-5'>
                    <OnlinePlayersWidget
                        onInspectPlayer={(player) => inspectPlayer(player)}
                        onSanctionPlayer={(username) => openCreatePunishment({ target: username })}
                    />
                </div>
            </div>

            <div className='grid grid-cols-1 gap-4 xl:grid-cols-12'>
                <div className='xl:col-span-5'>
                    <ActionsWidget />
                </div>
                <div className='xl:col-span-7'>
                    <PunishmentsWidget />
                </div>
            </div>
        </div>
    );
};

export default Dashboard;
