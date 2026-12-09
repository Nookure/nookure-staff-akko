import { toast } from '@/components/ui/toast';
import { useTrustedPacketListener } from '@/hooks/daiana';
import { useTranslation } from '@/i18n/i18n';
import { PunishmentNotification, PunishmentNotificationType, PunishmentType } from '@/protocol/punishment';
import { usePunishmentStore } from '@/store/punishment-store';

export const PunishmentNotificationListener = () => {
    const { t } = useTranslation();
    const upsertPunishment = usePunishmentStore((state) => state.upsertPunishment);

    const getPunishmentTypeLabel = (type: PunishmentType) => {
        switch (type) {
            case PunishmentType.BAN:
                return t('punishments.types.ban');
            case PunishmentType.TEMP_BAN:
                return t('punishments.types.tempBan');
            case PunishmentType.MUTE:
                return t('punishments.types.mute');
            case PunishmentType.TEMP_MUTE:
                return t('punishments.types.tempMute');
            case PunishmentType.WARN:
                return t('punishments.types.warn');
            case PunishmentType.KICK:
                return t('punishments.types.kick');
            case PunishmentType.IP_BAN:
                return t('punishments.types.ipBan');
            case PunishmentType.IP_MUTE:
                return t('punishments.types.ipMute');
            default:
                return t('punishments.types.unknown');
        }
    };

    useTrustedPacketListener(PunishmentNotification, (packet) => {
        if (!packet.punishment) {
            return;
        }
        const p = packet.punishment;
        upsertPunishment(p);

        const targetName = p.target?.username || p.targetIp || t('common.unknown');
        const staffName = p.punisher?.username || p.punisherName || t('common.system');
        const typeLabel = getPunishmentTypeLabel(p.type);

        switch (packet.type) {
            case PunishmentNotificationType.PUNISHMENT_CREATED:
                toast.add({
                    type: 'info',
                    title: `${typeLabel} · ${targetName}`,
                    description: `${p.reason} — ${staffName}`,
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
