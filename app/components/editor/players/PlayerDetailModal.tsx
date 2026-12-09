import { PlayerDetailView } from '@/components/editor/players/PlayerDetailView';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { useTranslation } from '@/i18n/i18n';
import type { OfflinePlayerSummary } from '@/protocol/player';

interface PlayerDetailModalProps {
    playerUuid?: string | null;
    playerName?: string | null;
    initialSummary?: OfflinePlayerSummary | null;
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onSelectPlayer?: (player: { uuid?: string | null; username?: string | null }) => void;
}

export const PlayerDetailModal = ({
    playerUuid,
    playerName,
    initialSummary,
    open,
    onOpenChange,
    onSelectPlayer,
}: PlayerDetailModalProps) => {
    const { t } = useTranslation();

    const hasTarget = Boolean(playerUuid || playerName || initialSummary);
    if (!hasTarget) return null;

    const titleName = initialSummary?.username || playerName || playerUuid || t('common.unknown');

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className='max-h-[90vh] max-w-4xl overflow-y-auto p-5 sm:max-w-4xl'>
                <DialogTitle className='sr-only'>
                    {t('playerProfile.title')} — {titleName}
                </DialogTitle>
                <PlayerDetailView
                    playerUuid={playerUuid}
                    playerName={playerName}
                    initialSummary={initialSummary}
                    variant='modal'
                    onCloseModal={() => onOpenChange(false)}
                    onSelectPlayer={onSelectPlayer}
                />
            </DialogContent>
        </Dialog>
    );
};
