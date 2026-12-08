import { Badge } from '@/components/ui/badge';
import { useTranslation } from '@/i18n/i18n';
import { getPunishmentMeta } from '@/lib/punishment';
import { cn } from '@/lib/utils';
import { PunishmentType, type PunishmentEntry } from '@/protocol/punishment';
import {
    AlertTriangle,
    Ban,
    Clock,
    Globe,
    HelpCircle,
    LogOut,
    ShieldAlert,
    VolumeOff,
    VolumeX,
} from 'lucide-react';

export function getPunishmentIcon(type: PunishmentType, className = 'size-3') {
    switch (type) {
        case PunishmentType.BAN:
            return <Ban className={className} />;
        case PunishmentType.TEMP_BAN:
            return <Clock className={className} />;
        case PunishmentType.MUTE:
            return <VolumeX className={className} />;
        case PunishmentType.TEMP_MUTE:
            return <VolumeOff className={className} />;
        case PunishmentType.WARN:
            return <AlertTriangle className={className} />;
        case PunishmentType.KICK:
            return <LogOut className={className} />;
        case PunishmentType.IP_BAN:
            return <Globe className={className} />;
        case PunishmentType.IP_MUTE:
            return <VolumeX className={className} />;
        default:
            return <HelpCircle className={className} />;
    }
}

export const PunishmentTypeBadge = ({
    type,
    className,
}: {
    type: PunishmentType;
    className?: string;
}) => {
    const { t } = useTranslation();
    const meta = getPunishmentMeta(type);

    return (
        <Badge
            variant='outline'
            className={cn('gap-1 font-medium whitespace-nowrap', meta.badgeClass, className)}
        >
            {getPunishmentIcon(type, 'size-3 shrink-0')}
            <span>{t(`punishments.types.${meta.key}` as const)}</span>
        </Badge>
    );
};

export const PunishmentStatusBadge = ({
    punishment,
    showSilent = true,
    showPendingEvidence = true,
}: {
    punishment: PunishmentEntry;
    showSilent?: boolean;
    showPendingEvidence?: boolean;
}) => {
    const { t } = useTranslation();
    const isPardoned = Boolean(punishment.pardonedAt || punishment.pardonReason);

    return (
        <div className='flex flex-wrap items-center gap-1'>
            {punishment.active ? (
                <Badge
                    variant='outline'
                    className='h-5 border-rose-500/30 bg-rose-500/10 px-1.5 text-[10px] font-medium text-rose-600 dark:text-rose-400'
                >
                    {t('punishments.statusActive')}
                </Badge>
            ) : isPardoned ? (
                <Badge
                    variant='outline'
                    className='h-5 border-emerald-500/30 bg-emerald-500/10 px-1.5 text-[10px] font-medium text-emerald-600 dark:text-emerald-400'
                >
                    {t('punishments.statusPardoned')}
                </Badge>
            ) : (
                <Badge variant='secondary' className='h-5 px-1.5 text-[10px]'>
                    {t('punishments.statusExpired')}
                </Badge>
            )}

            {showSilent && punishment.silent && (
                <Badge variant='outline' className='h-5 px-1.5 font-mono text-[10px]' title={t('punishments.silent')}>
                    -s
                </Badge>
            )}

            {showPendingEvidence && punishment.requiresEvidence && (
                <Badge
                    variant='outline'
                    className='h-5 gap-0.5 border-amber-500/40 bg-amber-500/10 px-1.5 text-[10px] text-amber-700 dark:text-amber-300'
                >
                    <ShieldAlert className='size-3' />
                    {t('punishments.evidencePending')}
                </Badge>
            )}
        </div>
    );
};
