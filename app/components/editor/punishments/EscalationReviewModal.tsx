import { EvidenceListViewer } from '@/components/editor/punishments/EvidenceListViewer';
import { PunishmentDetailModal } from '@/components/editor/punishments/PunishmentDetailModal';
import { PunishmentTypeBadge } from '@/components/editor/punishments/PunishmentTypeBadge';
import { PlayerIdentity } from '@/components/editor/shared/PlayerIdentity';
import { RelativeTime } from '@/components/editor/shared/RelativeTime';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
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
import { useDaiana } from '@/hooks/daiana';
import { useTranslation } from '@/i18n/i18n';
import { canApproveEscalations, canForceApproveEscalations, formatEscalationDuration } from '@/lib/escalation';
import { formatActionFullDate, normalizeTimestampMs } from '@/lib/utils';
import {
    ApproveEscalationRequest,
    ApproveEscalationResponse,
    RejectEscalationRequest,
    RejectEscalationResponse,
    type PunishmentEntry,
} from '@/protocol/punishment';
import { useEscalationStore } from '@/store/escalation-store';
import { usePunishmentStore } from '@/store/punishment-store';
import { useUserStore } from '@/store/user-store';
import {
    AlertTriangle,
    Check,
    CheckCircle2,
    Clock,
    ExternalLink,
    Loader2,
    Lock,
    Paperclip,
    Server,
    ShieldAlert,
    X,
} from 'lucide-react';
import { useEffect, useState } from 'react';

export const EscalationReviewModal = () => {
    const { t } = useTranslation();
    const { serverApi, isAuthenticated } = useDaiana();
    const hasPermission = useUserStore((state) => state.hasPermission);
    const userPermissions = useUserStore((state) => state.user.permissions);

    const reviewingId = useEscalationStore((state) => state.reviewingEscalationId);
    const escalation = useEscalationStore((state) =>
        state.pendingEscalations.find((e) => e.id === state.reviewingEscalationId)
    );
    const closeReview = useEscalationStore((state) => state.closeReview);
    const removePendingEscalation = useEscalationStore((state) => state.removePendingEscalation);
    const upsertPunishment = usePunishmentStore((state) => state.upsertPunishment);

    void userPermissions;
    const allowApprove = canApproveEscalations(hasPermission);
    const allowForceApprove = canForceApproveEscalations(hasPermission);

    const [note, setNote] = useState('');
    const [forceWithoutEvidence, setForceWithoutEvidence] = useState(false);
    const [submitting, setSubmitting] = useState<'approve' | 'reject' | null>(null);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [inspectedWarn, setInspectedWarn] = useState<PunishmentEntry | null>(null);

    useEffect(() => {
        setNote('');
        setForceWithoutEvidence(false);
        setErrorMessage(null);
        setSubmitting(null);
        setInspectedWarn(null);
    }, [reviewingId]);

    if (!reviewingId || !escalation) {
        return null;
    }

    const targetName = escalation.target?.username || t('common.unknown');
    const staffName = escalation.requestedBy?.username || escalation.requestedByName || t('common.system');
    const duration = formatEscalationDuration(escalation.durationSeconds);
    const triggerWarn = escalation.triggerWarn;
    const evidences = triggerWarn?.evidences ?? [];
    const canSubmitApprove =
        allowApprove && (escalation.readyForApproval || (allowForceApprove && forceWithoutEvidence));

    const handleApprove = async () => {
        if (!serverApi || !isAuthenticated || !canSubmitApprove) return;
        setSubmitting('approve');
        setErrorMessage(null);
        try {
            const req = ApproveEscalationRequest.create({
                escalationId: escalation.id,
                note: note.trim() || undefined,
                forceWithoutEvidence: !escalation.readyForApproval && forceWithoutEvidence,
            });
            const res = await serverApi.sendRequest(req, ApproveEscalationRequest, ApproveEscalationResponse);
            if (res.success) {
                if (res.resultingPunishment) {
                    upsertPunishment(res.resultingPunishment);
                }
                removePendingEscalation(escalation.id);
                closeReview();
                toast.add({
                    type: 'success',
                    title: t('escalations.title'),
                    description: t('escalations.approvedSuccess', { id: escalation.id }),
                });
            } else {
                const msg = res.errorMessage || t('escalations.actionError');
                setErrorMessage(msg);
                toast.add({
                    type: 'error',
                    title: t('escalations.title'),
                    description: msg,
                });
            }
        } catch (err) {
            console.error('Failed to approve escalation:', err);
            const msg = err instanceof Error ? err.message : t('escalations.actionError');
            setErrorMessage(msg);
        } finally {
            setSubmitting(null);
        }
    };

    const handleReject = async () => {
        if (!serverApi || !isAuthenticated || !allowApprove) return;
        setSubmitting('reject');
        setErrorMessage(null);
        try {
            const req = RejectEscalationRequest.create({
                escalationId: escalation.id,
                note: note.trim() || undefined,
            });
            const res = await serverApi.sendRequest(req, RejectEscalationRequest, RejectEscalationResponse);
            if (res.success) {
                removePendingEscalation(escalation.id);
                closeReview();
                toast.add({
                    type: 'info',
                    title: t('escalations.title'),
                    description: t('escalations.rejectedSuccess', { id: escalation.id }),
                });
            } else {
                const msg = res.errorMessage || t('escalations.actionError');
                setErrorMessage(msg);
                toast.add({
                    type: 'error',
                    title: t('escalations.title'),
                    description: msg,
                });
            }
        } catch (err) {
            console.error('Failed to reject escalation:', err);
            const msg = err instanceof Error ? err.message : t('escalations.actionError');
            setErrorMessage(msg);
        } finally {
            setSubmitting(null);
        }
    };

    return (
        <>
            <Dialog
                open={Boolean(reviewingId)}
                onOpenChange={(open) => {
                    if (!open && !submitting) closeReview();
                }}
            >
                <DialogContent className='flex max-h-[90vh] max-w-2xl flex-col gap-0 overflow-hidden p-0 sm:max-w-2xl'>
                    <DialogHeader className='border-b border-border/70 px-5 py-4 pr-10'>
                        <div className='flex flex-wrap items-center gap-2'>
                            <DialogTitle>{t('escalations.reviewTitle', { id: escalation.id })}</DialogTitle>
                            {escalation.readyForApproval ? (
                                <Badge
                                    variant='outline'
                                    className='gap-1 border-emerald-500/40 bg-emerald-500/10 text-[10px] text-emerald-600 dark:text-emerald-400'
                                >
                                    <CheckCircle2 className='size-3' />
                                    {t('escalations.readyBadge')}
                                </Badge>
                            ) : (
                                <Badge
                                    variant='outline'
                                    className='gap-1 border-amber-500/40 bg-amber-500/10 text-[10px] text-amber-600 dark:text-amber-400'
                                >
                                    <AlertTriangle className='size-3' />
                                    {t('escalations.waitingEvidenceBadge')}
                                </Badge>
                            )}
                        </div>
                        <DialogDescription className='mt-0.5 text-xs'>{t('escalations.reviewDesc')}</DialogDescription>
                    </DialogHeader>

                    <div className='flex-1 space-y-4 overflow-y-auto px-5 py-4'>
                        {/* Waiting for evidence alert */}
                        {!escalation.readyForApproval && (
                            <Alert className='border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300'>
                                <AlertTriangle className='size-4' />
                                <AlertTitle className='text-xs font-semibold'>
                                    {t('escalations.waitingEvidenceBadge')}
                                </AlertTitle>
                                <AlertDescription className='text-xs text-amber-800/90 dark:text-amber-300/90'>
                                    <p>{t('escalations.waitingEvidenceAlert')}</p>
                                    {triggerWarn?.evidenceDeadline && (
                                        <p className='mt-1 font-mono text-[11px]'>
                                            {t('escalations.evidenceDeadline', {
                                                date: formatActionFullDate(triggerWarn.evidenceDeadline),
                                            })}
                                        </p>
                                    )}
                                </AlertDescription>
                            </Alert>
                        )}

                        {errorMessage && (
                            <Alert variant='destructive'>
                                <AlertDescription className='text-xs'>{errorMessage}</AlertDescription>
                            </Alert>
                        )}

                        {/* Target & Proposed Sanction Grid */}
                        <div className='grid grid-cols-1 gap-3 sm:grid-cols-2'>
                            <div className='rounded-lg border border-border/70 bg-muted/20 p-3'>
                                <div className='mb-1.5 text-[11px] font-medium text-muted-foreground'>
                                    {t('punishments.table.player')}
                                </div>
                                <PlayerIdentity
                                    username={targetName}
                                    uuid={escalation.target?.uuid}
                                    avatarSize='md'
                                    showUuid
                                    inspectable
                                    copyable
                                />
                            </div>

                            <div className='rounded-lg border border-border/70 bg-muted/20 p-3'>
                                <div className='mb-1.5 text-[11px] font-medium text-muted-foreground'>
                                    {t('escalations.proposedSanction')}
                                </div>
                                <div className='flex flex-wrap items-center gap-1.5'>
                                    <PunishmentTypeBadge type={escalation.sanctionType} />
                                    <Badge variant='outline' className='gap-1 font-mono text-[11px]'>
                                        <Clock className='size-3' />
                                        {duration ?? t('escalations.permanent')}
                                    </Badge>
                                </div>
                                <div className='mt-1.5 text-[11px] text-muted-foreground'>
                                    {t('escalations.categoryWarns', {
                                        category: escalation.category,
                                        count: escalation.warnCount,
                                    })}
                                </div>
                            </div>
                        </div>

                        {/* Reason & Metadata */}
                        <div className='space-y-2 rounded-lg border border-border/70 bg-card/60 p-3 text-xs'>
                            <div className='font-medium text-foreground'>{escalation.reason}</div>
                            <div className='flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground'>
                                <span>{t('escalations.requestedBy', { staff: staffName })}</span>
                                <div className='flex items-center gap-2'>
                                    {escalation.serverName && (
                                        <span className='inline-flex items-center gap-1 font-mono'>
                                            <Server className='size-3' />
                                            {escalation.serverName}
                                        </span>
                                    )}
                                    <span title={formatActionFullDate(escalation.createdAt)}>
                                        <RelativeTime timestamp={normalizeTimestampMs(escalation.createdAt)} />
                                    </span>
                                </div>
                            </div>
                        </div>

                        {/* Trigger Warn & Evidences */}
                        <div className='space-y-2.5 rounded-lg border border-border/70 bg-muted/15 p-3'>
                            <div className='flex flex-wrap items-center justify-between gap-2'>
                                <div className='flex items-center gap-1.5 text-xs font-semibold'>
                                    <Paperclip className='size-3.5 text-muted-foreground' />
                                    <span>{t('escalations.triggerWarnTitle', { id: escalation.triggerWarnId })}</span>
                                    <Badge variant='secondary' className='h-4 px-1.5 text-[10px]'>
                                        {evidences.length}
                                    </Badge>
                                </div>
                                {triggerWarn && (
                                    <Button
                                        type='button'
                                        variant='outline'
                                        size='xs'
                                        onClick={() => setInspectedWarn(triggerWarn)}
                                    >
                                        <ExternalLink className='size-3' />
                                        {t('escalations.viewTriggerWarn')}
                                    </Button>
                                )}
                            </div>

                            <EvidenceListViewer evidences={evidences} emptyMessage={t('escalations.noEvidencesYet')} />
                        </div>

                        {/* Review Note & Force Approval Toggle */}
                        {allowApprove ? (
                            <div className='space-y-3'>
                                <div className='space-y-1.5'>
                                    <Label htmlFor='escalation-review-note' className='text-xs'>
                                        {t('escalations.noteLabel')}
                                    </Label>
                                    <Textarea
                                        id='escalation-review-note'
                                        value={note}
                                        onChange={(e) => setNote(e.target.value)}
                                        placeholder={t('escalations.notePlaceholder')}
                                        rows={2}
                                        className='resize-none text-xs'
                                        disabled={Boolean(submitting)}
                                    />
                                </div>

                                {!escalation.readyForApproval && allowForceApprove && (
                                    <div className='flex items-start gap-2.5 rounded-lg border border-amber-500/40 bg-amber-500/5 p-3'>
                                        <Switch
                                            id='escalation-force-approve'
                                            checked={forceWithoutEvidence}
                                            onCheckedChange={setForceWithoutEvidence}
                                            disabled={Boolean(submitting)}
                                        />
                                        <div className='space-y-0.5'>
                                            <Label
                                                htmlFor='escalation-force-approve'
                                                className='flex cursor-pointer items-center gap-1.5 text-xs font-medium text-amber-700 dark:text-amber-300'
                                            >
                                                <ShieldAlert className='size-3.5' />
                                                {t('escalations.forceApproveToggle')}
                                            </Label>
                                            <p className='text-[11px] text-muted-foreground'>
                                                {t('escalations.forceApproveHint')}
                                            </p>
                                        </div>
                                    </div>
                                )}
                            </div>
                        ) : (
                            <div className='flex items-center gap-2 rounded-lg border border-dashed border-border/80 bg-muted/15 px-3 py-2.5 text-xs text-muted-foreground'>
                                <Lock className='size-4 shrink-0' />
                                <span>{t('escalations.noApprovePermission')}</span>
                            </div>
                        )}
                    </div>

                    <DialogFooter className='m-0 flex-row items-center justify-between border-t border-border/70 bg-muted/40 px-5 py-3 sm:justify-between'>
                        <Button
                            type='button'
                            variant='outline'
                            size='sm'
                            onClick={closeReview}
                            disabled={Boolean(submitting)}
                        >
                            {t('common.close')}
                        </Button>

                        {allowApprove && (
                            <div className='flex items-center gap-2'>
                                <Button
                                    type='button'
                                    variant='destructive'
                                    size='sm'
                                    onClick={() => void handleReject()}
                                    disabled={Boolean(submitting)}
                                >
                                    {submitting === 'reject' ? (
                                        <Loader2 className='size-3.5 animate-spin' />
                                    ) : (
                                        <X className='size-3.5' />
                                    )}
                                    {t('escalations.reject')}
                                </Button>
                                <Button
                                    type='button'
                                    size='sm'
                                    onClick={() => void handleApprove()}
                                    disabled={Boolean(submitting) || !canSubmitApprove}
                                    className={
                                        !escalation.readyForApproval && forceWithoutEvidence
                                            ? 'bg-amber-600 text-white hover:bg-amber-700'
                                            : undefined
                                    }
                                >
                                    {submitting === 'approve' ? (
                                        <Loader2 className='size-3.5 animate-spin' />
                                    ) : (
                                        <Check className='size-3.5' />
                                    )}
                                    {!escalation.readyForApproval && forceWithoutEvidence
                                        ? t('escalations.forceApproveAction')
                                        : t('escalations.approve')}
                                </Button>
                            </div>
                        )}
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            <PunishmentDetailModal
                punishment={inspectedWarn}
                open={Boolean(inspectedWarn)}
                onOpenChange={(open) => {
                    if (!open) setInspectedWarn(null);
                }}
            />
        </>
    );
};
