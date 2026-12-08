import { PunishmentDetailView } from '@/components/editor/punishments/PunishmentDetailView';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { useTranslation } from '@/i18n/i18n';
import type { PunishmentEntry } from '@/protocol/punishment';

interface PunishmentDetailModalProps {
    punishment: PunishmentEntry | null;
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onRefresh?: () => void;
}

export const PunishmentDetailModal = ({
    punishment,
    open,
    onOpenChange,
    onRefresh,
}: PunishmentDetailModalProps) => {
    const { t } = useTranslation();

    if (!punishment) return null;

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className='max-h-[90vh] max-w-4xl overflow-y-auto p-5 sm:max-w-4xl'>
                <DialogTitle className='sr-only'>
                    {t('punishments.details')} #{punishment.id}
                </DialogTitle>
                <PunishmentDetailView
                    punishment={punishment}
                    variant='modal'
                    onCloseModal={() => onOpenChange(false)}
                    onRefresh={onRefresh}
                />
            </DialogContent>
        </Dialog>
    );
};
