import { PlayersExplorer } from '@/components/editor/players/PlayersExplorer';

const Players = () => {
    return (
        <div className='flex flex-1 flex-col gap-4 p-4 lg:p-6'>
            <PlayersExplorer />
        </div>
    );
};

export default Players;
