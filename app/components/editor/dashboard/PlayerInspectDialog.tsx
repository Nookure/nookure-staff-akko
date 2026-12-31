import { ActionBadge } from '@/components/editor/actions/ActionBadge';
import ActionDetailDialog from '@/components/editor/actions/ActionDetailDialog';
import { RelativeTime } from '@/components/editor/shared/RelativeTime';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import PlayerAvatar from '@/components/user/PlayerAvatar';
import { useDaiana } from '@/hooks/daiana';
import { useTranslation } from '@/i18n/i18n';
import { formatActionFullDate, formatLocation, normalizeTimestampMs } from '@/lib/utils';
import { ActionQueryRequest, ActionQueryResponse, type ActionEntry } from '@/protocol/action';
import {
    InventoryQueryRequest,
    InventoryQueryResponse,
    SnapshotReason,
    type InventorySnapshotEntry,
} from '@/protocol/inventory';
import {
    PunishmentQueryRequest,
    PunishmentQueryResponse,
    PunishmentType,
    type PunishmentEntry,
} from '@/protocol/punishment';
import type { PlayerInfo } from '@/protocol/server';
import { PlayerSessionQueryRequest, PlayerSessionQueryResponse, type PlayerSessionEntry } from '@/protocol/statistics';
import { useUserStore } from '@/store/user-store';
import { IconCheck, IconClock, IconCopy, IconEyeOff, IconNetwork, IconShield, IconUser } from '@tabler/icons-react';
import { Activity, Backpack, Clock, Gavel, Lock, MapPin, ShieldCheck } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

interface PlayerInspectDialogProps {
    player: PlayerInfo | null;
    isOnline?: boolean;
    onClose: () => void;
    onSanctionPlayer?: (username: string) => void;
}

type InspectTab = 'sessions' | 'actions' | 'punishments' | 'inventories';

interface TabState<T> {
    loaded: boolean;
    loading: boolean;
    error: boolean;
    data: T;
}

interface SessionsData {
    sessions: PlayerSessionEntry[];
    totalPlaytimeSeconds: number;
    nonAfkPlaytimeSeconds: number;
    averageDurationSeconds: number;
}

const INITIAL_SESSIONS: TabState<SessionsData> = {
    loaded: false,
    loading: false,
    error: false,
    data: { sessions: [], totalPlaytimeSeconds: 0, nonAfkPlaytimeSeconds: 0, averageDurationSeconds: 0 },
};

const INITIAL_ACTIONS: TabState<ActionEntry[]> = {
    loaded: false,
    loading: false,
    error: false,
    data: [],
};

const INITIAL_PUNISHMENTS: TabState<PunishmentEntry[]> = {
    loaded: false,
    loading: false,
    error: false,
    data: [],
};

const INITIAL_INVENTORIES: TabState<InventorySnapshotEntry[]> = {
    loaded: false,
    loading: false,
    error: false,
    data: [],
};

function formatDurationSeconds(seconds: number): string {
    const safe = Math.max(0, Math.round(seconds));
    if (safe < 60) return `${safe}s`;
    const mins = Math.floor(safe / 60);
    const remSec = safe % 60;
    if (mins < 60) return remSec > 0 ? `${mins}m ${remSec}s` : `${mins}m`;
    const hours = Math.floor(mins / 60);
    const remMin = mins % 60;
    if (hours < 24) return remMin > 0 ? `${hours}h ${remMin}m` : `${hours}h`;
    const days = Math.floor(hours / 24);
    const remHours = hours % 24;
    return remHours > 0 ? `${days}d ${remHours}h` : `${days}d`;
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

export const PlayerInspectDialog = ({
    player,
    isOnline = true,
    onClose,
    onSanctionPlayer,
}: PlayerInspectDialogProps) => {
    const { t } = useTranslation();
    const { serverApi, isAuthenticated } = useDaiana();
    const hasPermission = useUserStore((state) => state.hasPermission);
    const userPermissions = useUserStore((state) => state.user.permissions);

    const [activeTab, setActiveTab] = useState<InspectTab>('sessions');
    const [copiedField, setCopiedField] = useState<'uuid' | 'username' | 'ip' | null>(null);
    const [selectedAction, setSelectedAction] = useState<ActionEntry | undefined>(undefined);

    const [sessionsState, setSessionsState] = useState<TabState<SessionsData>>(INITIAL_SESSIONS);
    const [actionsState, setActionsState] = useState<TabState<ActionEntry[]>>(INITIAL_ACTIONS);
    const [punishmentsState, setPunishmentsState] = useState<TabState<PunishmentEntry[]>>(INITIAL_PUNISHMENTS);
    const [inventoriesState, setInventoriesState] = useState<TabState<InventorySnapshotEntry[]>>(INITIAL_INVENTORIES);

    void userPermissions;
    const canViewActions = hasPermission('nookure.staff.actions.view');
    const canViewPunishments = hasPermission('nookure.staff.history');
    const canViewInventories = hasPermission('nookure.staff.rollback.view') || hasPermission('nookure.staff.rollback');

    const loadedTabsRef = useRef<Set<InspectTab>>(new Set());
    const activePlayerKeyRef = useRef<string | null>(null);
    const playerKey = player ? player.uuid || player.username : null;

    // Reset state whenever the inspected player changes
    useEffect(() => {
        activePlayerKeyRef.current = playerKey;
        loadedTabsRef.current = new Set();
        setActiveTab('sessions');
        setCopiedField(null);
        setSelectedAction(undefined);
        setSessionsState(INITIAL_SESSIONS);
        setActionsState(INITIAL_ACTIONS);
        setPunishmentsState(INITIAL_PUNISHMENTS);
        setInventoriesState(INITIAL_INVENTORIES);
    }, [playerKey]);

    // Lazy-load the active tab's data
    useEffect(() => {
        if (!player || !playerKey || !serverApi || !isAuthenticated) return;
        if (loadedTabsRef.current.has(activeTab)) return;

        const targetKey = playerKey;
        const isStale = () => activePlayerKeyRef.current !== targetKey;

        if (activeTab === 'sessions') {
            loadedTabsRef.current.add('sessions');
            setSessionsState((prev) => ({ ...prev, loading: true, error: false }));
            const request = PlayerSessionQueryRequest.create({
                playerUuid: player.uuid || undefined,
                playerName: !player.uuid ? player.username : undefined,
                page: 1,
                pageSize: 10,
            });

            serverApi
                .sendRequest(request, PlayerSessionQueryRequest, PlayerSessionQueryResponse)
                .then((res) => {
                    if (isStale()) return;
                    setSessionsState({
                        loaded: true,
                        loading: false,
                        error: false,
                        data: {
                            sessions: res.sessions,
                            totalPlaytimeSeconds: res.totalPlaytimeSeconds,
                            nonAfkPlaytimeSeconds: res.nonAfkPlaytimeSeconds,
                            averageDurationSeconds: res.averageDurationSeconds,
                        },
                    });
                })
                .catch((err) => {
                    console.error('Failed to query PlayerSessionQueryRequest:', err);
                    if (isStale()) return;
                    setSessionsState((prev) => ({ ...prev, loaded: true, loading: false, error: true }));
                });
        } else if (activeTab === 'actions' && canViewActions) {
            loadedTabsRef.current.add('actions');
            setActionsState((prev) => ({ ...prev, loading: true, error: false }));
            const request = ActionQueryRequest.create({
                actorUuid: player.uuid || undefined,
                actorName: !player.uuid ? player.username : undefined,
                page: 1,
                pageSize: 15,
            });

            serverApi
                .sendRequest(request, ActionQueryRequest, ActionQueryResponse)
                .then((res) => {
                    if (isStale()) return;
                    setActionsState({ loaded: true, loading: false, error: false, data: res.actions });
                })
                .catch((err) => {
                    console.error('Failed to query ActionQueryRequest:', err);
                    if (isStale()) return;
                    setActionsState((prev) => ({ ...prev, loaded: true, loading: false, error: true }));
                });
        } else if (activeTab === 'punishments' && canViewPunishments) {
            loadedTabsRef.current.add('punishments');
            setPunishmentsState((prev) => ({ ...prev, loading: true, error: false }));
            const request = PunishmentQueryRequest.create({
                playerUuid: player.uuid || undefined,
                playerName: !player.uuid ? player.username : undefined,
                page: 1,
                pageSize: 15,
            });

            serverApi
                .sendRequest(request, PunishmentQueryRequest, PunishmentQueryResponse)
                .then((res) => {
                    if (isStale()) return;
                    setPunishmentsState({ loaded: true, loading: false, error: false, data: res.punishments });
                })
                .catch((err) => {
                    console.error('Failed to query PunishmentQueryRequest:', err);
                    if (isStale()) return;
                    setPunishmentsState((prev) => ({ ...prev, loaded: true, loading: false, error: true }));
                });
        } else if (activeTab === 'inventories' && canViewInventories) {
            loadedTabsRef.current.add('inventories');
            setInventoriesState((prev) => ({ ...prev, loading: true, error: false }));
            const request = InventoryQueryRequest.create({
                playerUuid: player.uuid || undefined,
                playerName: !player.uuid ? player.username : undefined,
                page: 1,
                pageSize: 10,
            });

            serverApi
                .sendRequest(request, InventoryQueryRequest, InventoryQueryResponse)
                .then((res) => {
                    if (isStale()) return;
                    setInventoriesState({ loaded: true, loading: false, error: false, data: res.snapshots });
                })
                .catch((err) => {
                    console.error('Failed to query InventoryQueryRequest:', err);
                    if (isStale()) return;
                    setInventoriesState((prev) => ({ ...prev, loaded: true, loading: false, error: true }));
                });
        }
    }, [
        activeTab,
        canViewActions,
        canViewInventories,
        canViewPunishments,
        isAuthenticated,
        player,
        playerKey,
        serverApi,
    ]);

    if (!player) return null;

    const handleCopy = (text: string, field: 'uuid' | 'username' | 'ip') => {
        navigator.clipboard.writeText(text);
        setCopiedField(field);
        setTimeout(() => setCopiedField(null), 2000);
    };

    const getPunishmentTypeLabel = (type: PunishmentType) => {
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

    return (
        <>
            <Dialog
                open={Boolean(player)}
                onOpenChange={(open) => {
                    if (!open) onClose();
                }}
            >
                <DialogContent className='flex max-h-[90vh] max-w-2xl flex-col gap-0 overflow-hidden p-0 sm:max-w-2xl'>
                    {/* Player Identity Header */}
                    <DialogHeader className='border-b border-border/70 px-5 py-4'>
                        <div className='flex items-start gap-3.5 pr-6'>
                            <PlayerAvatar
                                uuid={player.uuid}
                                username={player.username}
                                size='xl'
                                rounded='lg'
                                showStatus
                                isOnline={isOnline}
                                statusTitle={isOnline ? t('common.online') : t('common.offline')}
                            />
                            <div className='min-w-0 flex-1'>
                                <div className='flex flex-wrap items-center gap-1.5'>
                                    <DialogTitle className='truncate text-base font-semibold'>
                                        {player.username || t('common.unknown')}
                                    </DialogTitle>
                                    {player.isStaff && (
                                        <Badge
                                            variant='outline'
                                            className='h-5 gap-1 border-amber-500/30 bg-amber-500/10 px-1.5 text-[10px] font-semibold text-amber-600 dark:text-amber-400'
                                        >
                                            <IconShield className='size-3' />
                                            {t('players.staffBadge')}
                                        </Badge>
                                    )}
                                    {player.staffMode && (
                                        <Badge
                                            variant='outline'
                                            className='h-5 border-blue-500/30 bg-blue-500/10 px-1.5 text-[10px] font-medium text-blue-600 dark:text-blue-400'
                                        >
                                            Staff Mode
                                        </Badge>
                                    )}
                                    {player.vanished && (
                                        <Badge
                                            variant='outline'
                                            className='h-5 gap-1 border-purple-500/30 bg-purple-500/10 px-1.5 text-[10px] font-medium text-purple-600 dark:text-purple-400'
                                        >
                                            <IconEyeOff className='size-3' />
                                            {t('players.vanishedBadge')}
                                        </Badge>
                                    )}
                                </div>
                                <DialogDescription className='mt-0.5 text-xs'>
                                    {t('dashboard.playerInspect.desc')}
                                </DialogDescription>

                                {/* Quick Copy Chips (UUID, Username, IP) */}
                                <div className='mt-2.5 flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground'>
                                    {player.uuid && (
                                        <button
                                            type='button'
                                            onClick={() => handleCopy(player.uuid, 'uuid')}
                                            className='inline-flex items-center gap-1 rounded-md border border-border/70 bg-muted/40 px-2 py-0.5 font-mono transition-colors hover:bg-accent hover:text-foreground'
                                            title={t('common.copyUuid')}
                                        >
                                            <span className='max-w-52 truncate'>{player.uuid}</span>
                                            {copiedField === 'uuid' ? (
                                                <IconCheck className='size-3 text-emerald-500' />
                                            ) : (
                                                <IconCopy className='size-3' />
                                            )}
                                        </button>
                                    )}
                                    <button
                                        type='button'
                                        onClick={() => handleCopy(player.username, 'username')}
                                        className='inline-flex items-center gap-1 rounded-md border border-border/70 bg-muted/40 px-2 py-0.5 transition-colors hover:bg-accent hover:text-foreground'
                                        title={t('common.copyUsername')}
                                    >
                                        <IconUser className='size-3' />
                                        <span>
                                            {copiedField === 'username' ? t('common.copied') : t('common.copyUsername')}
                                        </span>
                                    </button>
                                    {hasPermission('nookure.staff.iplookup') && player.ipAddress && (
                                        <button
                                            type='button'
                                            onClick={() => handleCopy(player.ipAddress!, 'ip')}
                                            className='inline-flex items-center gap-1 rounded-md border border-border/70 bg-muted/40 px-2 py-0.5 font-mono transition-colors hover:bg-accent hover:text-foreground'
                                            title={t('common.copyIp')}
                                        >
                                            <IconNetwork className='size-3' />
                                            <span>{player.ipAddress}</span>
                                            {copiedField === 'ip' ? (
                                                <IconCheck className='size-3 text-emerald-500' />
                                            ) : (
                                                <IconCopy className='size-3' />
                                            )}
                                        </button>
                                    )}
                                </div>
                            </div>
                        </div>
                    </DialogHeader>

                    {/* Tabs Body */}
                    <div className='flex-1 overflow-y-auto px-5 py-4'>
                        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as InspectTab)}>
                            <TabsList className='grid w-full grid-cols-4'>
                                <TabsTrigger value='sessions' className='gap-1.5 text-xs'>
                                    <Clock className='size-3.5' />
                                    {t('dashboard.playerInspect.tabSessions')}
                                </TabsTrigger>
                                <TabsTrigger value='actions' className='gap-1.5 text-xs'>
                                    <Activity className='size-3.5' />
                                    {t('dashboard.playerInspect.tabActions')}
                                </TabsTrigger>
                                <TabsTrigger value='punishments' className='gap-1.5 text-xs'>
                                    <Gavel className='size-3.5' />
                                    {t('dashboard.playerInspect.tabPunishments')}
                                </TabsTrigger>
                                <TabsTrigger value='inventories' className='gap-1.5 text-xs'>
                                    <Backpack className='size-3.5' />
                                    {t('dashboard.playerInspect.tabInventories')}
                                </TabsTrigger>
                            </TabsList>

                            {/* Tab 1: Sessions */}
                            <TabsContent value='sessions' className='mt-4 space-y-3'>
                                {sessionsState.loading ? (
                                    <div className='space-y-2'>
                                        <div className='grid grid-cols-2 gap-2'>
                                            <Skeleton className='h-16 w-full rounded-lg' />
                                            <Skeleton className='h-16 w-full rounded-lg' />
                                        </div>
                                        <Skeleton className='h-12 w-full rounded-lg' />
                                        <Skeleton className='h-12 w-full rounded-lg' />
                                    </div>
                                ) : sessionsState.error ? (
                                    <Alert variant='destructive'>
                                        <AlertDescription>{t('dashboard.playerInspect.loadError')}</AlertDescription>
                                    </Alert>
                                ) : (
                                    <>
                                        <div className='grid grid-cols-2 gap-2.5 sm:grid-cols-3'>
                                            <div className='rounded-lg border border-border/70 bg-muted/20 p-3'>
                                                <div className='text-[11px] text-muted-foreground'>
                                                    {t('dashboard.playerInspect.totalPlaytime')}
                                                </div>
                                                <div className='mt-0.5 text-lg font-semibold tabular-nums'>
                                                    {formatDurationSeconds(sessionsState.data.totalPlaytimeSeconds)}
                                                </div>
                                            </div>
                                            <div className='rounded-lg border border-border/70 bg-muted/20 p-3'>
                                                <div className='text-[11px] text-muted-foreground'>
                                                    {t('dashboard.playerInspect.nonAfkPlaytime')}
                                                </div>
                                                <div className='mt-0.5 text-lg font-semibold tabular-nums'>
                                                    {formatDurationSeconds(sessionsState.data.nonAfkPlaytimeSeconds)}
                                                </div>
                                            </div>
                                            <div className='rounded-lg border border-border/70 bg-muted/20 p-3'>
                                                <div className='text-[11px] text-muted-foreground'>
                                                    {t('dashboard.playerInspect.avgSession')}
                                                </div>
                                                <div className='mt-0.5 text-lg font-semibold tabular-nums'>
                                                    {formatDurationSeconds(sessionsState.data.averageDurationSeconds)}
                                                </div>
                                            </div>
                                        </div>

                                        {sessionsState.data.sessions.length === 0 ? (
                                            <div className='rounded-lg border border-dashed border-border/80 bg-muted/15 py-8 text-center text-xs text-muted-foreground'>
                                                {t('dashboard.playerInspect.noSessions')}
                                            </div>
                                        ) : (
                                            <div className='space-y-2'>
                                                {sessionsState.data.sessions.map((session) => (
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
                                                                        : t('dashboard.playerInspect.activeSession')}
                                                                </div>
                                                            </div>
                                                        </div>
                                                        <div className='flex items-center gap-1.5'>
                                                            <Badge variant='outline' className='text-[10px]'>
                                                                {t('statistics.topPlayers.nonAfkPlaytimeValue', {
                                                                    playtime: formatDurationSeconds(
                                                                        session.nonAfkDurationSeconds
                                                                    ),
                                                                })}
                                                            </Badge>
                                                            <Badge
                                                                variant='secondary'
                                                                className='font-mono text-[11px]'
                                                            >
                                                                {formatDurationSeconds(session.durationSeconds)}
                                                            </Badge>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </>
                                )}
                            </TabsContent>

                            {/* Tab 2: Actions */}
                            <TabsContent value='actions' className='mt-4 space-y-2'>
                                {!canViewActions ? (
                                    <div className='flex items-center justify-center gap-2 rounded-lg border border-dashed border-border/80 bg-muted/15 py-8 text-xs text-muted-foreground'>
                                        <Lock className='size-4' />
                                        <span>{t('dashboard.playerInspect.noPermission')}</span>
                                    </div>
                                ) : actionsState.loading ? (
                                    <div className='space-y-2'>
                                        {Array.from({ length: 4 }).map((_, i) => (
                                            <Skeleton key={i} className='h-12 w-full rounded-lg' />
                                        ))}
                                    </div>
                                ) : actionsState.error ? (
                                    <Alert variant='destructive'>
                                        <AlertDescription>{t('dashboard.playerInspect.loadError')}</AlertDescription>
                                    </Alert>
                                ) : actionsState.data.length === 0 ? (
                                    <div className='rounded-lg border border-dashed border-border/80 bg-muted/15 py-8 text-center text-xs text-muted-foreground'>
                                        {t('dashboard.playerInspect.noActions')}
                                    </div>
                                ) : (
                                    actionsState.data.map((action) => (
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
                                            <RelativeTime timestamp={normalizeTimestampMs(action.createdAt)} />
                                        </button>
                                    ))
                                )}
                            </TabsContent>

                            {/* Tab 3: Punishments */}
                            <TabsContent value='punishments' className='mt-4 space-y-2'>
                                {!canViewPunishments ? (
                                    <div className='flex items-center justify-center gap-2 rounded-lg border border-dashed border-border/80 bg-muted/15 py-8 text-xs text-muted-foreground'>
                                        <Lock className='size-4' />
                                        <span>{t('dashboard.playerInspect.noPermission')}</span>
                                    </div>
                                ) : punishmentsState.loading ? (
                                    <div className='space-y-2'>
                                        {Array.from({ length: 4 }).map((_, i) => (
                                            <Skeleton key={i} className='h-14 w-full rounded-lg' />
                                        ))}
                                    </div>
                                ) : punishmentsState.error ? (
                                    <Alert variant='destructive'>
                                        <AlertDescription>{t('dashboard.playerInspect.loadError')}</AlertDescription>
                                    </Alert>
                                ) : punishmentsState.data.length === 0 ? (
                                    <div className='rounded-lg border border-dashed border-border/80 bg-muted/15 py-8 text-center text-xs text-muted-foreground'>
                                        {t('dashboard.playerInspect.noPunishments')}
                                    </div>
                                ) : (
                                    punishmentsState.data.map((punishment) => {
                                        const isPardoned = Boolean(punishment.pardonedAt);
                                        return (
                                            <div
                                                key={punishment.id}
                                                className='flex flex-col gap-1.5 rounded-lg border border-border/60 bg-card/60 p-3 text-xs'
                                            >
                                                <div className='flex flex-wrap items-center justify-between gap-2'>
                                                    <div className='flex items-center gap-1.5'>
                                                        <Badge variant='secondary' className='text-[10px]'>
                                                            {getPunishmentTypeLabel(punishment.type)}
                                                        </Badge>
                                                        {punishment.active ? (
                                                            <Badge
                                                                variant='outline'
                                                                className='border-rose-500/40 bg-rose-500/10 text-[10px] text-rose-600 dark:text-rose-400'
                                                            >
                                                                {t('punishments.statusActive')}
                                                            </Badge>
                                                        ) : isPardoned ? (
                                                            <Badge
                                                                variant='outline'
                                                                className='border-emerald-500/40 bg-emerald-500/10 text-[10px] text-emerald-600 dark:text-emerald-400'
                                                            >
                                                                {t('punishments.statusPardoned')}
                                                            </Badge>
                                                        ) : (
                                                            <Badge variant='outline' className='text-[10px]'>
                                                                {t('punishments.statusExpired')}
                                                            </Badge>
                                                        )}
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
                                            </div>
                                        );
                                    })
                                )}
                            </TabsContent>

                            {/* Tab 4: Inventories */}
                            <TabsContent value='inventories' className='mt-4 space-y-2'>
                                {!canViewInventories ? (
                                    <div className='flex items-center justify-center gap-2 rounded-lg border border-dashed border-border/80 bg-muted/15 py-8 text-xs text-muted-foreground'>
                                        <Lock className='size-4' />
                                        <span>{t('dashboard.playerInspect.noPermission')}</span>
                                    </div>
                                ) : inventoriesState.loading ? (
                                    <div className='space-y-2'>
                                        {Array.from({ length: 4 }).map((_, i) => (
                                            <Skeleton key={i} className='h-14 w-full rounded-lg' />
                                        ))}
                                    </div>
                                ) : inventoriesState.error ? (
                                    <Alert variant='destructive'>
                                        <AlertDescription>{t('dashboard.playerInspect.loadError')}</AlertDescription>
                                    </Alert>
                                ) : inventoriesState.data.length === 0 ? (
                                    <div className='rounded-lg border border-dashed border-border/80 bg-muted/15 py-8 text-center text-xs text-muted-foreground'>
                                        {t('dashboard.playerInspect.noInventories')}
                                    </div>
                                ) : (
                                    inventoriesState.data.map((snapshot) => (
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
                    </div>

                    {/* Footer */}
                    <div className='flex items-center justify-between gap-2 border-t border-border/70 bg-muted/30 px-5 py-3'>
                        <div>
                            {onSanctionPlayer && (
                                <Button
                                    type='button'
                                    variant='destructive'
                                    size='sm'
                                    onClick={() => {
                                        onClose();
                                        onSanctionPlayer(player.username);
                                    }}
                                >
                                    <Gavel className='size-3.5' />
                                    {t('dashboard.playerInspect.sanctionPlayer')}
                                </Button>
                            )}
                        </div>
                        <Button type='button' variant='outline' size='sm' onClick={onClose}>
                            {t('common.close')}
                        </Button>
                    </div>
                </DialogContent>
            </Dialog>

            <ActionDetailDialog selectedAction={selectedAction} onClose={() => setSelectedAction(undefined)} />
        </>
    );
};

export default PlayerInspectDialog;
