import { ActionBadge } from '@/components/editor/actions/ActionBadge';
import ActionDetailDialog from '@/components/editor/actions/ActionDetailDialog';
import { PlayerNotesSection } from '@/components/editor/players/PlayerNotesSection';
import { PunishmentDetailModal } from '@/components/editor/punishments/PunishmentDetailModal';
import { PunishmentStatusBadge, PunishmentTypeBadge } from '@/components/editor/punishments/PunishmentTypeBadge';
import { RelativeTime } from '@/components/editor/shared/RelativeTime';
import { WidgetEmptyState } from '@/components/editor/shared/WidgetEmptyState';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import PlayerAvatar from '@/components/user/PlayerAvatar';
import { useDaiana } from '@/hooks/daiana';
import { useTranslation } from '@/i18n/i18n';
import {
    canSeeActions,
    canSeeAlts,
    canSeeInventories,
    canSeeNotes,
    canSeePunishments,
    canSeeStats,
    formatPlaytimeSeconds,
    isUuid,
} from '@/lib/player';
import { formatActionFullDate, formatLocation, normalizeTimestampMs } from '@/lib/utils';
import type { ActionEntry } from '@/protocol/action';
import {
    InventoryQueryRequest,
    InventoryQueryResponse,
    SnapshotReason,
    type InventorySnapshotEntry,
} from '@/protocol/inventory';
import {
    AltAccountStatus,
    PlayerProfileRequest,
    PlayerProfileResponse,
    type OfflinePlayerSummary,
    type PlayerProfile,
} from '@/protocol/player';
import type { PunishmentEntry } from '@/protocol/punishment';
import { useGlobalModalsStore } from '@/store/player-inspect-store';
import { usePlayerStore } from '@/store/player-store';
import { useUserStore } from '@/store/user-store';
import {
    IconCheck,
    IconClock,
    IconCopy,
    IconEyeOff,
    IconNetwork,
    IconShield,
    IconSnowflake,
    IconUser,
} from '@tabler/icons-react';
import {
    Activity,
    ArrowLeft,
    Backpack,
    Ban,
    Clock,
    Gavel,
    Globe,
    Lock,
    MapPin,
    Maximize2,
    RefreshCw,
    ShieldCheck,
    StickyNote,
    Users,
    VolumeX,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';

type ProfileTab = 'notes' | 'punishments' | 'activity' | 'alts' | 'inventories';

export interface PlayerDetailViewProps {
    playerUuid?: string | null;
    playerName?: string | null;
    initialSummary?: OfflinePlayerSummary | null;
    variant: 'modal' | 'page';
    onCloseModal?: () => void;
    onSelectPlayer?: (player: { uuid?: string | null; username?: string | null }) => void;
}

function formatSnapshotReason(reason: SnapshotReason): string {
    switch (reason) {
        case SnapshotReason.DEATH:
            return 'Death';
        case SnapshotReason.JOIN:
            return 'Join';
        case SnapshotReason.QUIT:
            return 'Quit';
        case SnapshotReason.WORLD_CHANGE:
            return 'World Change';
        case SnapshotReason.COMMAND_CLEAR:
            return 'Clear';
        case SnapshotReason.STAFF_MODIFIED:
            return 'Staff Modified';
        case SnapshotReason.CONTAINER_TRANSACTION:
            return 'Container';
        case SnapshotReason.PERIODIC:
            return 'Periodic';
        case SnapshotReason.CUSTOM:
            return 'Custom';
        default:
            return 'Unknown';
    }
}

export const PlayerDetailView = ({
    playerUuid,
    playerName,
    initialSummary,
    variant,
    onCloseModal,
    onSelectPlayer,
}: PlayerDetailViewProps) => {
    const { roomId } = useParams();
    const navigate = useNavigate();
    const { t } = useTranslation();
    const { serverApi, isAuthenticated } = useDaiana();

    const hasPermission = useUserStore((state) => state.hasPermission);
    const userPermissions = useUserStore((state) => state.user.permissions);
    const openCreatePunishment = useGlobalModalsStore((state) => state.openCreatePunishment);
    const setProfileInStore = usePlayerStore((state) => state.setProfile);

    const normalizedLookupUuid = useMemo(() => {
        const candidate = playerUuid?.trim() || initialSummary?.uuid?.trim() || '';
        return isUuid(candidate) ? candidate.toLowerCase() : '';
    }, [initialSummary?.uuid, playerUuid]);

    const cachedProfile = usePlayerStore((state) =>
        normalizedLookupUuid ? state.profilesByUuid[normalizedLookupUuid] : undefined
    );

    void userPermissions;
    const allowIpLookup = hasPermission('nookure.staff.iplookup');
    const allowNotes = canSeeNotes(hasPermission);
    const allowPunishments = canSeePunishments(hasPermission);
    const allowAlts = canSeeAlts(hasPermission);
    const allowStats = canSeeStats(hasPermission);
    const allowActions = canSeeActions(hasPermission);
    const allowInventories = canSeeInventories(hasPermission);

    const [profile, setProfile] = useState<PlayerProfile | null>(cachedProfile ?? null);
    const [loading, setLoading] = useState(false);
    const [notFound, setNotFound] = useState(false);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [activeTab, setActiveTab] = useState<ProfileTab>(allowNotes ? 'notes' : 'activity');
    const [copiedField, setCopiedField] = useState<'uuid' | 'username' | 'lastIp' | 'firstIp' | null>(null);

    // Sub-dialogs
    const [selectedAction, setSelectedAction] = useState<ActionEntry | undefined>(undefined);
    const [selectedPunishment, setSelectedPunishment] = useState<PunishmentEntry | null>(null);

    // Lazy-loaded inventories tab
    const [inventories, setInventories] = useState<InventorySnapshotEntry[]>([]);
    const [inventoriesLoaded, setInventoriesLoaded] = useState(false);
    const [inventoriesLoading, setInventoriesLoading] = useState(false);
    const [inventoriesError, setInventoriesError] = useState(false);

    const targetKey = `${normalizedLookupUuid}|${(playerName || initialSummary?.username || '').toLowerCase()}`;
    const activeTargetKeyRef = useRef(targetKey);

    // Sync cached profile updates (e.g. real-time PlayerNoteNotification)
    useEffect(() => {
        if (cachedProfile) {
            setProfile(cachedProfile);
        }
    }, [cachedProfile]);

    const fetchProfile = useCallback(async () => {
        if (!serverApi || !isAuthenticated) return;
        const uuidParam = normalizedLookupUuid || undefined;
        const nameParam = !uuidParam ? playerName?.trim() || initialSummary?.username?.trim() || undefined : undefined;
        if (!uuidParam && !nameParam) return;

        const requestTargetKey = targetKey;
        setLoading(true);
        setErrorMessage(null);
        setNotFound(false);

        try {
            const req = PlayerProfileRequest.create({
                playerUuid: uuidParam,
                playerName: nameParam,
                includePunishments: true,
                includeActivity: true,
                includeNotes: true,
                includeAlts: true,
                includeInventoryCount: true,
                recentLimit: variant === 'page' ? 50 : 15,
            });
            const res = await serverApi.sendRequest(req, PlayerProfileRequest, PlayerProfileResponse);
            if (activeTargetKeyRef.current !== requestTargetKey) return;

            if (!res.found || !res.profile) {
                setNotFound(true);
                setErrorMessage(res.errorMessage ?? null);
                setProfile(null);
                return;
            }

            setProfile(res.profile);
            setProfileInStore(res.profile);
        } catch (err) {
            console.error('Failed to fetch PlayerProfileRequest:', err);
            if (activeTargetKeyRef.current !== requestTargetKey) return;
            setErrorMessage(err instanceof Error ? err.message : t('playerProfile.loadError'));
        } finally {
            if (activeTargetKeyRef.current === requestTargetKey) {
                setLoading(false);
            }
        }
    }, [
        initialSummary?.username,
        isAuthenticated,
        normalizedLookupUuid,
        playerName,
        serverApi,
        setProfileInStore,
        t,
        targetKey,
        variant,
    ]);

    // Reset & load profile when player changes
    useEffect(() => {
        activeTargetKeyRef.current = targetKey;
        setInventories([]);
        setInventoriesLoaded(false);
        setInventoriesLoading(false);
        setInventoriesError(false);
        setSelectedAction(undefined);
        setSelectedPunishment(null);
        setCopiedField(null);
        setProfile(cachedProfile ?? null);
        void fetchProfile();
    }, [fetchProfile, targetKey]);

    // Lazy-load inventories when the Inventories tab is selected
    useEffect(() => {
        if (activeTab !== 'inventories' || !allowInventories || inventoriesLoaded || !serverApi || !isAuthenticated) {
            return;
        }
        const summaryUuid = profile?.summary?.uuid || normalizedLookupUuid;
        const summaryName = profile?.summary?.username || playerName || initialSummary?.username;
        if (!summaryUuid && !summaryName) return;

        let cancelled = false;
        setInventoriesLoading(true);
        setInventoriesError(false);

        const req = InventoryQueryRequest.create({
            playerUuid: summaryUuid || undefined,
            playerName: !summaryUuid ? summaryName || undefined : undefined,
            page: 1,
            pageSize: variant === 'page' ? 25 : 10,
        });

        serverApi
            .sendRequest(req, InventoryQueryRequest, InventoryQueryResponse)
            .then((res) => {
                if (cancelled) return;
                setInventories(res.snapshots);
                setInventoriesLoaded(true);
            })
            .catch((err) => {
                console.error('Failed to fetch InventoryQueryRequest:', err);
                if (!cancelled) {
                    setInventoriesError(true);
                    setInventoriesLoaded(true);
                }
            })
            .finally(() => {
                if (!cancelled) setInventoriesLoading(false);
            });

        return () => {
            cancelled = true;
        };
    }, [
        activeTab,
        allowInventories,
        initialSummary?.username,
        inventoriesLoaded,
        isAuthenticated,
        normalizedLookupUuid,
        playerName,
        profile?.summary?.username,
        profile?.summary?.uuid,
        serverApi,
        variant,
    ]);

    const summary = profile?.summary ?? initialSummary ?? null;
    const displayName = summary?.username || playerName || t('common.unknown');
    const displayUuid = summary?.uuid || (isUuid(playerUuid) ? playerUuid! : '');
    const playersBasePath = roomId ? `/editor/${roomId}/players` : '/editor/players';
    const fullscreenIdentifier = displayUuid || displayName;
    const fullscreenUrl = `${playersBasePath}/${encodeURIComponent(fullscreenIdentifier)}`;

    const handleCopy = (text: string, field: 'uuid' | 'username' | 'lastIp' | 'firstIp') => {
        navigator.clipboard.writeText(text);
        setCopiedField(field);
        setTimeout(() => setCopiedField(null), 2000);
    };

    const handleOpenAlt = (altUuid?: string, altUsername?: string) => {
        if (!altUuid && !altUsername) return;
        if (variant === 'page') {
            navigate(`${playersBasePath}/${encodeURIComponent(altUuid || altUsername || '')}`);
            return;
        }
        if (onSelectPlayer) {
            onSelectPlayer({ uuid: altUuid, username: altUsername });
        } else {
            onCloseModal?.();
            navigate(`${playersBasePath}/${encodeURIComponent(altUuid || altUsername || '')}`);
        }
    };

    const getAltStatusBadge = (status: AltAccountStatus) => {
        switch (status) {
            case AltAccountStatus.ALT_APPROVED:
                return (
                    <Badge
                        variant='outline'
                        className='border-emerald-500/40 bg-emerald-500/10 text-[10px] text-emerald-600 dark:text-emerald-400'
                    >
                        {t('playerProfile.alts.statusApproved')}
                    </Badge>
                );
            case AltAccountStatus.ALT_BANNED:
                return (
                    <Badge
                        variant='outline'
                        className='border-rose-500/40 bg-rose-500/10 text-[10px] text-rose-600 dark:text-rose-400'
                    >
                        {t('playerProfile.alts.statusBanned')}
                    </Badge>
                );
            case AltAccountStatus.ALT_PENDING:
                return (
                    <Badge
                        variant='outline'
                        className='border-amber-500/40 bg-amber-500/10 text-[10px] text-amber-600 dark:text-amber-400'
                    >
                        {t('playerProfile.alts.statusPending')}
                    </Badge>
                );
            default:
                return (
                    <Badge variant='outline' className='text-[10px]'>
                        {t('playerProfile.alts.statusUnknown')}
                    </Badge>
                );
        }
    };

    if (notFound && !loading) {
        return (
            <Card className={variant === 'page' ? 'mx-auto w-full max-w-xl' : 'border-0 shadow-none'}>
                <CardContent className='flex flex-col items-center gap-4 py-10'>
                    <WidgetEmptyState
                        icon={<Users />}
                        title={t('playerProfile.notFound')}
                        description={t('playerProfile.notFoundDesc', { id: playerUuid || playerName || '?' })}
                    />
                    {variant === 'page' ? (
                        <Button
                            variant='outline'
                            size='sm'
                            render={
                                <Link to={playersBasePath}>
                                    <ArrowLeft className='size-3.5' />
                                    {t('playerProfile.backToList')}
                                </Link>
                            }
                        />
                    ) : (
                        onCloseModal && (
                            <Button type='button' variant='outline' size='sm' onClick={onCloseModal}>
                                {t('common.close')}
                            </Button>
                        )
                    )}
                </CardContent>
            </Card>
        );
    }

    const totalPlaytime = profile?.activity?.totalPlaytimeSeconds ?? summary?.totalPlaytimeSeconds ?? 0;
    const nonAfkPlaytime = profile?.activity?.nonAfkPlaytimeSeconds ?? summary?.nonAfkPlaytimeSeconds ?? 0;
    const totalSessions = profile?.activity?.totalSessions ?? 0;
    const avgSession = profile?.activity?.averageSessionDurationSeconds ?? 0;
    const totalPunishments = profile?.punishments?.totalPunishmentsCount ?? summary?.totalPunishmentsCount ?? 0;
    const activeWarnings = profile?.punishments?.activeWarningsCount ?? summary?.activeWarningsCount ?? 0;
    const activeWarningPoints = profile?.punishments?.activeWarningPoints ?? 0;
    const totalNotes = profile?.totalNotes ?? summary?.notesCount ?? 0;
    const altsCount = profile?.alts.length ?? 0;
    const inventoriesCount = profile?.inventorySnapshotsCount;

    return (
        <div className={variant === 'page' ? 'mx-auto flex w-full max-w-7xl flex-col gap-5' : 'flex flex-col gap-4'}>
            {/* Top Bar (Page back button / Modal header actions) */}
            {variant === 'page' && (
                <div className='flex flex-wrap items-center justify-between gap-2'>
                    <Button
                        variant='outline'
                        size='sm'
                        render={
                            <Link to={playersBasePath}>
                                <ArrowLeft className='size-3.5' />
                                {t('playerProfile.backToList')}
                            </Link>
                        }
                    />
                    <div className='flex items-center gap-2'>
                        <Button
                            type='button'
                            variant='outline'
                            size='sm'
                            onClick={() => void fetchProfile()}
                            disabled={loading}
                        >
                            <RefreshCw className={`size-3.5 ${loading ? 'animate-spin' : ''}`} />
                            {t('playersPage.refresh')}
                        </Button>
                        <Button
                            type='button'
                            variant='destructive'
                            size='sm'
                            onClick={() => openCreatePunishment({ target: displayName })}
                        >
                            <Gavel className='size-3.5' />
                            {t('dashboard.playerInspect.sanctionPlayer')}
                        </Button>
                    </div>
                </div>
            )}

            {/* Player Identity Header */}
            <div
                className={
                    variant === 'page'
                        ? 'rounded-xl border border-border/80 bg-card p-5 shadow-xs'
                        : 'border-b border-border/70 pr-6 pb-4'
                }
            >
                <div className='flex flex-wrap items-start justify-between gap-4'>
                    <div className='flex min-w-0 items-start gap-3.5'>
                        <PlayerAvatar
                            uuid={displayUuid}
                            username={displayName}
                            size='xl'
                            rounded='lg'
                            showStatus
                            isOnline={Boolean(summary?.online)}
                            statusTitle={summary?.online ? t('common.online') : t('common.offline')}
                        />
                        <div className='min-w-0 flex-1'>
                            <div className='flex flex-wrap items-center gap-1.5'>
                                <h2 className='truncate text-lg font-semibold tracking-tight'>{displayName}</h2>
                                <Badge
                                    variant='outline'
                                    className={
                                        summary?.online
                                            ? 'h-5 border-emerald-500/40 bg-emerald-500/10 px-1.5 text-[10px] font-medium text-emerald-600 dark:text-emerald-400'
                                            : 'h-5 px-1.5 text-[10px] text-muted-foreground'
                                    }
                                >
                                    {summary?.online ? t('common.online') : t('common.offline')}
                                </Badge>
                                {summary?.isStaff && (
                                    <Badge
                                        variant='outline'
                                        className='h-5 gap-1 border-amber-500/30 bg-amber-500/10 px-1.5 text-[10px] font-semibold text-amber-600 dark:text-amber-400'
                                    >
                                        <IconShield className='size-3' />
                                        {t('players.staffBadge')}
                                    </Badge>
                                )}
                                {summary?.staffMode && (
                                    <Badge
                                        variant='outline'
                                        className='h-5 border-blue-500/30 bg-blue-500/10 px-1.5 text-[10px] font-medium text-blue-600 dark:text-blue-400'
                                    >
                                        Staff Mode
                                    </Badge>
                                )}
                                {summary?.vanished && (
                                    <Badge
                                        variant='outline'
                                        className='h-5 gap-1 border-purple-500/30 bg-purple-500/10 px-1.5 text-[10px] font-medium text-purple-600 dark:text-purple-400'
                                    >
                                        <IconEyeOff className='size-3' />
                                        {t('players.vanishedBadge')}
                                    </Badge>
                                )}
                                {summary?.frozen && (
                                    <Badge
                                        variant='outline'
                                        className='h-5 gap-1 border-cyan-500/40 bg-cyan-500/10 px-1.5 text-[10px] font-medium text-cyan-600 dark:text-cyan-400'
                                    >
                                        <IconSnowflake className='size-3' />
                                        {t('playersPage.table.frozenBadge')}
                                    </Badge>
                                )}
                                {summary?.isBanned && (
                                    <Badge
                                        variant='outline'
                                        className='h-5 gap-1 border-rose-500/40 bg-rose-500/10 px-1.5 text-[10px] font-semibold text-rose-600 dark:text-rose-400'
                                    >
                                        <Ban className='size-3' />
                                        {t('playersPage.table.bannedBadge')}
                                    </Badge>
                                )}
                                {summary?.isMuted && (
                                    <Badge
                                        variant='outline'
                                        className='h-5 gap-1 border-orange-500/40 bg-orange-500/10 px-1.5 text-[10px] font-semibold text-orange-600 dark:text-orange-400'
                                    >
                                        <VolumeX className='size-3' />
                                        {t('playersPage.table.mutedBadge')}
                                    </Badge>
                                )}
                            </div>

                            {profile?.currentWorld && (
                                <div className='mt-1 flex items-center gap-1 text-xs text-muted-foreground'>
                                    <Globe className='size-3.5' />
                                    <span className='font-mono'>
                                        {t('playerProfile.currentWorld', { world: profile.currentWorld })}
                                    </span>
                                </div>
                            )}

                            {/* Quick Copy Chips */}
                            <div className='mt-2.5 flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground'>
                                {displayUuid && (
                                    <button
                                        type='button'
                                        onClick={() => handleCopy(displayUuid, 'uuid')}
                                        className='inline-flex items-center gap-1 rounded-md border border-border/70 bg-muted/40 px-2 py-0.5 font-mono transition-colors hover:bg-accent hover:text-foreground'
                                        title={t('common.copyUuid')}
                                    >
                                        <span className='max-w-52 truncate'>{displayUuid}</span>
                                        {copiedField === 'uuid' ? (
                                            <IconCheck className='size-3 text-emerald-500' />
                                        ) : (
                                            <IconCopy className='size-3' />
                                        )}
                                    </button>
                                )}
                                <button
                                    type='button'
                                    onClick={() => handleCopy(displayName, 'username')}
                                    className='inline-flex items-center gap-1 rounded-md border border-border/70 bg-muted/40 px-2 py-0.5 transition-colors hover:bg-accent hover:text-foreground'
                                    title={t('common.copyUsername')}
                                >
                                    <IconUser className='size-3' />
                                    <span>
                                        {copiedField === 'username' ? t('common.copied') : t('common.copyUsername')}
                                    </span>
                                </button>
                                {allowIpLookup && summary?.lastIp && (
                                    <button
                                        type='button'
                                        onClick={() => handleCopy(summary.lastIp!, 'lastIp')}
                                        className='inline-flex items-center gap-1 rounded-md border border-border/70 bg-muted/40 px-2 py-0.5 font-mono transition-colors hover:bg-accent hover:text-foreground'
                                        title={t('playerProfile.lastIp')}
                                    >
                                        <IconNetwork className='size-3' />
                                        <span>{summary.lastIp}</span>
                                        {copiedField === 'lastIp' ? (
                                            <IconCheck className='size-3 text-emerald-500' />
                                        ) : (
                                            <IconCopy className='size-3' />
                                        )}
                                    </button>
                                )}
                                {allowIpLookup && summary?.firstIp && summary.firstIp !== summary.lastIp && (
                                    <button
                                        type='button'
                                        onClick={() => handleCopy(summary.firstIp!, 'firstIp')}
                                        className='inline-flex items-center gap-1 rounded-md border border-border/70 bg-muted/30 px-2 py-0.5 font-mono transition-colors hover:bg-accent hover:text-foreground'
                                        title={t('playerProfile.firstIp')}
                                    >
                                        <span className='text-[10px] uppercase opacity-70'>1st:</span>
                                        <span>{summary.firstIp}</span>
                                        {copiedField === 'firstIp' ? (
                                            <IconCheck className='size-3 text-emerald-500' />
                                        ) : (
                                            <IconCopy className='size-3' />
                                        )}
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Modal quick actions: Open Full Screen + Sanction */}
                    {variant === 'modal' && (
                        <div className='flex flex-wrap items-center gap-2'>
                            <Button
                                type='button'
                                variant='outline'
                                size='xs'
                                render={
                                    <Link to={fullscreenUrl} onClick={() => onCloseModal?.()}>
                                        <Maximize2 className='size-3.5' />
                                        {t('playerProfile.openFullscreen')}
                                    </Link>
                                }
                            />
                            <Button
                                type='button'
                                variant='destructive'
                                size='xs'
                                onClick={() => {
                                    onCloseModal?.();
                                    openCreatePunishment({ target: displayName });
                                }}
                            >
                                <Gavel className='size-3.5' />
                                {t('dashboard.playerInspect.sanctionPlayer')}
                            </Button>
                        </div>
                    )}
                </div>
            </div>

            {errorMessage && (
                <Alert variant='destructive'>
                    <AlertDescription>{errorMessage}</AlertDescription>
                </Alert>
            )}

            {/* Loading skeleton when no profile data yet */}
            {loading && !profile ? (
                <div className='space-y-4'>
                    <div className='grid grid-cols-2 gap-3 sm:grid-cols-4'>
                        {Array.from({ length: 4 }).map((_, i) => (
                            <Skeleton key={i} className='h-20 w-full rounded-lg' />
                        ))}
                    </div>
                    <Skeleton className='h-64 w-full rounded-lg' />
                </div>
            ) : (
                <>
                    {/* Active Ban / Active Mute banners */}
                    {(profile?.punishments?.activeBan || profile?.punishments?.activeMute) && (
                        <div className='grid grid-cols-1 gap-2.5 md:grid-cols-2'>
                            {profile.punishments.activeBan && (
                                <Alert variant='destructive' className='flex items-start justify-between gap-3'>
                                    <div className='min-w-0 flex-1'>
                                        <AlertTitle className='flex items-center gap-1.5 text-xs font-semibold'>
                                            <Ban className='size-3.5' />
                                            {t('playerProfile.activeBanTitle')}
                                        </AlertTitle>
                                        <AlertDescription className='mt-1 truncate text-xs'>
                                            {profile.punishments.activeBan.reason}
                                        </AlertDescription>
                                    </div>
                                    <Button
                                        type='button'
                                        variant='outline'
                                        size='xs'
                                        className='shrink-0'
                                        onClick={() => setSelectedPunishment(profile.punishments!.activeBan!)}
                                    >
                                        {t('playerProfile.viewPunishment')}
                                    </Button>
                                </Alert>
                            )}
                            {profile.punishments.activeMute && (
                                <Alert className='flex items-start justify-between gap-3 border-orange-500/40 bg-orange-500/10 text-orange-700 dark:text-orange-300'>
                                    <div className='min-w-0 flex-1'>
                                        <AlertTitle className='flex items-center gap-1.5 text-xs font-semibold'>
                                            <VolumeX className='size-3.5' />
                                            {t('playerProfile.activeMuteTitle')}
                                        </AlertTitle>
                                        <AlertDescription className='mt-1 truncate text-xs text-orange-700/90 dark:text-orange-300/90'>
                                            {profile.punishments.activeMute.reason}
                                        </AlertDescription>
                                    </div>
                                    <Button
                                        type='button'
                                        variant='outline'
                                        size='xs'
                                        className='shrink-0'
                                        onClick={() => setSelectedPunishment(profile.punishments!.activeMute!)}
                                    >
                                        {t('playerProfile.viewPunishment')}
                                    </Button>
                                </Alert>
                            )}
                        </div>
                    )}

                    {/* Summary Metrics Strip */}
                    <div className='grid grid-cols-2 gap-2.5 sm:grid-cols-4'>
                        <div className='rounded-lg border border-border/70 bg-muted/20 p-3'>
                            <div className='text-[11px] text-muted-foreground'>
                                {t('playerProfile.summary.playtime')}
                            </div>
                            <div className='mt-0.5 text-base font-semibold tabular-nums'>
                                {formatPlaytimeSeconds(totalPlaytime)}
                            </div>
                            <div className='mt-0.5 text-[10px] text-muted-foreground tabular-nums'>
                                {t('playerProfile.summary.nonAfkPlaytime', {
                                    playtime: formatPlaytimeSeconds(nonAfkPlaytime),
                                })}
                            </div>
                            {totalSessions > 0 && (
                                <div className='mt-0.5 text-[10px] text-muted-foreground tabular-nums'>
                                    {t('playerProfile.summary.sessions', {
                                        count: totalSessions,
                                        avg: formatPlaytimeSeconds(avgSession),
                                    })}
                                </div>
                            )}
                        </div>

                        <div className='rounded-lg border border-border/70 bg-muted/20 p-3'>
                            <div className='text-[11px] text-muted-foreground'>
                                {t('playerProfile.summary.lastSeen')}
                            </div>
                            <div className='mt-0.5 text-sm font-semibold tabular-nums'>
                                {summary?.lastLogin ? (
                                    <span title={formatActionFullDate(summary.lastLogin)}>
                                        <RelativeTime timestamp={normalizeTimestampMs(summary.lastLogin)} />
                                    </span>
                                ) : (
                                    '—'
                                )}
                            </div>
                            {summary?.firstLogin ? (
                                <div
                                    className='mt-0.5 truncate text-[10px] text-muted-foreground tabular-nums'
                                    title={formatActionFullDate(summary.firstLogin)}
                                >
                                    {t('playerProfile.summary.firstSeen')}: {formatActionFullDate(summary.firstLogin)}
                                </div>
                            ) : null}
                        </div>

                        <div className='rounded-lg border border-border/70 bg-muted/20 p-3'>
                            <div className='text-[11px] text-muted-foreground'>
                                {t('playerProfile.summary.punishments')}
                            </div>
                            <div className='mt-0.5 text-base font-semibold tabular-nums'>{totalPunishments}</div>
                            {activeWarnings > 0 && (
                                <div className='mt-0.5 text-[10px] text-amber-600 tabular-nums dark:text-amber-400'>
                                    {t('playerProfile.summary.warningPoints', {
                                        warnings: activeWarnings,
                                        points: activeWarningPoints,
                                    })}
                                </div>
                            )}
                        </div>

                        <div className='rounded-lg border border-border/70 bg-muted/20 p-3'>
                            <div className='text-[11px] text-muted-foreground'>{t('playerProfile.summary.notes')}</div>
                            <div className='mt-0.5 text-base font-semibold tabular-nums'>{totalNotes}</div>
                            {inventoriesCount !== undefined && (
                                <div className='mt-0.5 text-[10px] text-muted-foreground tabular-nums'>
                                    {t('playerProfile.summary.inventories', { count: inventoriesCount })}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Main Tabs */}
                    <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as ProfileTab)}>
                        <TabsList className='grid w-full grid-cols-5'>
                            <TabsTrigger value='notes' className='gap-1.5 text-xs'>
                                <StickyNote className='size-3.5' />
                                <span className='hidden sm:inline'>{t('playerProfile.tabs.notes')}</span>
                                {totalNotes > 0 && (
                                    <Badge variant='secondary' className='h-4 px-1 text-[10px]'>
                                        {totalNotes}
                                    </Badge>
                                )}
                            </TabsTrigger>
                            <TabsTrigger value='punishments' className='gap-1.5 text-xs'>
                                <Gavel className='size-3.5' />
                                <span className='hidden sm:inline'>{t('playerProfile.tabs.punishments')}</span>
                                {totalPunishments > 0 && (
                                    <Badge variant='secondary' className='h-4 px-1 text-[10px]'>
                                        {totalPunishments}
                                    </Badge>
                                )}
                            </TabsTrigger>
                            <TabsTrigger value='activity' className='gap-1.5 text-xs'>
                                <Activity className='size-3.5' />
                                <span className='hidden sm:inline'>{t('playerProfile.tabs.activity')}</span>
                            </TabsTrigger>
                            <TabsTrigger value='alts' className='gap-1.5 text-xs'>
                                <Users className='size-3.5' />
                                <span className='hidden sm:inline'>{t('playerProfile.tabs.alts')}</span>
                                {altsCount > 0 && (
                                    <Badge variant='secondary' className='h-4 px-1 text-[10px]'>
                                        {altsCount}
                                    </Badge>
                                )}
                            </TabsTrigger>
                            <TabsTrigger value='inventories' className='gap-1.5 text-xs'>
                                <Backpack className='size-3.5' />
                                <span className='hidden sm:inline'>{t('playerProfile.tabs.inventories')}</span>
                                {inventoriesCount !== undefined && inventoriesCount > 0 && (
                                    <Badge variant='secondary' className='h-4 px-1 text-[10px]'>
                                        {inventoriesCount}
                                    </Badge>
                                )}
                            </TabsTrigger>
                        </TabsList>

                        {/* Tab 1: Notes */}
                        <TabsContent value='notes' className='mt-4'>
                            <PlayerNotesSection
                                playerUuid={displayUuid}
                                playerUsername={displayName}
                                notes={profile?.notes ?? []}
                                variant={variant}
                            />
                        </TabsContent>

                        {/* Tab 2: Punishments */}
                        <TabsContent value='punishments' className='mt-4 space-y-2'>
                            {!allowPunishments ? (
                                <div className='flex items-center justify-center gap-2 rounded-lg border border-dashed border-border/80 bg-muted/15 py-8 text-xs text-muted-foreground'>
                                    <Lock className='size-4' />
                                    <span>{t('dashboard.playerInspect.noPermission')}</span>
                                </div>
                            ) : !profile?.punishments || profile.punishments.punishments.length === 0 ? (
                                <div className='rounded-lg border border-dashed border-border/80 bg-muted/15 py-8 text-center text-xs text-muted-foreground'>
                                    {t('dashboard.playerInspect.noPunishments')}
                                </div>
                            ) : (
                                profile.punishments.punishments.map((punishment) => (
                                    <button
                                        key={punishment.id}
                                        type='button'
                                        onClick={() => setSelectedPunishment(punishment)}
                                        className='flex w-full flex-col gap-1.5 rounded-lg border border-border/60 bg-card/60 p-3 text-left text-xs transition-colors hover:border-border hover:bg-accent/40'
                                    >
                                        <div className='flex flex-wrap items-center justify-between gap-2'>
                                            <div className='flex items-center gap-1.5'>
                                                <PunishmentTypeBadge type={punishment.type} />
                                                <PunishmentStatusBadge punishment={punishment} />
                                            </div>
                                            <span className='text-[11px] text-muted-foreground tabular-nums'>
                                                {formatActionFullDate(punishment.createdAt)}
                                            </span>
                                        </div>
                                        <div className='text-foreground'>{punishment.reason}</div>
                                        <div className='flex items-center justify-between text-[11px] text-muted-foreground'>
                                            <span>
                                                {t('punishments.table.staff')}:{' '}
                                                <strong className='font-medium text-foreground'>
                                                    {punishment.punisher?.username || punishment.punisherName}
                                                </strong>
                                            </span>
                                            {punishment.serverName && (
                                                <span className='font-mono'>{punishment.serverName}</span>
                                            )}
                                        </div>
                                    </button>
                                ))
                            )}
                        </TabsContent>

                        {/* Tab 3: Activity (Sessions + Actions) */}
                        <TabsContent value='activity' className='mt-4'>
                            {!allowStats && !allowActions ? (
                                <div className='flex items-center justify-center gap-2 rounded-lg border border-dashed border-border/80 bg-muted/15 py-8 text-xs text-muted-foreground'>
                                    <Lock className='size-4' />
                                    <span>{t('dashboard.playerInspect.noPermission')}</span>
                                </div>
                            ) : (
                                <div
                                    className={
                                        variant === 'page' ? 'grid grid-cols-1 gap-5 lg:grid-cols-2' : 'space-y-5'
                                    }
                                >
                                    {/* Recent Sessions */}
                                    {allowStats && (
                                        <div className='space-y-2'>
                                            <h3 className='flex items-center gap-1.5 text-xs font-semibold tracking-wide text-muted-foreground uppercase'>
                                                <Clock className='size-3.5' />
                                                {t('playerProfile.activity.recentSessions')}
                                            </h3>
                                            {!profile?.activity || profile.activity.recentSessions.length === 0 ? (
                                                <div className='rounded-lg border border-dashed border-border/80 bg-muted/15 py-6 text-center text-xs text-muted-foreground'>
                                                    {t('playerProfile.activity.noSessions')}
                                                </div>
                                            ) : (
                                                <div className='space-y-1.5'>
                                                    {profile.activity.recentSessions.map((session) => (
                                                        <div
                                                            key={session.id}
                                                            className='flex items-center justify-between gap-3 rounded-lg border border-border/60 bg-card/60 px-3 py-2 text-xs'
                                                        >
                                                            <div className='flex items-center gap-2'>
                                                                <IconClock className='size-4 shrink-0 text-muted-foreground' />
                                                                <div>
                                                                    <div className='font-medium tabular-nums'>
                                                                        {formatActionFullDate(session.startedAt)}
                                                                    </div>
                                                                    <div className='text-[11px] text-muted-foreground'>
                                                                        {session.endedAt > 0
                                                                            ? formatActionFullDate(session.endedAt)
                                                                            : t(
                                                                                  'dashboard.playerInspect.activeSession'
                                                                              )}
                                                                    </div>
                                                                </div>
                                                            </div>
                                                            <Badge variant='outline' className='text-[10px]'>
                                                                {t('statistics.topPlayers.nonAfkPlaytimeValue', {
                                                                    playtime: formatPlaytimeSeconds(
                                                                        session.nonAfkDurationSeconds
                                                                    ),
                                                                })}
                                                            </Badge>
                                                            <Badge
                                                                variant='secondary'
                                                                className='font-mono text-[11px]'
                                                            >
                                                                {formatPlaytimeSeconds(session.durationSeconds)}
                                                            </Badge>
                                                        </div>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    )}

                                    {/* Recent Actions */}
                                    {allowActions && (
                                        <div className='space-y-2'>
                                            <h3 className='flex items-center gap-1.5 text-xs font-semibold tracking-wide text-muted-foreground uppercase'>
                                                <Activity className='size-3.5' />
                                                {t('playerProfile.activity.recentActions')}
                                            </h3>
                                            {!profile?.activity || profile.activity.recentActions.length === 0 ? (
                                                <div className='rounded-lg border border-dashed border-border/80 bg-muted/15 py-6 text-center text-xs text-muted-foreground'>
                                                    {t('playerProfile.activity.noActions')}
                                                </div>
                                            ) : (
                                                <div className='space-y-1.5'>
                                                    {profile.activity.recentActions.map((action) => (
                                                        <button
                                                            key={action.id}
                                                            type='button'
                                                            onClick={() => setSelectedAction(action)}
                                                            className='flex w-full items-center justify-between gap-3 rounded-lg border border-border/60 bg-card/60 px-3 py-2 text-left text-xs transition-colors hover:border-border hover:bg-accent/40'
                                                        >
                                                            <div className='flex min-w-0 flex-wrap items-center gap-1.5'>
                                                                <ActionBadge action={action} />
                                                                {action.isEvidence && (
                                                                    <Badge
                                                                        variant='outline'
                                                                        className='gap-0.5 border-amber-500/40 bg-amber-500/10 px-1.5 text-[10px] text-amber-700 dark:text-amber-300'
                                                                    >
                                                                        <ShieldCheck className='size-3' />
                                                                        {t('actions.evidence')}
                                                                    </Badge>
                                                                )}
                                                                {action.serverName && (
                                                                    <span className='truncate font-mono text-[11px] text-muted-foreground'>
                                                                        {action.serverName}
                                                                    </span>
                                                                )}
                                                            </div>
                                                            <RelativeTime
                                                                timestamp={normalizeTimestampMs(action.createdAt)}
                                                            />
                                                        </button>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            )}
                        </TabsContent>

                        {/* Tab 4: Alt Accounts */}
                        <TabsContent value='alts' className='mt-4 space-y-2'>
                            {!allowAlts ? (
                                <div className='flex items-center justify-center gap-2 rounded-lg border border-dashed border-border/80 bg-muted/15 py-8 text-xs text-muted-foreground'>
                                    <Lock className='size-4' />
                                    <span>{t('playerProfile.alts.noPermission')}</span>
                                </div>
                            ) : !profile || profile.alts.length === 0 ? (
                                <div className='flex flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-border/80 bg-muted/15 py-8 text-center'>
                                    <Users className='size-5 text-muted-foreground/60' />
                                    <p className='text-xs font-medium text-foreground'>
                                        {t('playerProfile.alts.emptyTitle')}
                                    </p>
                                    <p className='text-[11px] text-muted-foreground'>
                                        {t('playerProfile.alts.emptyDesc')}
                                    </p>
                                </div>
                            ) : (
                                profile.alts.map((alt, idx) => (
                                    <button
                                        key={alt.player?.uuid || alt.player?.username || idx}
                                        type='button'
                                        onClick={() => handleOpenAlt(alt.player?.uuid, alt.player?.username)}
                                        className='flex w-full flex-wrap items-center justify-between gap-3 rounded-lg border border-border/60 bg-card/60 px-3 py-2.5 text-left text-xs transition-colors hover:border-border hover:bg-accent/40'
                                    >
                                        <div className='flex min-w-0 items-center gap-2.5'>
                                            <PlayerAvatar
                                                uuid={alt.player?.uuid}
                                                username={alt.player?.username}
                                                size='sm'
                                            />
                                            <div className='min-w-0'>
                                                <div className='flex items-center gap-1.5'>
                                                    <span className='truncate font-medium text-foreground'>
                                                        {alt.player?.username || t('common.unknown')}
                                                    </span>
                                                    {getAltStatusBadge(alt.status)}
                                                </div>
                                                {alt.player?.uuid && (
                                                    <div className='truncate font-mono text-[10px] text-muted-foreground'>
                                                        {alt.player.uuid}
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                        <div className='flex flex-col items-end gap-0.5 text-[11px] text-muted-foreground'>
                                            {allowIpLookup && alt.sharedIp && (
                                                <span className='font-mono'>
                                                    {t('playerProfile.alts.sharedIp', { ip: alt.sharedIp })}
                                                </span>
                                            )}
                                            {alt.approvedByName && (
                                                <span>
                                                    {t('playerProfile.alts.approvedBy', { author: alt.approvedByName })}
                                                </span>
                                            )}
                                        </div>
                                    </button>
                                ))
                            )}
                        </TabsContent>

                        {/* Tab 5: Inventories */}
                        <TabsContent value='inventories' className='mt-4 space-y-2'>
                            {!allowInventories ? (
                                <div className='flex items-center justify-center gap-2 rounded-lg border border-dashed border-border/80 bg-muted/15 py-8 text-xs text-muted-foreground'>
                                    <Lock className='size-4' />
                                    <span>{t('dashboard.playerInspect.noPermission')}</span>
                                </div>
                            ) : inventoriesLoading ? (
                                <div className='space-y-2'>
                                    {Array.from({ length: 4 }).map((_, i) => (
                                        <Skeleton key={i} className='h-14 w-full rounded-lg' />
                                    ))}
                                </div>
                            ) : inventoriesError ? (
                                <Alert variant='destructive'>
                                    <AlertDescription>{t('dashboard.playerInspect.loadError')}</AlertDescription>
                                </Alert>
                            ) : inventories.length === 0 ? (
                                <div className='rounded-lg border border-dashed border-border/80 bg-muted/15 py-8 text-center text-xs text-muted-foreground'>
                                    {t('dashboard.playerInspect.noInventories')}
                                </div>
                            ) : (
                                inventories.map((snapshot) => (
                                    <div
                                        key={snapshot.id}
                                        className='flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border/60 bg-card/60 px-3 py-2.5 text-xs'
                                    >
                                        <div className='flex flex-col gap-1'>
                                            <div className='flex items-center gap-1.5'>
                                                <Badge variant='secondary' className='text-[10px]'>
                                                    {formatSnapshotReason(snapshot.reason)}
                                                </Badge>
                                                <Badge variant='outline' className='text-[10px]'>
                                                    {t('dashboard.playerInspect.level', {
                                                        level: snapshot.expLevel,
                                                    })}
                                                </Badge>
                                                {snapshot.serverName && (
                                                    <span className='font-mono text-[11px] text-muted-foreground'>
                                                        {snapshot.serverName}
                                                    </span>
                                                )}
                                            </div>
                                            {snapshot.location && (
                                                <div className='flex items-center gap-1 font-mono text-[11px] text-muted-foreground'>
                                                    <MapPin className='size-3 shrink-0' />
                                                    <span>{formatLocation(snapshot.location)}</span>
                                                </div>
                                            )}
                                        </div>
                                        <div className='flex flex-col items-end'>
                                            <span className='text-[11px] tabular-nums'>
                                                {formatActionFullDate(snapshot.createdAt)}
                                            </span>
                                            <RelativeTime timestamp={normalizeTimestampMs(snapshot.createdAt)} />
                                        </div>
                                    </div>
                                ))
                            )}
                        </TabsContent>
                    </Tabs>
                </>
            )}

            {/* Nested Detail Dialogs */}
            <ActionDetailDialog selectedAction={selectedAction} onClose={() => setSelectedAction(undefined)} />
            <PunishmentDetailModal
                punishment={selectedPunishment}
                open={Boolean(selectedPunishment)}
                onOpenChange={(open) => {
                    if (!open) setSelectedPunishment(null);
                }}
                onRefresh={() => void fetchProfile()}
            />
        </div>
    );
};
