import { PlayerStatistics } from '@/components/editor/statistics/PlayerStatistics';

const Dashboard = () => {
    return (
        <div className='flex flex-1 flex-col'>
            <div className='m-4 flex flex-row items-center justify-between gap-4'>
                <div className='w-full'>
                    <PlayerStatistics />
                </div>
                <div className='w-full'>dasds</div>
                <div className='w-full'>dasdas</div>
            </div>
        </div>
    );
};

export default Dashboard;
