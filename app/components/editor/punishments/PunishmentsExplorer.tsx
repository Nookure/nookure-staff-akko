import { AddEvidenceModal } from '@/components/editor/punishments/AddEvidenceModal';
import { CreatePunishmentModal } from '@/components/editor/punishments/CreatePunishmentModal';
import { PardonPunishmentDialog } from '@/components/editor/punishments/PardonPunishmentDialog';
import { PunishmentDetailModal } from '@/components/editor/punishments/PunishmentDetailModal';
import { PunishmentStatusBadge, PunishmentTypeBadge } from '@/components/editor/punishments/PunishmentTypeBadge';
import { PlayerIdentity } from '@/components/editor/shared/PlayerIdentity';
import { RelativeTime } from '@/components/editor/shared/RelativeTime';
import { StatCard } from '@/components/editor/shared/StatCard';
import { WidgetEmptyState } from '@/components/editor/shared/WidgetEmptyState';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { DataTable } from '@/components/ui/data-table/data-table';
import { DataTableColumnHeader } from '@/components/ui/data-table/data-table-column-header';
import type { DataTableFeatures } from '@/components/ui/data-table/data-table-features';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuGroup,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { useDaiana } from '@/hooks/daiana';
import { useTranslation } from '@/i18n/i18n';
import { downloadCsv, downloadJson } from '@/lib/export';
import { canViewEscalations, formatEscalationDuration } from '@/lib/escalation';
import {
    canUserPardonPunishment,
    formatTimeRemaining,
    isPunishmentEffectivelyActive,
    PUNISHMENT_TYPE_META,
    SELECTABLE_PUNISHMENT_TYPES,
} from '@/lib/punishment';
import { formatActionTimestamp, normalizeTimestampMs } from '@/lib/utils';
import {
    EscalationStatus,
    PendingEscalationQueryRequest,
    PendingEscalationQueryResponse,
    PunishmentQueryRequest,
    PunishmentQueryResponse,
    PunishmentType,
    type PendingEscalationEntry,
    type PunishmentEntry,
    type PunishmentPagination,
} from '@/protocol/punishment';
import { useEscalationStore } from '@/store/escalation-store';
import { usePunishmentStore } from '@/store/punishment-store';
import { useSettings } from '@/store/settings-store';
import { useUserStore } from '@/store/user-store';
import { createColumnHelper } from '@tanstack/react-table';
import {
    AlertTriangle,
    Ban,
    CheckCircle2,
    ChevronLeft,
    ChevronRight,
    Clock,
    Download,
    Eye,
    Gavel,
    Maximize2,
    MoreHorizontal,
    Paperclip,
    Plus,
    RefreshCw,
    RotateCcw,
    Search,
    ShieldAlert,
    ShieldCheck,
    SlidersHorizontal,
    User,
    X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router';

type StatusFilter = 'all' | 'active' | 'expired' | 'pendingEvidence' | 'pendingApproval';

interface PunishmentFilters {
    player: string;
    status: StatusFilter;
    onlyMine: boolean;
    type: 'all' | PunishmentType;
    punisher: string;
    targetIp: string;
    serverName: string;
}

const DEFAULT_FILTERS: PunishmentFilters = {
    player: '',
    status: 'all',
    onlyMine: false,
    type: 'all',
    punisher: '',
    targetIp: '',
    serverName: '',
};

const PAGE_SIZE_OPTIONS = [15, 25, 50] as const;
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const columnHelper = createColumnHelper<DataTableFeatures, PunishmentEntry>();

export const PunishmentsExplorer = () => {
    const { roomId } = useParams();
    const navigate = useNavigate();
    const [searchParams, setSearchParams] = useSearchParams();
    const { t } = useTranslation();
    const { timeFormat } = useSettings();
    const { serverApi, isAuthenticated } = useDaiana();

    const punishments = usePunishmentStore((state) => state.punishments);
    const pagination = usePunishmentStore((state) => state.pagination);
    const setPunishments = usePunishmentStore((state) => state.setPunishments);
    const pendingEscalations = useEscalationStore((state) => state.pendingEscalations);
    const setPendingEscalations = useEscalationStore((state) => state.setPendingEscalations);
    const openEscalationReview = useEscalationStore((state) => state.openReview);
    const currentUserUuid = useUserStore((state) => state.user.senderUuid);
    const currentUserUsername = useUserStore((state) => state.user.senderUsername);
    const isConsole = useUserStore((state) => state.isConsole);
    const hasPermission = useUserStore((state) => state.hasPermission);
    const userPermissions = useUserStore((state) => state.user.permissions);

    void userPermissions;
    const allowViewEscalations = canViewEscalations(hasPermission);
    const myPunisherName = isConsole() ? 'Web Console' : currentUserUsername.trim();

    const [draftFilters, setDraftFilters] = useState<PunishmentFilters>(DEFAULT_FILTERS);
    const [appliedFilters, setAppliedFilters] = useState<PunishmentFilters>(DEFAULT_FILTERS);
    const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState<number>(15);
    const [escalationPagination, setEscalationPagination] = useState<PunishmentPagination | null>(null);
    const [refreshNonce, setRefreshNonce] = useState(0);
    const [loading, setLoading] = useState(false);
    const [hasError, setHasError] = useState(false);

    // Modals
    const [createModalOpen, setCreateModalOpen] = useState(false);
    const [createInitialTarget, setCreateInitialTarget] = useState('');
    const [detailPunishment, setDetailPunishment] = useState<PunishmentEntry | null>(null);
    const [pardonPunishment, setPardonPunishment] = useState<PunishmentEntry | null>(null);
    const [evidencePunishment, setEvidencePunishment] = useState<PunishmentEntry | null>(null);

    const isPendingApprovalTab = appliedFilters.status === 'pendingApproval';

    // Support opening create modal via ?target=<username>
    useEffect(() => {
        const targetParam = searchParams.get('target');
        if (targetParam) {
            setCreateInitialTarget(targetParam);
            setCreateModalOpen(true);
            const next = new URLSearchParams(searchParams);
            next.delete('target');
            setSearchParams(next, { replace: true });
        }
    }, [searchParams, setSearchParams]);

    // Query punishments or pending escalations from server
    useEffect(() => {
        if (!serverApi || !isAuthenticated) return;

        let cancelled = false;
        setLoading(true);
        setHasError(false);

        const playerTrimmed = appliedFilters.player.trim();

        if (appliedFilters.status === 'pendingApproval') {
            if (!allowViewEscalations) {
                setLoading(false);
                return;
            }
            const req = PendingEscalationQueryRequest.create({
                status: EscalationStatus.ESCALATION_STATUS_PENDING,
                targetUuid: playerTrimmed && UUID_REGEX.test(playerTrimmed) ? playerTrimmed : undefined,
                requestedByUuid:
                    appliedFilters.onlyMine && !isConsole() && UUID_REGEX.test(currentUserUuid)
                        ? currentUserUuid
                        : undefined,
                page: Math.max(0, page - 1),
                pageSize,
            });
            serverApi
                .sendRequest(req, PendingEscalationQueryRequest, PendingEscalationQueryResponse)
                .then((res) => {
                    if (cancelled) return;
                    setPendingEscalations(res.escalations, res.pagination?.totalElements ?? res.escalations.length);
                    setEscalationPagination(res.pagination ?? null);
                })
                .catch((err) => {
                    if (cancelled) return;
                    console.error('Failed to query PendingEscalationQueryRequest:', err);
                    setHasError(true);
                })
                .finally(() => {
                    if (!cancelled) setLoading(false);
                });

            return () => {
                cancelled = true;
            };
        }

        const request = PunishmentQueryRequest.create({
            page,
            pageSize,
            playerUuid: playerTrimmed && UUID_REGEX.test(playerTrimmed) ? playerTrimmed : undefined,
            playerName: playerTrimmed && !UUID_REGEX.test(playerTrimmed) ? playerTrimmed : undefined,
            type: appliedFilters.type === 'all' ? undefined : appliedFilters.type,
            active:
                appliedFilters.status === 'active' || appliedFilters.status === 'pendingEvidence'
                    ? true
                    : appliedFilters.status === 'expired'
                      ? false
                      : undefined,
            requiresEvidence: appliedFilters.status === 'pendingEvidence' ? true : undefined,
            punisherName: appliedFilters.onlyMine
                ? myPunisherName || undefined
                : appliedFilters.punisher.trim() || undefined,
            targetIp: appliedFilters.targetIp.trim() || undefined,
            serverName: appliedFilters.serverName.trim() || undefined,
        });

        serverApi
            .sendRequest(request, PunishmentQueryRequest, PunishmentQueryResponse)
            .then((res) => {
                if (cancelled) return;
                setPunishments(res.punishments, res.pagination ?? null);
            })
            .catch((err) => {
                if (cancelled) return;
                console.error('Failed to query PunishmentQueryRequest:', err);
                setHasError(true);
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });

        return () => {
            cancelled = true;
        };
    }, [
        allowViewEscalations,
        appliedFilters,
        currentUserUuid,
        isAuthenticated,
        isConsole,
        myPunisherName,
        page,
        pageSize,
        refreshNonce,
        serverApi,
        setPendingEscalations,
        setPunishments,
    ]);

    const handleApplyFilters = (event: React.FormEvent) => {
        event.preventDefault();
        setPage(1);
        setAppliedFilters({ ...draftFilters });
    };

    const handleStatusChange = (status: StatusFilter) => {
        const next = { ...draftFilters, status };
        setDraftFilters(next);
        setAppliedFilters(next);
        setPage(1);
    };

    const handleToggleOnlyMine = () => {
        const next = { ...draftFilters, onlyMine: !draftFilters.onlyMine };
        setDraftFilters(next);
        setAppliedFilters(next);
        setPage(1);
    };

    const handleResetFilters = () => {
        setDraftFilters(DEFAULT_FILTERS);
        setAppliedFilters(DEFAULT_FILTERS);
        setPage(1);
    };

    const triggerRefresh = () => setRefreshNonce((n) => n + 1);

    const displayedPunishments = useMemo(() => {
        if (appliedFilters.status !== 'pendingEvidence') return punishments;
        return punishments.filter((p) => !p.pardonedAt && !p.pardonReason);
    }, [appliedFilters.status, punishments]);

    const activeCount = useMemo(
        () => punishments.filter((p) => isPunishmentEffectivelyActive(p)).length,
        [punishments]
    );
    const bansAndMutesCount = useMemo(
        () =>
            punishments.filter(
                (p) =>
                    p.type === PunishmentType.BAN ||
                    p.type === PunishmentType.TEMP_BAN ||
                    p.type === PunishmentType.IP_BAN ||
                    p.type === PunishmentType.MUTE ||
                    p.type === PunishmentType.TEMP_MUTE ||
                    p.type === PunishmentType.IP_MUTE
            ).length,
        [punishments]
    );
    const pendingEvidenceCount = useMemo(
        () => punishments.filter((p) => p.requiresEvidence && isPunishmentEffectivelyActive(p)).length,
        [punishments]
    );

    const filteredPendingEscalations = useMemo(() => {
        const playerQuery = appliedFilters.player.trim().toLowerCase();
        const staffQuery = appliedFilters.punisher.trim().toLowerCase();
        const serverQuery = appliedFilters.serverName.trim().toLowerCase();
        const myNameLower = myPunisherName.toLowerCase();
        const myUuidLower = currentUserUuid.toLowerCase();
        return pendingEscalations.filter((esc) => {
            if (appliedFilters.type !== 'all' && esc.sanctionType !== appliedFilters.type) return false;
            if (appliedFilters.onlyMine) {
                const matchUuid =
                    Boolean(myUuidLower) &&
                    Boolean(esc.requestedBy?.uuid) &&
                    esc.requestedBy!.uuid.toLowerCase() === myUuidLower;
                const matchName =
                    Boolean(myNameLower) &&
                    (esc.requestedBy?.username?.toLowerCase() === myNameLower ||
                        esc.requestedByName.toLowerCase() === myNameLower);
                if (!matchUuid && !matchName) return false;
            }
            if (playerQuery) {
                const matchPlayer =
                    esc.target?.username?.toLowerCase().includes(playerQuery) ||
                    esc.target?.uuid?.toLowerCase().includes(playerQuery);
                if (!matchPlayer) return false;
            }
            if (staffQuery) {
                const matchStaff =
                    esc.requestedBy?.username?.toLowerCase().includes(staffQuery) ||
                    esc.requestedByName.toLowerCase().includes(staffQuery);
                if (!matchStaff) return false;
            }
            if (serverQuery && !esc.serverName.toLowerCase().includes(serverQuery)) return false;
            return true;
        });
    }, [appliedFilters, currentUserUuid, myPunisherName, pendingEscalations]);

    const advancedCount = useMemo(() => {
        let count = 0;
        if (draftFilters.type !== 'all') count++;
        if (draftFilters.punisher.trim()) count++;
        if (draftFilters.targetIp.trim()) count++;
        if (draftFilters.serverName.trim()) count++;
        return count;
    }, [draftFilters]);

    const hasAnyFilter =
        Boolean(appliedFilters.player.trim()) ||
        appliedFilters.status !== 'all' ||
        appliedFilters.onlyMine ||
        appliedFilters.type !== 'all' ||
        Boolean(appliedFilters.punisher.trim()) ||
        Boolean(appliedFilters.targetIp.trim()) ||
        Boolean(appliedFilters.serverName.trim());

    const punishmentsBasePath = roomId ? `/editor/${roomId}/punishments` : '/editor/punishments';
    const canAddEvidence = hasPermission('nookure.staff.evidence');

    const columns = useMemo(
        () =>
            columnHelper.columns([
                columnHelper.accessor('id', {
                    id: 'id',
                    enableSorting: false,
                    header: t('punishments.table.id'),
                    cell: ({ row }) => (
                        <span className='font-mono text-xs text-muted-foreground'>#{row.original.id}</span>
                    ),
                    meta: { label: t('punishments.table.id') },
                }),
                columnHelper.accessor((row) => row.target?.username || row.targetIp || '', {
                    id: 'player',
                    enableSorting: false,
                    header: ({ column }) => (
                        <DataTableColumnHeader column={column} title={t('punishments.table.player')} />
                    ),
                    cell: ({ row }) => {
                        const p = row.original;
                        return (
                            <PlayerIdentity
                                username={p.target?.username || p.targetIp}
                                uuid={p.target?.uuid}
                                avatarSize='sm'
                                inspectable={Boolean(p.target?.username || p.target?.uuid)}
                            />
                        );
                    },
                    meta: { label: t('punishments.table.player') },
                }),
                columnHelper.accessor('type', {
                    id: 'type',
                    enableSorting: false,
                    header: t('punishments.table.type'),
                    cell: ({ row }) => (
                        <div className='flex flex-col gap-1'>
                            <PunishmentTypeBadge type={row.original.type} className='w-fit text-[11px]' />
                            <PunishmentStatusBadge punishment={row.original} />
                        </div>
                    ),
                    meta: { label: t('punishments.table.type') },
                }),
                columnHelper.accessor('reason', {
                    id: 'reason',
                    enableSorting: false,
                    header: t('punishments.table.reason'),
                    cell: ({ row }) => (
                        <div className='flex max-w-64 flex-col gap-0.5 text-xs'>
                            <span className='truncate font-medium text-foreground' title={row.original.reason}>
                                {row.original.reason}
                            </span>
                            {row.original.category && (
                                <Badge variant='secondary' className='w-fit text-[10px]'>
                                    {row.original.category}
                                </Badge>
                            )}
                        </div>
                    ),
                    meta: { label: t('punishments.table.reason') },
                }),
                columnHelper.accessor((row) => row.punisher?.username || row.punisherName, {
                    id: 'staff',
                    enableSorting: false,
                    header: t('punishments.table.staff'),
                    cell: ({ row }) => {
                        const p = row.original;
                        return (
                            <PlayerIdentity
                                username={p.punisher?.username || p.punisherName}
                                uuid={p.punisher?.uuid}
                                avatarSize='sm'
                                inspectable={Boolean(p.punisher?.uuid)}
                            />
                        );
                    },
                    meta: { label: t('punishments.table.staff') },
                }),
                columnHelper.accessor('createdAt', {
                    id: 'date',
                    enableSorting: false,
                    header: t('punishments.table.date'),
                    cell: ({ row }) => {
                        const p = row.original;
                        const remaining = formatTimeRemaining(p.expiresAt);
                        return (
                            <div className='flex flex-col text-xs'>
                                <span className='tabular-nums'>{formatActionTimestamp(p.createdAt)}</span>
                                <RelativeTime timestamp={normalizeTimestampMs(p.createdAt)} />
                                <span className='text-[10px] text-muted-foreground'>
                                    {remaining.isPermanent
                                        ? t('punishments.permanent')
                                        : remaining.isExpired
                                          ? t('punishments.expired')
                                          : t('punishments.expiresIn', { time: remaining.text })}
                                </span>
                            </div>
                        );
                    },
                    meta: { label: t('punishments.table.date') },
                }),
                columnHelper.display({
                    id: 'evidences',
                    header: t('punishments.table.evidenceCount'),
                    cell: ({ row }) => {
                        const count = row.original.evidences.length;
                        return (
                            <div className='flex items-center gap-1'>
                                <Badge
                                    variant={count > 0 ? 'secondary' : 'outline'}
                                    className='gap-1 font-mono text-[11px]'
                                >
                                    <Paperclip className='size-3' />
                                    {count}
                                </Badge>
                            </div>
                        );
                    },
                    meta: { label: t('punishments.table.evidenceCount') },
                }),
                columnHelper.display({
                    id: 'actions',
                    enableHiding: false,
                    cell: ({ row }) => {
                        const p = row.original;
                        const canPardon = canUserPardonPunishment(p, currentUserUuid, hasPermission);
                        return (
                            <div className='flex justify-end gap-1' onClick={(e) => e.stopPropagation()}>
                                <Button
                                    type='button'
                                    variant='ghost'
                                    size='icon-xs'
                                    title={t('punishments.openFullscreen')}
                                    onClick={() => navigate(`${punishmentsBasePath}/${p.id}`)}
                                >
                                    <Maximize2 className='size-3.5' />
                                </Button>
                                <DropdownMenu>
                                    <DropdownMenuTrigger
                                        render={<Button type='button' variant='ghost' size='icon-xs' />}
                                    >
                                        <span className='sr-only'>{t('punishments.table.actions')}</span>
                                        <MoreHorizontal className='size-4' />
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent align='end' className='w-48'>
                                        <DropdownMenuGroup>
                                            <DropdownMenuLabel>#{p.id}</DropdownMenuLabel>
                                            <DropdownMenuItem onClick={() => setDetailPunishment(p)}>
                                                <Eye className='size-3.5' />
                                                {t('common.details')}
                                            </DropdownMenuItem>
                                            <DropdownMenuItem
                                                onClick={() => navigate(`${punishmentsBasePath}/${p.id}`)}
                                            >
                                                <Maximize2 className='size-3.5' />
                                                {t('punishments.openFullscreen')}
                                            </DropdownMenuItem>
                                            {canAddEvidence && (
                                                <DropdownMenuItem onClick={() => setEvidencePunishment(p)}>
                                                    <Plus className='size-3.5' />
                                                    {t('punishments.evidence.uploadButton')}
                                                </DropdownMenuItem>
                                            )}
                                        </DropdownMenuGroup>
                                        {canPardon && (
                                            <>
                                                <DropdownMenuSeparator />
                                                <DropdownMenuItem onClick={() => setPardonPunishment(p)}>
                                                    <ShieldCheck className='size-3.5 text-emerald-600' />
                                                    {t('punishments.pardon')}
                                                </DropdownMenuItem>
                                            </>
                                        )}
                                    </DropdownMenuContent>
                                </DropdownMenu>
                            </div>
                        );
                    },
                }),
            ]),
        [canAddEvidence, currentUserUuid, hasPermission, navigate, punishmentsBasePath, t, timeFormat]
    );

    const totalPages = Math.max(1, pagination?.totalPages ?? 1);
    const totalElements = pagination?.totalElements ?? punishments.length;

    return (
        <div className='flex flex-col gap-4'>
            {/* Stats Grid */}
            <div className='grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4'>
                <StatCard
                    title={t('punishments.statsTotal')}
                    value={totalElements}
                    description={t('punishments.totalSummary', { count: totalElements })}
                    icon={<Gavel className='size-4' />}
                />
                <StatCard
                    title={t('punishments.statsActive')}
                    value={activeCount}
                    description={t('punishments.activeCount', { count: activeCount })}
                    icon={<ShieldAlert className='size-4 text-rose-500' />}
                />
                <StatCard
                    title={t('punishments.bansAndMutes')}
                    value={bansAndMutesCount}
                    description={t('punishments.statsBans')}
                    icon={<Ban className='size-4 text-amber-500' />}
                />
                <StatCard
                    title={t('punishments.evidencePending')}
                    value={pendingEvidenceCount}
                    description={
                        pendingEvidenceCount > 0
                            ? t('punishments.evidenceRequiredNotice', { count: pendingEvidenceCount })
                            : t('punishments.allClearNotice')
                    }
                    icon={<AlertTriangle className='size-4 text-amber-500' />}
                />
            </div>

            {/* Filter Toolbar Card */}
            <Card>
                <CardHeader>
                    <div className='flex flex-wrap items-center gap-2'>
                        <Gavel className='size-4 text-rose-500' />
                        <CardTitle className='text-base'>{t('punishments.title')}</CardTitle>
                        <Badge variant='secondary' className='font-mono text-[11px]'>
                            {totalElements}
                        </Badge>
                    </div>
                    <CardDescription>{t('punishments.subtitle')}</CardDescription>
                    <CardAction className='flex flex-wrap items-center gap-2'>
                        <DropdownMenu>
                            <DropdownMenuTrigger
                                render={
                                    <Button
                                        type='button'
                                        variant='outline'
                                        size='sm'
                                        disabled={punishments.length === 0}
                                    />
                                }
                            >
                                <Download className='size-3.5' />
                                Export
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align='end'>
                                <DropdownMenuItem
                                    onClick={() =>
                                        downloadJson(
                                            punishments,
                                            `punishments-${new Date().toISOString().slice(0, 10)}.json`
                                        )
                                    }
                                >
                                    JSON
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                    onClick={() =>
                                        downloadCsv(
                                            punishments.map((p) => ({
                                                id: p.id,
                                                target: p.target?.username || p.targetIp || '',
                                                targetUuid: p.target?.uuid || '',
                                                type: p.type,
                                                active: isPunishmentEffectivelyActive(p),
                                                reason: p.reason,
                                                category: p.category || '',
                                                staff: p.punisher?.username || p.punisherName,
                                                server: p.serverName,
                                                evidences: p.evidences.length,
                                                createdAt: new Date(normalizeTimestampMs(p.createdAt)).toISOString(),
                                            })),
                                            `punishments-${new Date().toISOString().slice(0, 10)}.csv`
                                        )
                                    }
                                >
                                    CSV
                                </DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>
                        <Button
                            type='button'
                            variant='outline'
                            size='sm'
                            onClick={triggerRefresh}
                            disabled={loading || !isAuthenticated}
                        >
                            <RefreshCw className={loading ? 'size-3.5 animate-spin' : 'size-3.5'} />
                            {t('punishments.refresh')}
                        </Button>
                        <Button
                            type='button'
                            size='sm'
                            variant='destructive'
                            onClick={() => {
                                setCreateInitialTarget('');
                                setCreateModalOpen(true);
                            }}
                            disabled={!isAuthenticated}
                        >
                            <Plus className='size-3.5' />
                            {t('punishments.createSanction')}
                        </Button>
                    </CardAction>
                </CardHeader>

                <CardContent className='flex flex-col gap-3'>
                    <div className='flex flex-wrap items-center justify-between gap-2'>
                        {/* Status Quick Pills */}
                        <div className='flex flex-wrap items-center gap-1.5'>
                            <Button
                                type='button'
                                size='sm'
                                variant={draftFilters.status === 'all' ? 'default' : 'outline'}
                                onClick={() => handleStatusChange('all')}
                                className='h-8 text-xs'
                            >
                                {t('punishments.allStatuses')}
                            </Button>
                            <Button
                                type='button'
                                size='sm'
                                variant={draftFilters.status === 'active' ? 'default' : 'outline'}
                                onClick={() => handleStatusChange('active')}
                                className='h-8 text-xs'
                            >
                                {t('punishments.statusActive')}
                            </Button>
                            <Button
                                type='button'
                                size='sm'
                                variant={draftFilters.status === 'expired' ? 'default' : 'outline'}
                                onClick={() => handleStatusChange('expired')}
                                className='h-8 text-xs'
                            >
                                {t('punishments.statusExpired')}
                            </Button>
                            <Button
                                type='button'
                                size='sm'
                                variant={draftFilters.status === 'pendingEvidence' ? 'default' : 'outline'}
                                onClick={() => handleStatusChange('pendingEvidence')}
                                className={
                                    draftFilters.status === 'pendingEvidence'
                                        ? 'h-8 gap-1.5 bg-amber-600 text-xs text-white hover:bg-amber-700'
                                        : 'h-8 gap-1.5 text-xs'
                                }
                            >
                                <AlertTriangle className='size-3.5' />
                                {t('punishments.pendingEvidenceOnly')}
                            </Button>
                            {allowViewEscalations && (
                                <Button
                                    type='button'
                                    size='sm'
                                    variant={draftFilters.status === 'pendingApproval' ? 'default' : 'outline'}
                                    onClick={() => handleStatusChange('pendingApproval')}
                                    className={
                                        draftFilters.status === 'pendingApproval'
                                            ? 'h-8 gap-1.5 bg-rose-600 text-xs text-white hover:bg-rose-700'
                                            : 'h-8 gap-1.5 text-xs'
                                    }
                                >
                                    <ShieldAlert className='size-3.5' />
                                    {t('punishments.pendingApprovalOnly')}
                                    {pendingEscalations.length > 0 && (
                                        <Badge
                                            variant={
                                                draftFilters.status === 'pendingApproval' ? 'secondary' : 'outline'
                                            }
                                            className='ml-0.5 h-4 px-1.5 text-[10px] tabular-nums'
                                        >
                                            {pendingEscalations.length}
                                        </Badge>
                                    )}
                                </Button>
                            )}
                            <Button
                                type='button'
                                size='sm'
                                variant={draftFilters.onlyMine ? 'default' : 'outline'}
                                onClick={handleToggleOnlyMine}
                                className='h-8 gap-1.5 text-xs'
                            >
                                <User className='size-3.5' />
                                {t('punishments.byMeOnly')}
                            </Button>
                        </div>

                        {/* Search + Advanced Toggle */}
                        <form onSubmit={handleApplyFilters} className='flex flex-wrap items-center gap-2'>
                            <div className='relative w-56'>
                                <Search className='pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground' />
                                <Input
                                    value={draftFilters.player}
                                    onChange={(e) => setDraftFilters((prev) => ({ ...prev, player: e.target.value }))}
                                    placeholder={t('punishments.userPlaceholder')}
                                    className='h-8 pr-7 pl-8 text-xs'
                                />
                                {draftFilters.player && (
                                    <button
                                        type='button'
                                        onClick={() => {
                                            const next = { ...draftFilters, player: '' };
                                            setDraftFilters(next);
                                            setAppliedFilters(next);
                                            setPage(1);
                                        }}
                                        className='absolute top-1/2 right-2 -translate-y-1/2 text-muted-foreground hover:text-foreground'
                                    >
                                        <X className='size-3.5' />
                                    </button>
                                )}
                            </div>

                            <Button
                                type='button'
                                size='sm'
                                variant={showAdvancedFilters ? 'secondary' : 'outline'}
                                onClick={() => setShowAdvancedFilters((prev) => !prev)}
                                className='h-8 gap-1.5 text-xs'
                            >
                                <SlidersHorizontal className='size-3.5' />
                                {t('punishments.advancedFilters')}
                                {advancedCount > 0 && (
                                    <Badge variant='secondary' className='h-4 px-1 font-mono text-[10px]'>
                                        {advancedCount}
                                    </Badge>
                                )}
                            </Button>

                            <Button
                                type='submit'
                                size='sm'
                                disabled={loading || !isAuthenticated}
                                className='h-8 text-xs'
                            >
                                <Search className='size-3.5' />
                                {t('punishments.applyFilters')}
                            </Button>

                            {hasAnyFilter && (
                                <Button
                                    type='button'
                                    variant='ghost'
                                    size='sm'
                                    onClick={handleResetFilters}
                                    className='h-8 gap-1 text-xs'
                                >
                                    <RotateCcw className='size-3.5' />
                                    {t('punishments.resetFilters')}
                                </Button>
                            )}
                        </form>
                    </div>

                    {showAdvancedFilters && (
                        <form
                            onSubmit={handleApplyFilters}
                            className='grid grid-cols-1 gap-3 rounded-lg border border-border/80 bg-muted/20 p-3 sm:grid-cols-2 lg:grid-cols-4'
                        >
                            <div className='flex flex-col gap-1.5'>
                                <Label htmlFor='pun-type' className='text-xs'>
                                    {t('punishments.modal.typeLabel')}
                                </Label>
                                <select
                                    id='pun-type'
                                    value={String(draftFilters.type)}
                                    onChange={(e) =>
                                        setDraftFilters((prev) => ({
                                            ...prev,
                                            type:
                                                e.target.value === 'all'
                                                    ? 'all'
                                                    : (Number(e.target.value) as PunishmentType),
                                        }))
                                    }
                                    className='h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-xs outline-none focus-visible:border-ring dark:bg-input/30'
                                >
                                    <option value='all'>{t('punishments.allTypes')}</option>
                                    {SELECTABLE_PUNISHMENT_TYPES.map((pType) => (
                                        <option key={pType} value={String(pType)}>
                                            {t(`punishments.types.${PUNISHMENT_TYPE_META[pType].key}` as const)}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className='flex flex-col gap-1.5'>
                                <Label htmlFor='pun-staff' className='text-xs'>
                                    {t('punishments.punisherFilter')}
                                </Label>
                                <Input
                                    id='pun-staff'
                                    value={draftFilters.punisher}
                                    onChange={(e) => setDraftFilters((prev) => ({ ...prev, punisher: e.target.value }))}
                                    placeholder={t('punishments.userPlaceholder')}
                                />
                            </div>

                            {hasPermission('nookure.staff.iplookup') && (
                                <div className='flex flex-col gap-1.5'>
                                    <Label htmlFor='pun-ip' className='text-xs'>
                                        {t('punishments.ipFilter')}
                                    </Label>
                                    <Input
                                        id='pun-ip'
                                        value={draftFilters.targetIp}
                                        onChange={(e) =>
                                            setDraftFilters((prev) => ({ ...prev, targetIp: e.target.value }))
                                        }
                                        placeholder='192.168.1.1'
                                    />
                                </div>
                            )}

                            <div className='flex flex-col gap-1.5'>
                                <Label htmlFor='pun-server' className='text-xs'>
                                    {t('punishments.serverFilter')}
                                </Label>
                                <Input
                                    id='pun-server'
                                    value={draftFilters.serverName}
                                    onChange={(e) =>
                                        setDraftFilters((prev) => ({ ...prev, serverName: e.target.value }))
                                    }
                                    placeholder={t('punishments.serverNodePlaceholder')}
                                />
                            </div>
                        </form>
                    )}
                </CardContent>
            </Card>

            {hasError && (
                <Alert variant='destructive'>
                    <AlertDescription>{t('dashboard.playerInspect.loadError')}</AlertDescription>
                </Alert>
            )}

            {/* Table Card */}
            <Card>
                <CardContent className='flex flex-col gap-4 pt-4'>
                    {isPendingApprovalTab ? (
                        loading && filteredPendingEscalations.length === 0 ? (
                            <div className='flex flex-col gap-2'>
                                {Array.from({ length: 5 }).map((_, idx) => (
                                    <Skeleton key={idx} className='h-16 w-full rounded-lg' />
                                ))}
                            </div>
                        ) : filteredPendingEscalations.length === 0 ? (
                            <WidgetEmptyState
                                icon={<ShieldCheck />}
                                title={t('escalations.emptyTitle')}
                                description={t('escalations.emptyDesc')}
                            />
                        ) : (
                            <div className='flex flex-col gap-2'>
                                {filteredPendingEscalations.map((esc) => {
                                    const targetName = esc.target?.username || t('common.unknown');
                                    const staffName =
                                        esc.requestedBy?.username || esc.requestedByName || t('common.system');
                                    const duration = formatEscalationDuration(esc.durationSeconds);
                                    const evidencesCount = esc.triggerWarn?.evidences?.length ?? 0;

                                    return (
                                        <div
                                            key={esc.id}
                                            onClick={() => openEscalationReview(esc.id)}
                                            className='flex cursor-pointer flex-wrap items-center justify-between gap-3 rounded-lg border border-border/70 bg-card/70 px-4 py-3 text-xs transition-colors hover:border-border hover:bg-accent/40'
                                        >
                                            <div className='flex min-w-0 flex-1 flex-wrap items-center gap-3'>
                                                <PlayerIdentity
                                                    username={targetName}
                                                    uuid={esc.target?.uuid}
                                                    avatarSize='sm'
                                                    showUuid
                                                    inspectable
                                                />
                                                <div className='flex min-w-0 flex-1 flex-col gap-1'>
                                                    <div className='flex flex-wrap items-center gap-1.5'>
                                                        <PunishmentTypeBadge type={esc.sanctionType} />
                                                        <Badge
                                                            variant='outline'
                                                            className='h-5 gap-1 px-1.5 font-mono text-[10px]'
                                                        >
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
                                                        <span className='text-[11px] text-muted-foreground'>
                                                            {t('escalations.categoryWarns', {
                                                                category: esc.category,
                                                                count: esc.warnCount,
                                                            })}
                                                        </span>
                                                    </div>
                                                    {esc.reason && (
                                                        <p className='truncate text-xs text-foreground'>{esc.reason}</p>
                                                    )}
                                                    <div className='flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground'>
                                                        <span>
                                                            {t('escalations.requestedBy', { staff: staffName })}
                                                        </span>
                                                        {esc.serverName && (
                                                            <span className='font-mono'>{esc.serverName}</span>
                                                        )}
                                                        <span className='inline-flex items-center gap-0.5 font-mono'>
                                                            <Paperclip className='size-3' />
                                                            {evidencesCount}
                                                        </span>
                                                    </div>
                                                </div>
                                            </div>

                                            <div
                                                className='flex shrink-0 items-center gap-3'
                                                onClick={(e) => e.stopPropagation()}
                                            >
                                                <RelativeTime timestamp={normalizeTimestampMs(esc.createdAt)} />
                                                <Button
                                                    type='button'
                                                    size='xs'
                                                    variant={esc.readyForApproval ? 'default' : 'outline'}
                                                    onClick={() => openEscalationReview(esc.id)}
                                                >
                                                    {t('escalations.reviewAction')}
                                                </Button>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )
                    ) : loading && displayedPunishments.length === 0 ? (
                        <div className='flex flex-col gap-2'>
                            {Array.from({ length: 6 }).map((_, idx) => (
                                <Skeleton key={idx} className='h-12 w-full rounded-lg' />
                            ))}
                        </div>
                    ) : (
                        <DataTable
                            columns={columns}
                            data={displayedPunishments}
                            ariaLabel={t('punishments.title')}
                            pageSize={pageSize}
                            showPagination={false}
                            showViewOptions
                            onRowClick={(p) => setDetailPunishment(p)}
                            emptyState={
                                <WidgetEmptyState
                                    icon={<Gavel />}
                                    title={
                                        hasAnyFilter
                                            ? t('punishments.noResultsTitle')
                                            : t('punishments.noPunishmentsTitle')
                                    }
                                    description={
                                        hasAnyFilter
                                            ? t('punishments.noResultsDesc')
                                            : t('punishments.noPunishmentsDesc')
                                    }
                                />
                            }
                        />
                    )}

                    {/* Server Pagination */}
                    <div className='flex flex-wrap items-center justify-between gap-3 border-t pt-3 text-xs'>
                        <div className='flex items-center gap-2 text-muted-foreground'>
                            <span>{t('actions.pageSize')}:</span>
                            <select
                                aria-label={t('actions.pageSize')}
                                value={String(pageSize)}
                                onChange={(e) => {
                                    setPageSize(Number(e.target.value));
                                    setPage(1);
                                }}
                                className='h-7 rounded-md border border-input bg-transparent px-2 text-xs text-foreground outline-none dark:bg-input/30'
                            >
                                {PAGE_SIZE_OPTIONS.map((size) => (
                                    <option key={size} value={String(size)}>
                                        {size}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className='flex items-center gap-2'>
                            <span className='text-muted-foreground tabular-nums'>
                                {t('punishments.pageInfo', {
                                    current: page,
                                    total: isPendingApprovalTab
                                        ? Math.max(1, escalationPagination?.totalPages ?? 1)
                                        : totalPages,
                                })}
                            </span>
                            <div className='flex items-center gap-1'>
                                <Button
                                    type='button'
                                    variant='outline'
                                    size='sm'
                                    disabled={
                                        loading ||
                                        !(isPendingApprovalTab
                                            ? escalationPagination?.hasPrevious
                                            : pagination?.hasPrevious)
                                    }
                                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                                >
                                    <ChevronLeft className='size-3.5' />
                                    {t('punishments.previous')}
                                </Button>
                                <Button
                                    type='button'
                                    variant='outline'
                                    size='sm'
                                    disabled={
                                        loading ||
                                        !(isPendingApprovalTab ? escalationPagination?.hasNext : pagination?.hasNext)
                                    }
                                    onClick={() => setPage((p) => p + 1)}
                                >
                                    {t('punishments.next')}
                                    <ChevronRight className='size-3.5' />
                                </Button>
                            </div>
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* Modals */}
            <CreatePunishmentModal
                open={createModalOpen}
                onOpenChange={setCreateModalOpen}
                initialTarget={createInitialTarget}
                onCreated={triggerRefresh}
            />

            <PunishmentDetailModal
                punishment={detailPunishment}
                open={Boolean(detailPunishment)}
                onOpenChange={(open) => !open && setDetailPunishment(null)}
                onRefresh={triggerRefresh}
            />

            <PardonPunishmentDialog
                punishment={pardonPunishment}
                open={Boolean(pardonPunishment)}
                onOpenChange={(open) => !open && setPardonPunishment(null)}
                onPardoned={triggerRefresh}
            />

            <AddEvidenceModal
                punishment={evidencePunishment}
                open={Boolean(evidencePunishment)}
                onOpenChange={(open) => !open && setEvidencePunishment(null)}
                onAdded={triggerRefresh}
            />
        </div>
    );
};
