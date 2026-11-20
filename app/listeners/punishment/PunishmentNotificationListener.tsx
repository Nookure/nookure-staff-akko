import { useTrustedPacketListener } from '@/hooks/daiana';
import { PunishmentNotification } from '@/protocol/punishment';
import { usePunishmentStore } from '@/store/punishment-store';

export const PunishmentNotificationListener = () => {
    const upsertPunishment = usePunishmentStore((state) => state.upsertPunishment);

    useTrustedPacketListener(PunishmentNotification, (packet) => {
        if (!packet.punishment) {
            return;
        }
        upsertPunishment(packet.punishment);
    });

    return null;
};
