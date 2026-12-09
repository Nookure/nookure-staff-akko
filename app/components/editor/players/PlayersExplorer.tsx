import { PlayerDetailModal } from '@/components/editor/players/PlayerDetailModal';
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
import PlayerAvatar from '@/components/user/PlayerAvatar';
import { useDaiana } from '@/hooks/daiana';
import { useTranslation } from '@/i18n/i18n';
import { downloadCsv, downloadJson } from '@/lib/export';
import { canSeeNotes, canSeePunishments, formatPlaytimeSeconds } from '@/lib/player';
import { formatActionFullDate, normalizeTimestampMs } from '@/lib/utils';
import {
    PlayerQueryRequest,
    PlayerQueryResponse,
    PlayerSortBy,
    type OfflinePlayerSummary,
} from '@/protocol/player';
import { useGlobalModalsStore } from '@/store/player-inspect-store';
import { usePlayerStore } from '@/store/player-store';
import { useServerStore } from '@/store/server-store';
import { useUserStore } from '@/store/user-store';
import { IconEyeOff, IconShield, IconSnowflake } from '@tabler/icons-react';
import { createColumnHelper, type ColumnDef } from '@tanstack/react-table';
import {
    ArrowUpDown,
    Ban,
    ChevronLeft,
    ChevronRight,
    Clock,
    Download,
    Eye,
    Gavel,
    Lock,
    Maximize2,
    MoreHorizontal,
    RefreshCw,
    RotateCcw,
    Search,
    ShieldAlert,
    SlidersHorizontal,
    StickyNote,
    UserCheck,
    Users,
    VolumeX,
    X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router';

type OnlineFilter = 'all' | 'online' | 'offline';

interface PlayerFilters {
    query: string;
    onlineFilter: OnlineFilter;
    bannedOnly: boolean;
    mutedOnly: boolean;
    hasNotes: boolean;
    ipAddress: string;
    lastLoginFrom: string;
    lastLoginTo: string;
    sortBy: PlayerSortBy;
}

const DEFAULT_FILTERS: PlayerFilters = {
    query: '',
    onlineFilter: 'all',
    bannedOnly: false,
    mutedOnly: false,
    hasNotes: false,
    ipAddress: '',
    lastLoginFrom: '',
    lastLoginTo: '',
    sortBy: PlayerSortBy.LAST_LOGIN_DESC,
};

const PAGE_SIZE_OPTIONS = [15, 25, 50] as const;

const columnHelper = createColumnHelper<DataTableFeatures, OfflinePlayerSummary>();

function parseDateTimeLocalMs(value: string): number | undefined {
    if (!value) return undefined;
    const ms = Date.parse(value);
    return Number.isNaN(ms) ? undefined : ms;
}

export const PlayersExplorer = () => {
    const { roomId } = useParams();
    const navigate = useNavigate();
    const { t } = useTranslation();
    const { serverApi, isAuthenticated } = useDaiana();

    const players = usePlayerStore((state) => state.players);
    const pagination = usePlayerStore((state) => state.pagination);
    const setPlayers = usePlayerStore((state) => state.setPlayers);
    const onlinePlayersCount = useServerStore((state) => state.players.length);
    const openCreatePunishment = useGlobalModalsStore((state) => state.openCreatePunishment);

    const hasPermission = useUserStore((state) => state.hasPermission);
    const userPermissions = useUserStore((state) => state.user.permissions);

    void userPermissions;
    const allowPlayerList =
        hasPermission('nookure.staff.player-list') ||
        hasPermission('nookure.staff') ||
        hasPermission('nookure.staff.admin');
    const allowIpLookup = hasPermission('nookure.staff.iplookup');
    const allowPunishments = canSeePunishments(hasPermission);
    const allowNotes = canSeeNotes(hasPermission);

    const [draftFilters, setDraftFilters] = useState<PlayerFilters>(DEFAULT_FILTERS);
    const [appliedFilters, setAppliedFilters] = useState<PlayerFilters>(DEFAULT_FILTERS);
    const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState<number>(15);
    const [refreshNonce, setRefreshNonce] = useState(0);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // Modal state: first open player in modal, with option to expand to full screen
    const [modalTarget, setModalTarget] = useState<{
        uuid?: string | null;
        username?: string | null;
        summary?: OfflinePlayerSummary | null;
    } | null>(null);

    const playersBasePath = roomId ? `/editor/${roomId}/players` : '/editor/players';

    // Debounce search text & IP input for responsive search
    useEffect(() => {
        const timer = setTimeout(() => {
            setAppliedFilters((prev) => {
                if (
                    prev.query === draftFilters.query &&
                    prev.ipAddress === draftFilters.ipAddress &&
                    prev.lastLoginFrom === draftFilters.lastLoginFrom &&
                    prev.lastLoginTo === draftFilters.lastLoginTo
                ) {
                    return prev;
                }
                setPage(1);
                return {
                    ...prev,
                    query: draftFilters.query,
                    ipAddress: draftFilters.ipAddress,
                    lastLoginFrom: draftFilters.lastLoginFrom,
                    lastLoginTo: draftFilters.lastLoginTo,
                };
            });
        }, 300);
        return () => clearTimeout(timer);
    }, [draftFilters.ipAddress, draftFilters.lastLoginFrom, draftFilters.lastLoginTo, draftFilters.query]);

    // Fetch players via 0x1F PlayerQueryRequest
    useEffect(() => {
        if (!serverApi || !isAuthenticated || !allowPlayerList) return;

        let cancelled = false;
        setLoading(true);
        setError(null);

        const req = PlayerQueryRequest.create({
            query: appliedFilters.query.trim() || undefined,
            ipAddress: allowIpLookup && appliedFilters.ipAddress.trim() ? appliedFilters.ipAddress.trim() : undefined,
            onlineOnly:
                appliedFilters.onlineFilter === 'online'
                    ? true
                    : appliedFilters.onlineFilter === 'offline'
                      ? false
                      : undefined,
            bannedOnly: allowPunishments && appliedFilters.bannedOnly ? true : undefined,
            mutedOnly: allowPunishments && appliedFilters.mutedOnly ? true : undefined,
            hasNotes: allowNotes && appliedFilters.hasNotes ? true : undefined,
            lastLoginFrom: parseDateTimeLocalMs(appliedFilters.lastLoginFrom),
            lastLoginTo: parseDateTimeLocalMs(appliedFilters.lastLoginTo),
            sortBy: appliedFilters.sortBy,
            page,
            pageSize,
        });

        serverApi
            .sendRequest(req, PlayerQueryRequest, PlayerQueryResponse)
            .then((res) => {
                if (cancelled) return;
                setPlayers(res.players, res.pagination ?? null);
            })
            .catch((err) => {
                console.error('Failed to query PlayerQueryRequest:', err);
                if (!cancelled) {
                    setError(err instanceof Error ? err.message : t('playersPage.table.loadError'));
                }
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });

        return () => {
            cancelled = true;
        };
    }, [
        allowIpLookup,
        allowNotes,
        allowPlayerList,
        allowPunishments,
        appliedFilters,
        isAuthenticated,
        page,
        pageSize,
        refreshNonce,
        serverApi,
        setPlayers,
        t,
    ]);

    const updateImmediateFilter = <K extends keyof PlayerFilters>(key: K, value: PlayerFilters[K]) => {
        setDraftFilters((prev) => ({ ...prev, [key]: value }));
        setAppliedFilters((prev) => ({ ...prev, [key]: value }));
        setPage(1);
    };

    const hasActiveFilters = useMemo(() => {
        return (
            appliedFilters.query.trim().length > 0 ||
            appliedFilters.onlineFilter !== 'all' ||
            appliedFilters.bannedOnly ||
            appliedFilters.mutedOnly ||
            appliedFilters.hasNotes ||
            (allowIpLookup && appliedFilters.ipAddress.trim().length > 0) ||
            appliedFilters.lastLoginFrom.length > 0 ||
            appliedFilters.lastLoginTo.length > 0 ||
            appliedFilters.sortBy !== PlayerSortBy.LAST_LOGIN_DESC
        );
    }, [allowIpLookup, appliedFilters]);

    const handleResetFilters = () => {
        setDraftFilters(DEFAULT_FILTERS);
        setAppliedFilters(DEFAULT_FILTERS);
        setPage(1);
    };

    const handleOpenModal = (player: OfflinePlayerSummary) => {
        setModalTarget({
            uuid: player.uuid,
            username: player.username,
            summary: player,
        });
    };

    const handleOpenFullscreen = (player: OfflinePlayerSummary) => {
        navigate(`${playersBasePath}/${encodeURIComponent(player.uuid || player.username)}`);
    };

    const pageStats = useMemo(() => {
        let banned = 0;
        let muted = 0;
        let withNotes = 0;
        for (const p of players) {
            if (p.isBanned) banned++;
            if (p.isMuted) muted++;
            if (p.notesCount > 0) withNotes++;
        }
        return { banned, muted, withNotes };
    }, [players]);

    const handleExport = (format: 'csv' | 'json') => {
        const rows = players.map((p) => {
            const base: Record<string, unknown> = {
                id: p.id,
                uuid: p.uuid,
                username: p.username,
                online: p.online,
                isStaff: p.isStaff,
                isBanned: p.isBanned,
                isMuted: p.isMuted,
                activeWarningsCount: p.activeWarningsCount,
                totalPunishmentsCount: p.totalPunishmentsCount,
                notesCount: p.notesCount,
                totalPlaytimeSeconds: p.totalPlaytimeSeconds,
                firstLogin: p.firstLogin ? new Date(normalizeTimestampMs(p.firstLogin)).toISOString() : '',
                lastLogin: p.lastLogin ? new Date(normalizeTimestampMs(p.lastLogin)).toISOString() : '',
            };
            if (allowIpLookup) {
                base.lastIp = p.lastIp ?? '';
                base.firstIp = p.firstIp ?? '';
            }
            return base;
        });

        const filename = `players-page-${page}`;
        if (format === 'csv') {
            downloadCsv(rows, `${filename}.csv`);
        } else {
            downloadJson(rows, `${filename}.json`);
        }
    };

    const sortOptions: { value: PlayerSortBy; label: string }[] = [
        { value: PlayerSortBy.LAST_LOGIN_DESC, label: t('playersPage.sort.lastLoginDesc') },
        { value: PlayerSortBy.LAST_LOGIN_ASC, label: t('playersPage.sort.lastLoginAsc') },
        { value: PlayerSortBy.FIRST_LOGIN_DESC, label: t('playersPage.sort.firstLoginDesc') },
        { value: PlayerSortBy.FIRST_LOGIN_ASC, label: t('playersPage.sort.firstLoginAsc') },
        { value: PlayerSortBy.USERNAME_ASC, label: t('playersPage.sort.usernameAsc') },
        { value: PlayerSortBy.USERNAME_DESC, label: t('playersPage.sort.usernameDesc') },
    ];

    const currentSortLabel =
        sortOptions.find((o) => o.value === appliedFilters.sortBy)?.label ?? t('playersPage.sort.lastLoginDesc');

    const columns = useMemo(
        () => [
            columnHelper.accessor('username', {
                header: ({ column }) => (
                    <DataTableColumnHeader column={column} title={t('playersPage.table.player')} />
                ),
                cell: ({ row }) => {
                    const p = row.original;
                    const shortUuid = p.uuid ? `${p.uuid.slice(0, 8)}...` : '';
                    return (
                        <div className='flex min-w-44 items-center gap-2.5'>
                            <PlayerAvatar
                                uuid={p.uuid}
                                username={p.username}
                                size='sm'
                                showStatus
                                isOnline={p.online}
                                statusTitle={p.online ? t('common.online') : t('common.offline')}
                            />
                            <div className='min-w-0 flex-1'>
                                <div className='flex flex-wrap items-center gap-1'>
                                    <span className='truncate text-xs font-semibold text-foreground'>
                                        {p.username || t('common.unknown')}
                                    </span>
                                    {p.isStaff && (
                                        <Badge
                                            variant='outline'
                                            className='h-4 gap-0.5 border-amber-500/30 bg-amber-500/10 px-1 text-[9px] font-semibold text-amber-600 dark:text-amber-400'
                                        >
                                            <IconShield className='size-2.5' />
                                            {t('players.staffBadge')}
                                        </Badge>
                                    )}
                                    {p.vanished && (
                                        <Badge
                                            variant='outline'
                                            className='h-4 gap-0.5 border-purple-500/30 bg-purple-500/10 px-1 text-[9px] text-purple-600 dark:text-purple-400'
                                        >
                                            <IconEyeOff className='size-2.5' />
                                        </Badge>
                                    )}
                                    {p.frozen && (
                                        <Badge
                                            variant='outline'
                                            className='h-4 gap-0.5 border-cyan-500/40 bg-cyan-500/10 px-1 text-[9px] text-cyan-600 dark:text-cyan-400'
                                        >
                                            <IconSnowflake className='size-2.5' />
                                        </Badge>
                                    )}
                                </div>
                                {shortUuid && (
                                    <div className='truncate font-mono text-[10px] text-muted-foreground'>
                                        {shortUuid}
                                    </div>
                                )}
                            </div>
                        </div>
                    );
                },
            }),
            columnHelper.display({
                id: 'status',
                header: () => <span className='text-xs'>{t('playersPage.table.status')}</span>,
                cell: ({ row }) => {
                    const p = row.original;
                    return (
                        <div className='flex flex-wrap items-center gap-1'>
                            <Badge
                                variant='outline'
                                className={
                                    p.online
                                        ? 'h-5 border-emerald-500/40 bg-emerald-500/10 px-1.5 text-[10px] text-emerald-600 dark:text-emerald-400'
                                        : 'h-5 px-1.5 text-[10px] text-muted-foreground'
                                }
                            >
                                {p.online ? t('common.online') : t('common.offline')}
                            </Badge>
                            {p.isBanned && (
                                <Badge
                                    variant='outline'
                                    className='h-5 gap-0.5 border-rose-500/40 bg-rose-500/10 px-1.5 text-[10px] text-rose-600 dark:text-rose-400'
                                >
                                    <Ban className='size-2.5' />
                                    {t('playersPage.table.bannedBadge')}
                                </Badge>
                            )}
                            {p.isMuted && (
                                <Badge
                                    variant='outline'
                                    className='h-5 gap-0.5 border-orange-500/40 bg-orange-500/10 px-1.5 text-[10px] text-orange-600 dark:text-orange-400'
                                >
                                    <VolumeX className='size-2.5' />
                                    {t('playersPage.table.mutedBadge')}
                                </Badge>
                            )}
                            {p.activeWarningsCount > 0 && (
                                <Badge
                                    variant='outline'
                                    className='h-5 border-amber-500/40 bg-amber-500/10 px-1.5 text-[10px] text-amber-600 dark:text-amber-400'
                                >
                                    {t('playersPage.table.warningsCount', { count: p.activeWarningsCount })}
                                </Badge>
                            )}
                        </div>
                    );
                },
            }),
            columnHelper.accessor('totalPlaytimeSeconds', {
                header: ({ column }) => (
                    <DataTableColumnHeader column={column} title={t('playersPage.table.playtime')} />
                ),
                cell: ({ row }) => (
                    <span className='inline-flex items-center gap-1 font-mono text-xs text-muted-foreground tabular-nums'>
                        <Clock className='size-3 opacity-70' />
                        {formatPlaytimeSeconds(row.original.totalPlaytimeSeconds)}
                    </span>
                ),
            }),
            columnHelper.accessor('totalPunishmentsCount', {
                header: ({ column }) => (
                    <DataTableColumnHeader column={column} title={t('playersPage.table.punishments')} />
                ),
                cell: ({ row }) => {
                    const count = row.original.totalPunishmentsCount;
                    return (
                        <Badge
                            variant={count > 0 ? 'secondary' : 'outline'}
                            className='font-mono text-[11px] tabular-nums'
                        >
                            {count}
                        </Badge>
                    );
                },
            }),
            columnHelper.accessor('notesCount', {
                header: ({ column }) => <DataTableColumnHeader column={column} title={t('playersPage.table.notes')} />,
                cell: ({ row }) => {
                    const count = row.original.notesCount;
                    return (
                        <Badge
                            variant={count > 0 ? 'secondary' : 'outline'}
                            className='gap-1 font-mono text-[11px] tabular-nums'
                        >
                            <StickyNote className='size-3 opacity-70' />
                            {count}
                        </Badge>
                    );
                },
            }),
            columnHelper.accessor('lastLogin', {
                header: ({ column }) => (
                    <DataTableColumnHeader column={column} title={t('playersPage.table.lastLogin')} />
                ),
                cell: ({ row }) =>
                    row.original.lastLogin > 0 ? (
                        <span
                            className='text-xs text-muted-foreground tabular-nums'
                            title={formatActionFullDate(row.original.lastLogin)}
                        >
                            <RelativeTime timestamp={normalizeTimestampMs(row.original.lastLogin)} />
                        </span>
                    ) : (
                        <span className='text-xs text-muted-foreground'>—</span>
                    ),
            }),
            columnHelper.accessor('firstLogin', {
                header: ({ column }) => (
                    <DataTableColumnHeader column={column} title={t('playersPage.table.firstLogin')} />
                ),
                cell: ({ row }) =>
                    row.original.firstLogin > 0 ? (
                        <span
                            className='text-xs text-muted-foreground tabular-nums'
                            title={formatActionFullDate(row.original.firstLogin)}
                        >
                            <RelativeTime timestamp={normalizeTimestampMs(row.original.firstLogin)} />
                        </span>
                    ) : (
                        <span className='text-xs text-muted-foreground'>—</span>
                    ),
            }),
            ...(allowIpLookup
                ? [
                      columnHelper.accessor('lastIp', {
                          header: () => <span className='text-xs'>{t('playersPage.table.ip')}</span>,
                          cell: ({ row }) => (
                              <span className='font-mono text-xs text-muted-foreground'>
                                  {row.original.lastIp || '—'}
                              </span>
                          ),
                      }),
                  ]
                : []),
            columnHelper.display({
                id: 'actions',
                header: () => <span className='sr-only'>{t('playersPage.table.actions')}</span>,
                cell: ({ row }) => {
                    const p = row.original;
                    return (
                        <div className='flex justify-end' onClick={(e) => e.stopPropagation()}>
                            <DropdownMenu>
                                <DropdownMenuTrigger
                                    render={
                                        <Button type='button' variant='ghost' size='icon-xs'>
                                            <MoreHorizontal className='size-4' />
                                            <span className='sr-only'>{t('playersPage.table.actions')}</span>
                                        </Button>
                                    }
                                />
                                <DropdownMenuContent align='end' className='w-48'>
                                    <DropdownMenuGroup>
                                        <DropdownMenuLabel>{p.username}</DropdownMenuLabel>
                                        <DropdownMenuItem onClick={() => handleOpenModal(p)}>
                                            <Eye className='size-3.5' />
                                            {t('playersPage.table.viewModal')}
                                        </DropdownMenuItem>
                                        <DropdownMenuItem onClick={() => handleOpenFullscreen(p)}>
                                            <Maximize2 className='size-3.5' />
                                            {t('playersPage.table.viewFullscreen')}
                                        </DropdownMenuItem>
                                        <DropdownMenuSeparator />
                                        <DropdownMenuItem
                                            onClick={() => openCreatePunishment({ target: p.username })}
                                            className='text-destructive focus:text-destructive'
                                        >
                                            <Gavel className='size-3.5' />
                                            {t('playersPage.table.sanction')}
                                        </DropdownMenuItem>
                                    </DropdownMenuGroup>
                                </DropdownMenuContent>
                            </DropdownMenu>
                        </div>
                    );
                },
            }),
        ] as ColumnDef<DataTableFeatures, OfflinePlayerSummary>[],
        [allowIpLookup, openCreatePunishment, t]
    );

    if (!allowPlayerList) {
        return (
            <Card>
                <CardContent className='py-12'>
                    <WidgetEmptyState
                        icon={<Lock />}
                        title={t('playersPage.table.noPermissionTitle')}
                        description={t('playersPage.table.noPermissionDesc')}
                    />
                </CardContent>
            </Card>
        );
    }

    const totalElements = pagination?.totalElements ?? players.length;
    const totalPages = Math.max(1, pagination?.totalPages ?? 1);

    return (
        <div className='flex flex-1 flex-col gap-4'>
            {/* KPI Summary Row */}
            <div className='grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4'>
                <StatCard
                    title={t('playersPage.stats.totalPlayers')}
                    value={totalElements}
                    description={t('playersPage.stats.totalPlayersDesc')}
                    icon={<Users className='size-4' />}
                />
                <StatCard
                    title={t('playersPage.stats.onlineNow')}
                    value={onlinePlayersCount}
                    description={t('playersPage.stats.onlineNowDesc')}
                    icon={<UserCheck className='size-4 text-emerald-500' />}
                />
                <StatCard
                    title={t('playersPage.stats.sanctionedOnPage')}
                    value={pageStats.banned + pageStats.muted}
                    description={t('playersPage.stats.sanctionedOnPageDesc', {
                        banned: pageStats.banned,
                        muted: pageStats.muted,
                    })}
                    icon={<ShieldAlert className='size-4 text-rose-500' />}
                />
                <StatCard
                    title={t('playersPage.stats.notedOnPage')}
                    value={pageStats.withNotes}
                    description={t('playersPage.stats.notedOnPageDesc')}
                    icon={<StickyNote className='size-4 text-amber-500' />}
                />
            </div>

            {/* Explorer Card */}
            <Card>
                <CardHeader className='border-b border-border/60 pb-4'>
                    <div>
                        <CardTitle className='text-base'>{t('playersPage.title')}</CardTitle>
                        <CardDescription>{t('playersPage.description')}</CardDescription>
                    </div>
                    <CardAction className='flex flex-wrap items-center gap-2'>
                        <DropdownMenu>
                            <DropdownMenuTrigger
                                render={
                                    <Button type='button' variant='outline' size='xs' disabled={players.length === 0}>
                                        <Download className='size-3.5' />
                                        <span className='hidden sm:inline'>Export</span>
                                    </Button>
                                }
                            />
                            <DropdownMenuContent align='end'>
                                <DropdownMenuItem onClick={() => handleExport('csv')}>
                                    {t('playersPage.exportCsv')}
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => handleExport('json')}>
                                    {t('playersPage.exportJson')}
                                </DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>

                        <Button
                            type='button'
                            variant='outline'
                            size='xs'
                            onClick={() => setRefreshNonce((n) => n + 1)}
                            disabled={loading}
                        >
                            <RefreshCw className={`size-3.5 ${loading ? 'animate-spin' : ''}`} />
                            <span className='hidden sm:inline'>{t('playersPage.refresh')}</span>
                        </Button>
                    </CardAction>
                </CardHeader>

                <CardContent className='space-y-4 pt-4'>
                    {/* Search + Quick Filters + Sort Toolbar */}
                    <div className='flex flex-col gap-3'>
                        <div className='flex flex-wrap items-center gap-2'>
                            {/* Main search input */}
                            <div className='relative min-w-56 flex-1'>
                                <Search className='pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground' />
                                <Input
                                    value={draftFilters.query}
                                    onChange={(e) => setDraftFilters((prev) => ({ ...prev, query: e.target.value }))}
                                    placeholder={t('playersPage.searchPlaceholder')}
                                    className='h-8 pl-8 pr-8 text-xs'
                                />
                                {draftFilters.query && (
                                    <button
                                        type='button'
                                        onClick={() => updateImmediateFilter('query', '')}
                                        className='absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground'
                                    >
                                        <X className='size-3.5' />
                                    </button>
                                )}
                            </div>

                            {/* Sort selector */}
                            <DropdownMenu>
                                <DropdownMenuTrigger
                                    render={
                                        <Button type='button' variant='outline' size='xs' className='h-8 gap-1.5'>
                                            <ArrowUpDown className='size-3.5' />
                                            <span className='max-w-44 truncate'>{currentSortLabel}</span>
                                        </Button>
                                    }
                                />
                                <DropdownMenuContent align='end' className='w-56'>
                                    <DropdownMenuGroup>
                                        <DropdownMenuLabel>{t('playersPage.sort.label')}</DropdownMenuLabel>
                                        <DropdownMenuSeparator />
                                        {sortOptions.map((opt) => (
                                            <DropdownMenuItem
                                                key={opt.value}
                                                onClick={() => updateImmediateFilter('sortBy', opt.value)}
                                                className={
                                                    appliedFilters.sortBy === opt.value ? 'bg-accent font-medium' : ''
                                                }
                                            >
                                                {opt.label}
                                            </DropdownMenuItem>
                                        ))}
                                    </DropdownMenuGroup>
                                </DropdownMenuContent>
                            </DropdownMenu>

                            {/* Advanced filters toggle */}
                            <Button
                                type='button'
                                variant={showAdvancedFilters ? 'secondary' : 'outline'}
                                size='xs'
                                className='h-8 gap-1.5'
                                onClick={() => setShowAdvancedFilters((v) => !v)}
                            >
                                <SlidersHorizontal className='size-3.5' />
                                {t('playersPage.advancedFilters')}
                            </Button>

                            {hasActiveFilters && (
                                <Button
                                    type='button'
                                    variant='ghost'
                                    size='xs'
                                    className='h-8 gap-1 text-muted-foreground'
                                    onClick={handleResetFilters}
                                >
                                    <RotateCcw className='size-3.5' />
                                    {t('playersPage.resetFilters')}
                                </Button>
                            )}
                        </div>

                        {/* Quick filter pills */}
                        <div className='flex flex-wrap items-center gap-1.5'>
                            {(
                                [
                                    ['all', t('playersPage.filters.all')],
                                    ['online', t('playersPage.filters.online')],
                                    ['offline', t('playersPage.filters.offline')],
                                ] as const
                            ).map(([key, label]) => (
                                <Button
                                    key={key}
                                    type='button'
                                    size='xs'
                                    variant={appliedFilters.onlineFilter === key ? 'default' : 'outline'}
                                    onClick={() => updateImmediateFilter('onlineFilter', key)}
                                >
                                    {label}
                                </Button>
                            ))}

                            {allowPunishments && (
                                <>
                                    <Button
                                        type='button'
                                        size='xs'
                                        variant={appliedFilters.bannedOnly ? 'destructive' : 'outline'}
                                        onClick={() =>
                                            updateImmediateFilter('bannedOnly', !appliedFilters.bannedOnly)
                                        }
                                    >
                                        <Ban className='size-3' />
                                        {t('playersPage.filters.banned')}
                                    </Button>
                                    <Button
                                        type='button'
                                        size='xs'
                                        variant={appliedFilters.mutedOnly ? 'secondary' : 'outline'}
                                        onClick={() => updateImmediateFilter('mutedOnly', !appliedFilters.mutedOnly)}
                                    >
                                        <VolumeX className='size-3' />
                                        {t('playersPage.filters.muted')}
                                    </Button>
                                </>
                            )}

                            {allowNotes && (
                                <Button
                                    type='button'
                                    size='xs'
                                    variant={appliedFilters.hasNotes ? 'secondary' : 'outline'}
                                    onClick={() => updateImmediateFilter('hasNotes', !appliedFilters.hasNotes)}
                                >
                                    <StickyNote className='size-3' />
                                    {t('playersPage.filters.withNotes')}
                                </Button>
                            )}
                        </div>

                        {/* Advanced Filters Collapsible Panel */}
                        {showAdvancedFilters && (
                            <div className='grid grid-cols-1 gap-3 rounded-lg border border-border/70 bg-muted/20 p-3 sm:grid-cols-3'>
                                {allowIpLookup && (
                                    <div className='space-y-1'>
                                        <Label htmlFor='filter-player-ip' className='text-[11px]'>
                                            {t('playersPage.table.ip')}
                                        </Label>
                                        <Input
                                            id='filter-player-ip'
                                            value={draftFilters.ipAddress}
                                            onChange={(e) =>
                                                setDraftFilters((prev) => ({ ...prev, ipAddress: e.target.value }))
                                            }
                                            placeholder={t('playersPage.ipPlaceholder')}
                                            className='h-8 font-mono text-xs'
                                        />
                                    </div>
                                )}
                                <div className='space-y-1'>
                                    <Label htmlFor='filter-last-login-from' className='text-[11px]'>
                                        {t('playersPage.lastLoginFrom')}
                                    </Label>
                                    <Input
                                        id='filter-last-login-from'
                                        type='datetime-local'
                                        value={draftFilters.lastLoginFrom}
                                        onChange={(e) =>
                                            setDraftFilters((prev) => ({ ...prev, lastLoginFrom: e.target.value }))
                                        }
                                        className='h-8 text-xs'
                                    />
                                </div>
                                <div className='space-y-1'>
                                    <Label htmlFor='filter-last-login-to' className='text-[11px]'>
                                        {t('playersPage.lastLoginTo')}
                                    </Label>
                                    <Input
                                        id='filter-last-login-to'
                                        type='datetime-local'
                                        value={draftFilters.lastLoginTo}
                                        onChange={(e) =>
                                            setDraftFilters((prev) => ({ ...prev, lastLoginTo: e.target.value }))
                                        }
                                        className='h-8 text-xs'
                                    />
                                </div>
                            </div>
                        )}
                    </div>

                    {error && (
                        <Alert variant='destructive'>
                            <AlertDescription>{error}</AlertDescription>
                        </Alert>
                    )}

                    {/* Table */}
                    {loading && players.length === 0 ? (
                        <div className='space-y-2'>
                            {Array.from({ length: 6 }).map((_, i) => (
                                <Skeleton key={i} className='h-12 w-full rounded-lg' />
                            ))}
                        </div>
                    ) : (
                        <DataTable
                            columns={columns}
                            data={players}
                            ariaLabel={t('playersPage.title')}
                            pageSize={pageSize}
                            showPagination={false}
                            showViewOptions
                            onRowClick={handleOpenModal}
                            emptyState={
                                <WidgetEmptyState
                                    icon={<Users />}
                                    title={t('playersPage.table.noResultsTitle')}
                                    description={t('playersPage.table.noResultsDesc')}
                                />
                            }
                        />
                    )}

                    {/* Server-side Pagination */}
                    <div className='flex flex-wrap items-center justify-between gap-3 border-t border-border/60 pt-3 text-xs text-muted-foreground'>
                        <div className='flex items-center gap-2'>
                            <span className='tabular-nums'>
                                {t('playersPage.stats.totalPlayers')}: <strong className='text-foreground'>{totalElements}</strong>
                            </span>
                            <div className='flex items-center gap-1'>
                                {PAGE_SIZE_OPTIONS.map((size) => (
                                    <Button
                                        key={size}
                                        type='button'
                                        size='xs'
                                        variant={pageSize === size ? 'secondary' : 'ghost'}
                                        className='h-6 px-2 text-[11px]'
                                        onClick={() => {
                                            setPageSize(size);
                                            setPage(1);
                                        }}
                                    >
                                        {size}
                                    </Button>
                                ))}
                            </div>
                        </div>

                        <div className='flex items-center gap-2'>
                            <Button
                                type='button'
                                variant='outline'
                                size='xs'
                                disabled={page <= 1 || loading}
                                onClick={() => setPage((p) => Math.max(1, p - 1))}
                            >
                                <ChevronLeft className='size-3.5' />
                            </Button>
                            <span className='tabular-nums'>
                                {page} / {totalPages}
                            </span>
                            <Button
                                type='button'
                                variant='outline'
                                size='xs'
                                disabled={!pagination?.hasNext || loading}
                                onClick={() => setPage((p) => p + 1)}
                            >
                                <ChevronRight className='size-3.5' />
                            </Button>
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* Player Detail Modal (with option to expand to full screen) */}
            <PlayerDetailModal
                playerUuid={modalTarget?.uuid}
                playerName={modalTarget?.username}
                initialSummary={modalTarget?.summary}
                open={Boolean(modalTarget)}
                onOpenChange={(open) => {
                    if (!open) setModalTarget(null);
                }}
                onSelectPlayer={(next) =>
                    setModalTarget({
                        uuid: next.uuid,
                        username: next.username,
                        summary: null,
                    })
                }
            />
        </div>
    );
};
