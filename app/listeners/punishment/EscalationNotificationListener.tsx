import { toast } from '@/components/ui/toast';
import { useDaiana, useTrustedPacketListener } from '@/hooks/daiana';
import { useTranslation } from '@/i18n/i18n';
import { canViewEscalations, formatEscalationDuration } from '@/lib/escalation';
import {
    EscalationNotification,
    EscalationNotificationType,
    EscalationStatus,
    PendingEscalationQueryRequest,
    PendingEscalationQueryResponse,
    PunishmentType,
} from '@/protocol/punishment';
import { useEscalationStore } from '@/store/escalation-store';
import { useUserStore } from '@/store/user-store';
import { useEffect } from 'react';

export const EscalationNotificationListener = () => {
    const { t } = useTranslation();
    const { isAuthenticated, serverApi } = useDaiana();
    const hasPermission = useUserStore((state) => state.hasPermission);
    const userPermissions = useUserStore((state) => state.user.permissions);

    const setPendingEscalations = useEscalationStore((state) => state.setPendingEscalations);
    const upsertPendingEscalation = useEscalationStore((state) => state.upsertPendingEscalation);
    const removePendingEscalation = useEscalationStore((state) => state.removePendingEscalation);
    const openReview = useEscalationStore((state) => state.openReview);
    const setLoading = useEscalationStore((state) => state.setLoading);
    const reset = useEscalationStore((state) => state.reset);

    void userPermissions;
    const allowView = canViewEscalations(hasPermission);

    const getSanctionTypeLabel = (type: PunishmentType) => {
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

    // Initial query after AuthComplete (and whenever permissions grant view access)
    useEffect(() => {
        if (!isAuthenticated || !serverApi || !allowView) {
            reset();
            return;
        }

        let cancelled = false;
        setLoading(true);

        const request = PendingEscalationQueryRequest.create({
            status: EscalationStatus.ESCALATION_STATUS_PENDING,
            page: 0,
            pageSize: 50,
        });

        serverApi
            .sendRequest(request, PendingEscalationQueryRequest, PendingEscalationQueryResponse)
            .then((res) => {
                if (cancelled) return;
                setPendingEscalations(res.escalations, res.pagination?.totalElements ?? res.escalations.length);
            })
            .catch((err) => {
                if (!cancelled) console.error('Failed to load pending escalations:', err);
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });

        return () => {
            cancelled = true;
        };
    }, [allowView, isAuthenticated, reset, serverApi, setLoading, setPendingEscalations]);

    // Real-time broadcast 0x29 EscalationNotification
    useTrustedPacketListener(EscalationNotification, (packet) => {
        if (!allowView || !packet.escalation) return;
        const esc = packet.escalation;
        const targetName = esc.target?.username || t('common.unknown');
        const sanctionLabel = getSanctionTypeLabel(esc.sanctionType);
        const duration = formatEscalationDuration(esc.durationSeconds);
        const sanctionText = duration ? `${sanctionLabel} (${duration})` : sanctionLabel;

        switch (packet.type) {
            case EscalationNotificationType.ESCALATION_CREATED:
                upsertPendingEscalation(esc);
                if (esc.readyForApproval) {
                    toast.add({
                        type: 'warning',
                        title: t('escalations.toast.readyTitle', { target: targetName }),
                        description: t('escalations.toast.readyDesc', {
                            sanction: sanctionText,
                            warns: esc.warnCount,
                            category: esc.category,
                        }),
                        actionProps: {
                            children: t('escalations.reviewAction'),
                            onClick: () => openReview(esc.id),
                        },
                    });
                }
                break;

            case EscalationNotificationType.ESCALATION_READY:
                upsertPendingEscalation(esc);
                toast.add({
                    type: 'warning',
                    title: t('escalations.toast.readyTitle', { target: targetName }),
                    description: t('escalations.toast.readyDesc', {
                        sanction: sanctionText,
                        warns: esc.warnCount,
                        category: esc.category,
                    }),
                    actionProps: {
                        children: t('escalations.reviewAction'),
                        onClick: () => openReview(esc.id),
                    },
                });
                break;

            case EscalationNotificationType.ESCALATION_APPROVED:
            case EscalationNotificationType.ESCALATION_REJECTED:
            case EscalationNotificationType.ESCALATION_CANCELLED:
                removePendingEscalation(esc.id);
                break;
        }
    });

    return null;
};
