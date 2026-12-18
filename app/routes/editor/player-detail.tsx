import { PlayerDetailView } from '@/components/editor/players/PlayerDetailView';
import { usePageTitle } from '@/hooks/use-page-title';
import { useTranslation } from '@/i18n/i18n';
import { isUuid } from '@/lib/player';
import { usePlayerStore } from '@/store/player-store';
import { useParams } from 'react-router';

const PlayerDetailPage = () => {
    const { t } = useTranslation();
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

    const playerDisplayName =
        summaryFromList?.username ||
        (!lookupIsUuid ? decoded : undefined) ||
        (decoded ? `${decoded.slice(0, 8)}...` : undefined);

    usePageTitle(t('header.players'), {
        subtitle: playerDisplayName,
        documentTitle: playerDisplayName ? `${playerDisplayName} · ${t('header.players')}` : t('header.players'),
    });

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
