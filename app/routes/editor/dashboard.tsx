import { ActionsWidget } from '@/components/editor/actions/ActionsWidget';
import { DashboardStatsGrid } from '@/components/editor/dashboard/DashboardStatsGrid';
import { OnlinePlayersWidget } from '@/components/editor/dashboard/OnlinePlayersWidget';
import { PlayerInspectDialog } from '@/components/editor/dashboard/PlayerInspectDialog';
import { CreatePunishmentModal } from '@/components/editor/punishments/CreatePunishmentModal';
import { PunishmentsWidget } from '@/components/editor/punishments/PunishmentsWidget';
import type { StatsTimeRange } from '@/components/editor/shared/TimeRangeSelector';
import { PlayerStatistics } from '@/components/editor/statistics/PlayerStatistics';
import type { PlayerInfo } from '@/protocol/server';
import { useState } from 'react';

const Dashboard = () => {
    const [statsRange, setStatsRange] = useState<StatsTimeRange>('today');
    const [inspectedPlayer, setInspectedPlayer] = useState<PlayerInfo | null>(null);
    const [sanctionTarget, setSanctionTarget] = useState<string>('');
    const [createPunishmentOpen, setCreatePunishmentOpen] = useState(false);

    const handleSanctionPlayer = (username: string) => {
        setSanctionTarget(username);
        setCreatePunishmentOpen(true);
    };

    return (
        <div className='flex flex-1 flex-col gap-4 p-4 lg:p-6'>
            <DashboardStatsGrid />

            <div className='grid grid-cols-1 gap-4 xl:grid-cols-12'>
                <div className='xl:col-span-7'>
                    <PlayerStatistics range={statsRange} onRangeChange={setStatsRange} />
                </div>
                <div className='xl:col-span-5'>
                    <OnlinePlayersWidget
                        onInspectPlayer={setInspectedPlayer}
                        onSanctionPlayer={handleSanctionPlayer}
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

            <PlayerInspectDialog
                player={inspectedPlayer}
                onClose={() => setInspectedPlayer(null)}
                onSanctionPlayer={handleSanctionPlayer}
            />

            <CreatePunishmentModal
                open={createPunishmentOpen}
                onOpenChange={setCreatePunishmentOpen}
                initialTarget={sanctionTarget}
            />
        </div>
    );
};

export default Dashboard;
