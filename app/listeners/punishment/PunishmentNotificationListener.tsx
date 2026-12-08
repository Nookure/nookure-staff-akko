import { toast } from '@/components/ui/toast';
import { useTrustedPacketListener } from '@/hooks/daiana';
import { useTranslation } from '@/i18n/i18n';
import { PunishmentNotification, PunishmentNotificationType } from '@/protocol/punishment';
import { usePunishmentStore } from '@/store/punishment-store';

export const PunishmentNotificationListener = () => {
    const { t } = useTranslation();
    const upsertPunishment = usePunishmentStore((state) => state.upsertPunishment);

    useTrustedPacketListener(PunishmentNotification, (packet) => {
        if (!packet.punishment) {
            return;
        }
        const p = packet.punishment;
        upsertPunishment(p);

        const targetName = p.target?.username || p.targetIp || t('common.unknown');

        switch (packet.type) {
            case PunishmentNotificationType.PUNISHMENT_CREATED:
                toast.add({
                    type: 'info',
                    title: `#${p.id} · ${targetName}`,
                    description: p.reason,
                });
                break;
            case PunishmentNotificationType.PUNISHMENT_PARDONED:
                toast.add({
                    type: 'success',
                    title: `${t('punishments.statusPardoned')} #${p.id}`,
                    description: targetName,
                });
                break;
            case PunishmentNotificationType.EVIDENCE_ADDED:
                toast.add({
                    type: 'success',
                    title: t('punishments.evidence.title'),
                    description: `#${p.id} · ${targetName}`,
                });
                break;
            case PunishmentNotificationType.DEADLINE_EXPIRED:
                toast.add({
                    type: 'warning',
                    title: t('punishments.evidence.deadlineExpired'),
                    description: `#${p.id} · ${targetName}`,
                });
                break;
        }
    });

    return null;
};
