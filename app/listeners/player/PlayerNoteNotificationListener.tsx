import { useTrustedPacketListener } from '@/hooks/daiana';
import { PlayerNoteNotification } from '@/protocol/player';
import { usePlayerStore } from '@/store/player-store';

export const PlayerNoteNotificationListener = () => {
    const applyNoteNotification = usePlayerStore((state) => state.applyNoteNotification);

    useTrustedPacketListener(PlayerNoteNotification, (notification) => {
        applyNoteNotification(notification);
    });

    return null;
};
