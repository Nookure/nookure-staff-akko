import { useTrustedPacketListener } from '@/hooks/daiana';
import { SyncPunishmentTemplates } from '@/protocol/punishment';
import { usePunishmentStore } from '@/store/punishment-store';

export const PunishmentTemplatesSyncListener = () => {
    const setPunishmentTemplates = usePunishmentStore((state) => state.setPunishmentTemplates);

    useTrustedPacketListener(SyncPunishmentTemplates, (packet) => {
        setPunishmentTemplates(packet.templates);
    });

    return null;
};
