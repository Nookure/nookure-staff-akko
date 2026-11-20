import { ActionsWidget } from '@/components/editor/actions/ActionsWidget';
import { DashboardStatsGrid } from '@/components/editor/dashboard/DashboardStatsGrid';
import { OnlinePlayersWidget } from '@/components/editor/dashboard/OnlinePlayersWidget';
import type { StatsTimeRange } from '@/components/editor/shared/TimeRangeSelector';
import { PlayerStatistics } from '@/components/editor/statistics/PlayerStatistics';
import type { ActionEntry } from '@/protocol/action';
import type { PunishmentEntry } from '@/protocol/punishment';
import type { PlayerInfo } from '@/protocol/server';
import { useCallback, useState } from 'react';

const Dashboard = () => {
    const [statsRange, setStatsRange] = useState<StatsTimeRange>('today');

    return (
        <div className='flex flex-1 flex-col gap-4 p-4 lg:p-6'>
            <DashboardStatsGrid />

            <div className='grid grid-cols-1 gap-4 xl:grid-cols-12'>
                <div className='xl:col-span-7'>
                    <PlayerStatistics range={statsRange} onRangeChange={setStatsRange} />
                </div>
                <div className='xl:col-span-5'>
                    <OnlinePlayersWidget onInspectPlayer={() => {}} onSanctionPlayer={() => {}} />
                </div>
            </div>

            <div className='grid grid-cols-1 gap-4 xl:grid-cols-12'>
                <div className='xl:col-span-5'>
                    <ActionsWidget onSelectAction={() => {}} />
                </div>
                <div className='xl:col-span-7'>
                    <div className='h-full w-full rounded-2xl border'>{/* Punishments Widget */}</div>
                </div>
            </div>
        </div>
    );
};

export default Dashboard;
