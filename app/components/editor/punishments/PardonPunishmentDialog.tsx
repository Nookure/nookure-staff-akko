import { PunishmentTypeBadge } from '@/components/editor/punishments/PunishmentTypeBadge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { toast } from '@/components/ui/toast';
import PlayerAvatar from '@/components/user/PlayerAvatar';
import { useDaiana } from '@/hooks/daiana';
import { useTranslation } from '@/i18n/i18n';
import { canUserPardonPunishment } from '@/lib/punishment';
import {
    PardonPunishmentRequest,
    PardonPunishmentResponse,
    type PunishmentEntry,
} from '@/protocol/punishment';
import { usePunishmentStore } from '@/store/punishment-store';
import { useUserStore } from '@/store/user-store';
import { AlertTriangle, ShieldCheck } from 'lucide-react';
import { useState } from 'react';

interface PardonPunishmentDialogProps {
    punishment: PunishmentEntry | null;
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onPardoned?: (punishment: PunishmentEntry) => void;
}

export const PardonPunishmentDialog = ({
    punishment,
    open,
    onOpenChange,
    onPardoned,
}: PardonPunishmentDialogProps) => {
    const { t } = useTranslation();
    const { serverApi, isAuthenticated } = useDaiana();
    const upsertPunishment = usePunishmentStore((state) => state.upsertPunishment);
    const currentUserUuid = useUserStore((state) => state.user.senderUuid);
    const hasPermission = useUserStore((state) => state.hasPermission);

    const [reason, setReason] = useState('');
    const [silent, setSilent] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);

    if (!punishment) return null;

    const canPardon = canUserPardonPunishment(punishment, currentUserUuid, hasPermission);
    const targetName = punishment.target?.username || punishment.targetIp || t('common.unknown');

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!canPardon || !serverApi || !isAuthenticated || submitting) return;

        setSubmitting(true);
        setErrorMessage(null);

        try {
            const request = PardonPunishmentRequest.create({
                punishmentId: punishment.id,
                reason: reason.trim() || undefined,
                silent,
            });
            const response = await serverApi.sendRequest(request, PardonPunishmentRequest, PardonPunishmentResponse);
            if (!response.success) {
                setErrorMessage(response.errorMessage || 'Failed to pardon sanction');
                return;
            }
            if (response.punishment) {
                upsertPunishment(response.punishment);
                onPardoned?.(response.punishment);
            }
            toast.add({
                type: 'success',
                title: t('punishments.pardonDialogTitle', { id: punishment.id }),
                description: targetName,
            });
            setReason('');
            setSilent(false);
            onOpenChange(false);
        } catch (err) {
            console.error('Failed to pardon punishment:', err);
            setErrorMessage(err instanceof Error ? err.message : 'Failed to pardon sanction');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className='max-w-md sm:max-w-md'>
                <form onSubmit={handleSubmit} className='flex flex-col gap-4'>
                    <DialogHeader>
                        <div className='flex items-center gap-2.5'>
                            <div className='flex size-8 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'>
                                <ShieldCheck className='size-4' />
                            </div>
                            <div>
                                <DialogTitle>{t('punishments.pardonDialogTitle', { id: punishment.id })}</DialogTitle>
                                <DialogDescription className='text-xs'>
                                    {t('punishments.pardonDialogDesc')}
                                </DialogDescription>
                            </div>
                        </div>
                    </DialogHeader>

                    <div className='flex items-center justify-between gap-2 rounded-lg border border-border/70 bg-muted/30 p-2.5 text-xs'>
                        <div className='flex min-w-0 items-center gap-2.5'>
                            <PlayerAvatar
                                uuid={punishment.target?.uuid}
                                username={punishment.target?.username}
                                fallbackText={targetName.slice(0, 2).toUpperCase()}
                                size='base'
                                rounded='md'
                            />
                            <div className='min-w-0'>
                                <div className='truncate font-semibold text-foreground'>{targetName}</div>
                                <div className='truncate text-[11px] text-muted-foreground'>{punishment.reason}</div>
                            </div>
                        </div>
                        <PunishmentTypeBadge type={punishment.type} className='h-5 shrink-0 text-[10px]' />
                    </div>

                    {!canPardon && (
                        <Alert variant='destructive'>
                            <AlertTriangle className='size-4' />
                            <AlertDescription className='text-xs'>
                                {t('punishments.noPermissionPardonOthers')}
                            </AlertDescription>
                        </Alert>
                    )}

                    {errorMessage && (
                        <Alert variant='destructive'>
                            <AlertDescription className='text-xs'>{errorMessage}</AlertDescription>
                        </Alert>
                    )}

                    <div className='space-y-3 text-xs'>
                        <div className='space-y-1.5'>
                            <Label htmlFor='pardon-reason-input' className='text-xs'>
                                {t('punishments.pardonReason')}
                            </Label>
                            <Textarea
                                id='pardon-reason-input'
                                value={reason}
                                onChange={(e) => setReason(e.target.value)}
                                placeholder={t('punishments.pardonReasonPlaceholder')}
                                rows={2}
                                className='min-h-16 text-xs'
                            />
                        </div>

                        <div className='flex items-center justify-between rounded-lg border border-border/70 bg-muted/20 px-3 py-2'>
                            <Label
                                htmlFor='pardon-silent-switch'
                                className='cursor-pointer text-xs text-muted-foreground select-none'
                            >
                                {t('punishments.pardonSilentLabel')}
                            </Label>
                            <Switch
                                id='pardon-silent-switch'
                                checked={silent}
                                onCheckedChange={(checked) => setSilent(Boolean(checked))}
                            />
                        </div>
                    </div>

                    <DialogFooter>
                        <Button
                            type='button'
                            variant='outline'
                            size='sm'
                            onClick={() => onOpenChange(false)}
                            disabled={submitting}
                        >
                            {t('punishments.modal.cancel')}
                        </Button>
                        <Button
                            type='submit'
                            size='sm'
                            disabled={!canPardon || submitting || !isAuthenticated}
                            className='gap-1.5 bg-emerald-600 text-white hover:bg-emerald-700'
                        >
                            <ShieldCheck className='size-3.5' />
                            {t('punishments.confirmPardon')}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
};
