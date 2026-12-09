import { PunishmentTypeBadge } from '@/components/editor/punishments/PunishmentTypeBadge';
import { RelativeTime } from '@/components/editor/shared/RelativeTime';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Skeleton } from '@/components/ui/skeleton';
import PlayerAvatar from '@/components/user/PlayerAvatar';
import { useDaiana } from '@/hooks/daiana';
import { useTranslation } from '@/i18n/i18n';
import { canViewEscalations, formatEscalationDuration } from '@/lib/escalation';
import { normalizeTimestampMs } from '@/lib/utils';
import { EscalationStatus, PendingEscalationQueryRequest, PendingEscalationQueryResponse } from '@/protocol/punishment';
import { useEscalationStore } from '@/store/escalation-store';
import { useUserStore } from '@/store/user-store';
import { AlertTriangle, Bell, CheckCircle2, Clock, Paperclip, RefreshCw, ShieldCheck } from 'lucide-react';
import { useMemo, useState } from 'react';

export const EscalationNotificationsPopover = () => {
    const { t } = useTranslation();
    const { serverApi, isAuthenticated } = useDaiana();
    const hasPermission = useUserStore((state) => state.hasPermission);
    const userPermissions = useUserStore((state) => state.user.permissions);

    const pendingEscalations = useEscalationStore((state) => state.pendingEscalations);
    const loading = useEscalationStore((state) => state.loading);
    const setPendingEscalations = useEscalationStore((state) => state.setPendingEscalations);
    const setLoading = useEscalationStore((state) => state.setLoading);
    const openReview = useEscalationStore((state) => state.openReview);

    const [open, setOpen] = useState(false);
    const [filter, setFilter] = useState<'all' | 'ready'>('all');

    void userPermissions;
    const allowView = canViewEscalations(hasPermission);

    const readyCount = useMemo(() => pendingEscalations.filter((e) => e.readyForApproval).length, [pendingEscalations]);

    const filteredEscalations = useMemo(
        () => (filter === 'ready' ? pendingEscalations.filter((e) => e.readyForApproval) : pendingEscalations),
        [filter, pendingEscalations]
    );

    if (!allowView) {
        return null;
    }

    const handleRefresh = async () => {
        if (!serverApi || !isAuthenticated) return;
        setLoading(true);
        try {
            const req = PendingEscalationQueryRequest.create({
                status: EscalationStatus.ESCALATION_STATUS_PENDING,
                page: 0,
                pageSize: 50,
            });
            const res = await serverApi.sendRequest(req, PendingEscalationQueryRequest, PendingEscalationQueryResponse);
            setPendingEscalations(res.escalations, res.pagination?.totalElements ?? res.escalations.length);
        } catch (err) {
            console.error('Failed to refresh pending escalations:', err);
        } finally {
            setLoading(false);
        }
    };

    const totalCount = pendingEscalations.length;

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger
                render={
                    <Button
                        type='button'
                        variant='ghost'
                        size='icon-sm'
                        className='relative h-8 w-8'
                        aria-label={t('escalations.buttonLabel')}
                        title={t('escalations.title')}
                    />
                }
            >
                <Bell className='size-4' />
                {totalCount > 0 && (
                    <span
                        className={`absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-semibold text-white tabular-nums ${
                            readyCount > 0 ? 'bg-rose-600' : 'bg-amber-600'
                        }`}
                    >
                        {totalCount > 99 ? '99+' : totalCount}
                    </span>
                )}
            </PopoverTrigger>

            <PopoverContent align='end' className='w-96 max-w-[calc(100vw-2rem)] p-0'>
                {/* Popover Header */}
                <div className='border-b border-border/70 px-3.5 py-3'>
                    <div className='flex items-center justify-between gap-2'>
                        <div className='min-w-0'>
                            <h3 className='truncate text-sm font-semibold'>{t('escalations.title')}</h3>
                            <p className='truncate text-[11px] text-muted-foreground'>{t('escalations.subtitle')}</p>
                        </div>
                        <Button
                            type='button'
                            variant='ghost'
                            size='icon-xs'
                            onClick={() => void handleRefresh()}
                            disabled={loading || !isAuthenticated}
                            title={t('playersPage.refresh')}
                        >
                            <RefreshCw className={`size-3.5 ${loading ? 'animate-spin' : ''}`} />
                        </Button>
                    </div>

                    <div className='mt-2.5 flex items-center gap-1'>
                        <Button
                            type='button'
                            size='xs'
                            variant={filter === 'all' ? 'secondary' : 'ghost'}
                            onClick={() => setFilter('all')}
                        >
                            {t('escalations.filterAll', { count: totalCount })}
                        </Button>
                        <Button
                            type='button'
                            size='xs'
                            variant={filter === 'ready' ? 'secondary' : 'ghost'}
                            onClick={() => setFilter('ready')}
                        >
                            {t('escalations.filterReady', { count: readyCount })}
                        </Button>
                    </div>
                </div>

                {/* Escalations List */}
                <div className='max-h-[65vh] overflow-y-auto p-2.5'>
                    {loading && pendingEscalations.length === 0 ? (
                        <div className='space-y-2'>
                            {Array.from({ length: 3 }).map((_, i) => (
                                <Skeleton key={i} className='h-24 w-full rounded-lg' />
                            ))}
                        </div>
                    ) : filteredEscalations.length === 0 ? (
                        <div className='flex flex-col items-center justify-center gap-1.5 py-8 text-center'>
                            <ShieldCheck className='size-6 text-muted-foreground/60' />
                            <p className='text-xs font-medium text-foreground'>{t('escalations.emptyTitle')}</p>
                            <p className='max-w-64 text-[11px] text-muted-foreground'>{t('escalations.emptyDesc')}</p>
                        </div>
                    ) : (
                        <div className='space-y-2'>
                            {filteredEscalations.map((esc) => {
                                const targetName = esc.target?.username || t('common.unknown');
                                const staffName =
                                    esc.requestedBy?.username || esc.requestedByName || t('common.system');
                                const duration = formatEscalationDuration(esc.durationSeconds);
                                const evidencesCount = esc.triggerWarn?.evidences?.length ?? 0;

                                return (
                                    <div
                                        key={esc.id}
                                        className='flex flex-col gap-2 rounded-lg border border-border/70 bg-card/70 p-2.5 text-xs transition-colors hover:border-border'
                                    >
                                        <div className='flex items-start justify-between gap-2'>
                                            <div className='flex min-w-0 items-center gap-2'>
                                                <PlayerAvatar uuid={esc.target?.uuid} username={targetName} size='sm' />
                                                <div className='min-w-0'>
                                                    <div className='truncate font-semibold text-foreground'>
                                                        {targetName}
                                                    </div>
                                                    <div className='truncate text-[10px] text-muted-foreground'>
                                                        {t('escalations.categoryWarns', {
                                                            category: esc.category,
                                                            count: esc.warnCount,
                                                        })}
                                                    </div>
                                                </div>
                                            </div>
                                            <RelativeTime timestamp={normalizeTimestampMs(esc.createdAt)} />
                                        </div>

                                        <div className='flex flex-wrap items-center gap-1.5'>
                                            <PunishmentTypeBadge type={esc.sanctionType} />
                                            <Badge variant='outline' className='h-5 gap-1 px-1.5 font-mono text-[10px]'>
                                                <Clock className='size-2.5' />
                                                {duration ?? t('escalations.permanent')}
                                            </Badge>
                                            {esc.readyForApproval ? (
                                                <Badge
                                                    variant='outline'
                                                    className='h-5 gap-1 border-emerald-500/40 bg-emerald-500/10 px-1.5 text-[10px] text-emerald-600 dark:text-emerald-400'
                                                >
                                                    <CheckCircle2 className='size-2.5' />
                                                    {t('escalations.readyBadge')}
                                                </Badge>
                                            ) : (
                                                <Badge
                                                    variant='outline'
                                                    className='h-5 gap-1 border-amber-500/40 bg-amber-500/10 px-1.5 text-[10px] text-amber-600 dark:text-amber-400'
                                                >
                                                    <AlertTriangle className='size-2.5' />
                                                    {t('escalations.waitingEvidenceBadge')}
                                                </Badge>
                                            )}
                                        </div>

                                        {esc.reason && (
                                            <p className='line-clamp-2 text-[11px] text-muted-foreground'>
                                                {esc.reason}
                                            </p>
                                        )}

                                        <div className='flex items-center justify-between gap-2 pt-0.5'>
                                            <div className='flex min-w-0 items-center gap-2 text-[10px] text-muted-foreground'>
                                                <span className='truncate'>
                                                    {t('escalations.requestedBy', { staff: staffName })}
                                                </span>
                                                {evidencesCount > 0 && (
                                                    <span className='inline-flex shrink-0 items-center gap-0.5 font-mono'>
                                                        <Paperclip className='size-2.5' />
                                                        {evidencesCount}
                                                    </span>
                                                )}
                                            </div>

                                            <Button
                                                type='button'
                                                size='xs'
                                                variant={esc.readyForApproval ? 'default' : 'outline'}
                                                onClick={() => {
                                                    setOpen(false);
                                                    openReview(esc.id);
                                                }}
                                            >
                                                {t('escalations.reviewAction')}
                                            </Button>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </PopoverContent>
        </Popover>
    );
};
