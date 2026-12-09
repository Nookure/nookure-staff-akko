import { AddEvidenceModal } from '@/components/editor/punishments/AddEvidenceModal';
import { EvidenceListViewer } from '@/components/editor/punishments/EvidenceListViewer';
import { PardonPunishmentDialog } from '@/components/editor/punishments/PardonPunishmentDialog';
import { PunishmentStatusBadge, PunishmentTypeBadge } from '@/components/editor/punishments/PunishmentTypeBadge';
import { RelativeTime } from '@/components/editor/shared/RelativeTime';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { toast } from '@/components/ui/toast';
import PlayerAvatar from '@/components/user/PlayerAvatar';
import { useDaiana } from '@/hooks/daiana';
import { useTranslation } from '@/i18n/i18n';
import {
    canUserPardonPunishment,
    canUserRemoveEvidence,
    formatTimeRemaining,
    getEvidenceActionEntries,
    isVideoUrl,
} from '@/lib/punishment';
import { cn, formatActionFullDate, normalizeTimestampMs } from '@/lib/utils';
import type { ActionEntry } from '@/protocol/action';
import {
    EvidenceType,
    RemoveEvidenceRequest,
    RemoveEvidenceResponse,
    type PunishmentEntry,
    type PunishmentEvidenceEntry,
} from '@/protocol/punishment';
import { useActionStore } from '@/store/action-store';
import { usePunishmentStore } from '@/store/punishment-store';
import { useUserStore } from '@/store/user-store';
import { IconCheck, IconCopy, IconNetwork } from '@tabler/icons-react';
import {
    AlertTriangle,
    ArrowLeft,
    Calendar,
    Clock,
    ExternalLink,
    FileText,
    Film,
    Image as ImageIcon,
    Maximize2,
    Plus,
    Server,
    ShieldCheck,
    Tag,
    Trash2,
    User,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';

interface PunishmentDetailViewProps {
    punishment: PunishmentEntry;
    variant: 'modal' | 'page';
    onCloseModal?: () => void;
    onRefresh?: () => void;
}

export const PunishmentDetailView = ({
    punishment: propPunishment,
    variant,
    onCloseModal,
    onRefresh,
}: PunishmentDetailViewProps) => {
    const { roomId } = useParams();
    const { t } = useTranslation();
    const { serverApi, isAuthenticated } = useDaiana();

    // Subscribe to live store updates for this punishment
    const storePunishment = usePunishmentStore((state) => state.punishments.find((p) => p.id === propPunishment.id));
    const removeEvidenceFromPunishment = usePunishmentStore((state) => state.removeEvidenceFromPunishment);
    const currentUserUuid = useUserStore((state) => state.user.senderUuid);
    const hasPermission = useUserStore((state) => state.hasPermission);

    const punishment = storePunishment ?? propPunishment;

    const [copiedField, setCopiedField] = useState<string | null>(null);
    const [timeLeft, setTimeLeft] = useState<string | null>(null);
    const [addEvidenceOpen, setAddEvidenceOpen] = useState(false);
    const [pardonOpen, setPardonOpen] = useState(false);
    const [removingEvidenceId, setRemovingEvidenceId] = useState<number | null>(null);
    const [evidenceToDelete, setEvidenceToDelete] = useState<PunishmentEvidenceEntry | null>(null);

    useEffect(() => {
        if (!punishment.requiresEvidence || !punishment.evidenceDeadline) {
            setTimeLeft(null);
            return;
        }

        const updateTimer = () => {
            const deadlineMs = normalizeTimestampMs(punishment.evidenceDeadline!);
            const diff = deadlineMs - Date.now();
            if (diff <= 0) {
                setTimeLeft(t('punishments.evidence.deadlineExpired'));
            } else {
                const mins = Math.floor(diff / 60000);
                const secs = Math.floor((diff % 60000) / 1000);
                setTimeLeft(`${mins}m ${secs}s`);
            }
        };

        updateTimer();
        const interval = setInterval(updateTimer, 1000);
        return () => clearInterval(interval);
    }, [punishment.evidenceDeadline, punishment.requiresEvidence, t]);

    const handleCopy = (text: string, field: string) => {
        navigator.clipboard.writeText(text);
        setCopiedField(field);
        setTimeout(() => setCopiedField(null), 2000);
    };

    const handleConfirmDeleteEvidence = async () => {
        if (!evidenceToDelete || !serverApi || !isAuthenticated) return;
        const ev = evidenceToDelete;
        if (!canUserRemoveEvidence(ev, punishment, currentUserUuid, hasPermission)) return;

        setRemovingEvidenceId(ev.id);
        try {
            const req = RemoveEvidenceRequest.create({
                punishmentId: punishment.id,
                evidenceId: ev.id,
            });
            const res = await serverApi.sendRequest(req, RemoveEvidenceRequest, RemoveEvidenceResponse);
            if (res.success) {
                removeEvidenceFromPunishment(punishment.id, ev.id);
                setEvidenceToDelete(null);
                toast.add({
                    type: 'success',
                    title: t('punishments.evidence.title'),
                    description: `#${ev.id}`,
                });
                onRefresh?.();
            } else {
                toast.add({
                    type: 'error',
                    title: t('punishments.evidence.title'),
                    description: res.errorMessage || t('dashboard.playerInspect.loadError'),
                });
            }
        } catch (err) {
            console.error('Failed to remove evidence:', err);
            toast.add({
                type: 'error',
                title: t('punishments.evidence.title'),
                description: err instanceof Error ? err.message : t('dashboard.playerInspect.loadError'),
            });
        } finally {
            setRemovingEvidenceId(null);
        }
    };

    const targetName = punishment.target?.username || punishment.targetIp || t('common.unknown');
    const punisherName = punishment.punisher?.username || punishment.punisherName || t('common.system');
    const remaining = formatTimeRemaining(punishment.expiresAt);
    const canPardon = canUserPardonPunishment(punishment, currentUserUuid, hasPermission);
    const canAddEvidence = hasPermission('nookure.staff.evidence');
    const isPardoned = Boolean(punishment.pardonedAt || punishment.pardonReason);

    const punishmentsBasePath = roomId ? `/editor/${roomId}/punishments` : '/editor/punishments';
    const fullscreenUrl = `${punishmentsBasePath}/${punishment.id}`;

    const infoCards = (
        <div className='space-y-4'>
            {/* Mandatory evidence deadline alert */}
            {punishment.requiresEvidence && timeLeft && (
                <Alert variant='destructive'>
                    <AlertTriangle className='size-4' />
                    <AlertTitle className='text-xs font-semibold'>
                        {t('punishments.evidence.deadlineNotice')}
                    </AlertTitle>
                    <AlertDescription className='font-mono text-xs'>{timeLeft}</AlertDescription>
                </Alert>
            )}

            {/* Target & Staff */}
            <div className='grid grid-cols-1 gap-3 sm:grid-cols-2'>
                <Card className='gap-2 py-3'>
                    <CardHeader className='px-3.5 pb-0'>
                        <CardTitle className='flex items-center gap-1.5 text-[11px] font-medium tracking-wider text-muted-foreground uppercase'>
                            <User className='size-3.5' />
                            {t('punishments.table.player')}
                        </CardTitle>
                    </CardHeader>
                    <CardContent className='px-3.5'>
                        <div className='flex items-center gap-2.5'>
                            <PlayerAvatar
                                uuid={punishment.target?.uuid}
                                username={punishment.target?.username}
                                fallbackText={targetName.slice(0, 2).toUpperCase()}
                                size='lg'
                                rounded='md'
                            />
                            <div className='min-w-0 flex-1'>
                                <div className='truncate text-sm font-semibold'>{targetName}</div>
                                {punishment.target?.uuid && (
                                    <button
                                        type='button'
                                        onClick={() => handleCopy(punishment.target!.uuid, 'targetUuid')}
                                        className='mt-0.5 inline-flex items-center gap-1 font-mono text-[11px] text-muted-foreground hover:text-foreground'
                                        title={t('common.copyUuid')}
                                    >
                                        <span className='max-w-36 truncate'>{punishment.target.uuid}</span>
                                        {copiedField === 'targetUuid' ? (
                                            <IconCheck className='size-3 text-emerald-500' />
                                        ) : (
                                            <IconCopy className='size-3' />
                                        )}
                                    </button>
                                )}
                                {hasPermission('nookure.staff.iplookup') && punishment.targetIp && (
                                    <button
                                        type='button'
                                        onClick={() => handleCopy(punishment.targetIp!, 'targetIp')}
                                        className='mt-0.5 flex items-center gap-1 font-mono text-[11px] text-muted-foreground hover:text-foreground'
                                        title={t('common.copyIp')}
                                    >
                                        <IconNetwork className='size-3' />
                                        <span>{punishment.targetIp}</span>
                                        {copiedField === 'targetIp' ? (
                                            <IconCheck className='size-3 text-emerald-500' />
                                        ) : (
                                            <IconCopy className='size-3' />
                                        )}
                                    </button>
                                )}
                            </div>
                        </div>
                    </CardContent>
                </Card>

                <Card className='gap-2 py-3'>
                    <CardHeader className='px-3.5 pb-0'>
                        <CardTitle className='flex items-center gap-1.5 text-[11px] font-medium tracking-wider text-muted-foreground uppercase'>
                            <ShieldCheck className='size-3.5' />
                            {t('punishments.table.staff')}
                        </CardTitle>
                    </CardHeader>
                    <CardContent className='px-3.5'>
                        <div className='flex items-center gap-2.5'>
                            <PlayerAvatar
                                uuid={punishment.punisher?.uuid}
                                username={punisherName}
                                fallbackText={punisherName.slice(0, 2).toUpperCase()}
                                size='lg'
                                rounded='md'
                            />
                            <div className='min-w-0 flex-1'>
                                <div className='truncate text-sm font-semibold'>{punisherName}</div>
                                {punishment.punisher?.uuid && (
                                    <button
                                        type='button'
                                        onClick={() => handleCopy(punishment.punisher!.uuid, 'punisherUuid')}
                                        className='mt-0.5 inline-flex items-center gap-1 font-mono text-[11px] text-muted-foreground hover:text-foreground'
                                        title={t('common.copyUuid')}
                                    >
                                        <span className='max-w-36 truncate'>{punishment.punisher.uuid}</span>
                                        {copiedField === 'punisherUuid' ? (
                                            <IconCheck className='size-3 text-emerald-500' />
                                        ) : (
                                            <IconCopy className='size-3' />
                                        )}
                                    </button>
                                )}
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Reason & Metadata */}
            <Card className='gap-3 py-3.5'>
                <CardContent className='space-y-3 px-4 text-xs'>
                    <div>
                        <div className='text-[10px] font-medium tracking-wider text-muted-foreground uppercase'>
                            {t('punishments.modal.reasonLabel')}
                        </div>
                        <p className='mt-1 text-sm font-medium text-foreground'>{punishment.reason}</p>
                    </div>

                    <div className='grid grid-cols-1 gap-2.5 border-t border-border/60 pt-3 sm:grid-cols-2'>
                        <div className='flex items-center gap-2'>
                            <Calendar className='size-4 shrink-0 text-muted-foreground' />
                            <div>
                                <div className='text-[10px] text-muted-foreground uppercase'>
                                    {t('actions.timestamp')}
                                </div>
                                <div className='font-medium tabular-nums'>
                                    {formatActionFullDate(punishment.createdAt)}
                                </div>
                            </div>
                        </div>

                        <div className='flex items-center gap-2'>
                            <Clock className='size-4 shrink-0 text-muted-foreground' />
                            <div>
                                <div className='text-[10px] text-muted-foreground uppercase'>
                                    {t('punishments.table.expires')}
                                </div>
                                <div className='font-medium'>
                                    {remaining.isPermanent
                                        ? t('punishments.permanent')
                                        : remaining.isExpired
                                          ? t('punishments.expired')
                                          : t('punishments.expiresIn', { time: remaining.text })}
                                </div>
                            </div>
                        </div>

                        {punishment.serverName && (
                            <div className='flex items-center gap-2'>
                                <Server className='size-4 shrink-0 text-muted-foreground' />
                                <div>
                                    <div className='text-[10px] text-muted-foreground uppercase'>
                                        {t('actions.server')}
                                    </div>
                                    <div className='font-mono font-medium'>{punishment.serverName}</div>
                                </div>
                            </div>
                        )}

                        {punishment.category && (
                            <div className='flex items-center gap-2'>
                                <Tag className='size-4 shrink-0 text-muted-foreground' />
                                <div>
                                    <div className='text-[10px] text-muted-foreground uppercase'>
                                        {t('punishments.modal.categoryLabel')}
                                    </div>
                                    <Badge variant='secondary' className='mt-0.5 text-[10px]'>
                                        {punishment.category}
                                    </Badge>
                                </div>
                            </div>
                        )}
                    </div>
                </CardContent>
            </Card>

            {/* Pardon info if pardoned */}
            {isPardoned && (
                <Card className='border-emerald-500/30 bg-emerald-500/5 py-3'>
                    <CardContent className='space-y-1 px-4 text-xs'>
                        <div className='flex items-center gap-1.5 font-semibold text-emerald-700 dark:text-emerald-400'>
                            <ShieldCheck className='size-4' />
                            <span>
                                {t('punishments.pardonedBy', {
                                    name: punishment.pardonedBy?.username || t('common.system'),
                                })}
                            </span>
                        </div>
                        {punishment.pardonReason && <p className='text-foreground'>{punishment.pardonReason}</p>}
                        {punishment.pardonedAt && (
                            <div className='text-[11px] text-muted-foreground tabular-nums'>
                                {formatActionFullDate(punishment.pardonedAt)}
                            </div>
                        )}
                    </CardContent>
                </Card>
            )}
        </div>
    );

    const evidenceSection = (
        <div className='space-y-3'>
            <div className='flex flex-wrap items-center justify-between gap-2'>
                <div className='flex items-center gap-2'>
                    <h3 className='text-sm font-semibold'>{t('punishments.evidence.title')}</h3>
                    <Badge variant='secondary' className='font-mono text-[11px]'>
                        {punishment.evidences.length}
                    </Badge>
                </div>
                {canAddEvidence && (
                    <Button
                        type='button'
                        size='sm'
                        onClick={() => setAddEvidenceOpen(true)}
                        className='h-8 gap-1.5 text-xs'
                    >
                        <Plus className='size-3.5' />
                        {t('punishments.evidence.uploadButton')}
                    </Button>
                )}
            </div>

            <EvidenceListViewer
                evidences={punishment.evidences}
                emptyMessage={t('punishments.evidence.noEvidences')}
                canRemoveEvidence={(ev) => canUserRemoveEvidence(ev, punishment, currentUserUuid, hasPermission)}
                removingEvidenceId={removingEvidenceId}
                onRequestRemoveEvidence={setEvidenceToDelete}
            />
        </div>
    );

    return (
        <>
            <div className={cn('flex flex-col gap-4', variant === 'page' && 'mx-auto w-full max-w-7xl')}>
                {/* Top Header Bar */}
                <div className='flex flex-wrap items-center justify-between gap-3 border-b border-border/70 pb-3'>
                    <div className='flex flex-wrap items-center gap-2'>
                        {variant === 'page' && (
                            <Button
                                variant='outline'
                                size='sm'
                                className='h-8 gap-1.5 text-xs'
                                render={
                                    <Link to={punishmentsBasePath}>
                                        <ArrowLeft className='size-3.5' />
                                        {t('punishments.backToList')}
                                    </Link>
                                }
                            />
                        )}
                        <span className='font-mono text-sm font-semibold text-muted-foreground'>#{punishment.id}</span>
                        <PunishmentTypeBadge type={punishment.type} />
                        <PunishmentStatusBadge punishment={punishment} />
                    </div>

                    <div className={cn('flex flex-wrap items-center gap-2', variant === 'modal' && 'pr-7')}>
                        {canPardon && (
                            <Button
                                type='button'
                                size='sm'
                                onClick={() => setPardonOpen(true)}
                                className='h-8 gap-1.5 bg-emerald-600 text-xs text-white hover:bg-emerald-700'
                            >
                                <ShieldCheck className='size-3.5' />
                                {t('punishments.pardon')}
                            </Button>
                        )}
                        {variant === 'modal' && (
                            <Button
                                variant='outline'
                                size='sm'
                                className='h-8 gap-1.5 text-xs'
                                onClick={() => onCloseModal?.()}
                                render={
                                    <Link to={fullscreenUrl}>
                                        <Maximize2 className='size-3.5' />
                                        {t('punishments.openFullscreen')}
                                    </Link>
                                }
                            />
                        )}
                    </div>
                </div>

                {/* Responsive Content Layout */}
                {variant === 'page' ? (
                    <div className='grid grid-cols-1 gap-6 lg:grid-cols-12'>
                        <div className='lg:col-span-5'>{infoCards}</div>
                        <div className='lg:col-span-7'>{evidenceSection}</div>
                    </div>
                ) : (
                    <div className='space-y-5'>
                        {infoCards}
                        {evidenceSection}
                    </div>
                )}
            </div>

            {/* Modals */}
            <AddEvidenceModal
                punishment={punishment}
                open={addEvidenceOpen}
                onOpenChange={setAddEvidenceOpen}
                onAdded={() => onRefresh?.()}
            />

            <PardonPunishmentDialog
                punishment={punishment}
                open={pardonOpen}
                onOpenChange={setPardonOpen}
                onPardoned={() => onRefresh?.()}
            />

            {/* Delete evidence confirmation dialog */}
            <Dialog
                open={Boolean(evidenceToDelete)}
                onOpenChange={(open) => !open && !removingEvidenceId && setEvidenceToDelete(null)}
            >
                <DialogContent className='sm:max-w-sm'>
                    <DialogHeader>
                        <DialogTitle>{t('punishments.evidence.removeConfirm')}</DialogTitle>
                        <DialogDescription className='text-xs'>
                            {evidenceToDelete ? `#${evidenceToDelete.id}` : ''}
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button
                            type='button'
                            variant='outline'
                            size='sm'
                            disabled={Boolean(removingEvidenceId)}
                            onClick={() => setEvidenceToDelete(null)}
                        >
                            {t('punishments.modal.cancel')}
                        </Button>
                        <Button
                            type='button'
                            variant='destructive'
                            size='sm'
                            disabled={Boolean(removingEvidenceId)}
                            onClick={handleConfirmDeleteEvidence}
                        >
                            <Trash2 className='size-3.5' />
                            {t('punishments.evidence.title')}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
};
