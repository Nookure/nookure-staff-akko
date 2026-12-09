import { PlayerDetailView } from '@/components/editor/players/PlayerDetailView';
import { isUuid } from '@/lib/player';
import { usePlayerStore } from '@/store/player-store';
import { useParams } from 'react-router';

const PlayerDetailPage = () => {
    const { playerId } = useParams();
    const decoded = playerId ? decodeURIComponent(playerId) : '';
    const lookupIsUuid = isUuid(decoded);

    const summaryFromList = usePlayerStore((state) =>
        state.players.find((p) =>
            lookupIsUuid
                ? p.uuid.toLowerCase() === decoded.toLowerCase()
                : p.username.toLowerCase() === decoded.toLowerCase()
        )
    );

    return (
        <div className='flex flex-1 flex-col gap-4 p-4 lg:p-6'>
            <PlayerDetailView
                playerUuid={lookupIsUuid ? decoded : summaryFromList?.uuid}
                playerName={!lookupIsUuid ? decoded : summaryFromList?.username}
                initialSummary={summaryFromList ?? null}
                variant='page'
            />
        </div>
    );
};

export default PlayerDetailPage;
