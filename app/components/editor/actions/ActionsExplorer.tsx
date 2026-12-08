import { createColumnHelper } from '@tanstack/react-table';
import { IconEye } from '@tabler/icons-react';
import {
    Activity,
    ChevronLeft,
    ChevronRight,
    Download,
    Filter,
    Gavel,
    History,
    RefreshCw,
    RotateCcw,
    Search,
    Shield,
    ShieldCheck,
    SlidersHorizontal,
    Trash2,
    User,
    X,
} from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { DataTable } from '@/components/ui/data-table/data-table';
import { DataTableColumnHeader } from '@/components/ui/data-table/data-table-column-header';
import type { DataTableFeatures } from '@/components/ui/data-table/data-table-features';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useDaiana } from '@/hooks/daiana';
import { useTranslation } from '@/i18n/i18n';
import { downloadCsv, downloadJson } from '@/lib/export';
import { formatActionTimestamp, formatLocation, normalizeTimestampMs } from '@/lib/utils';
import {
    ActionCategory,
    ActionQueryRequest,
    ActionQueryResponse,
    ActionType,
    type ActionEntry,
    type Pagination,
} from '@/protocol/action';
import { useActionStore } from '@/store/action-store';
import { useGlobalModalsStore } from '@/store/player-inspect-store';
import { useSettings } from '@/store/settings-store';
import { PlayerIdentity } from '../shared/PlayerIdentity';
import { RelativeTime } from '../shared/RelativeTime';
import { WidgetEmptyState } from '../shared/WidgetEmptyState';
import { ActionBadge } from './ActionBadge';
import ActionDetailDialog from './ActionDetailDialog';
import { useCallback, useEffect, useMemo, useState } from 'react';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const PAGE_SIZE_OPTIONS = [15, 25, 50] as const;

type ExplorerMode = 'query' | 'live';

interface ActionFilterState {
    actor: string;
    target: string;
    category: 'all' | ActionCategory;
    actionTypeId: string;
    serverName: string;
    fromDate: string;
    toDate: string;
    onlyEvidence: boolean;
}

const DEFAULT_FILTERS: ActionFilterState = {
    actor: '',
    target: '',
    category: 'all',
    actionTypeId: 'all',
    serverName: '',
    fromDate: '',
    toDate: '',
    onlyEvidence: false,
};

function countActiveFilters(filters: ActionFilterState): number {
    let count = 0;
    if (filters.actor.trim()) count++;
    if (filters.target.trim()) count++;
    if (filters.category !== 'all') count++;
    if (filters.actionTypeId !== 'all') count++;
    if (filters.serverName.trim()) count++;
    if (filters.fromDate) count++;
    if (filters.toDate) count++;
    if (filters.onlyEvidence) count++;
    return count;
}

function countAdvancedFilters(filters: ActionFilterState): number {
    let count = 0;
    if (filters.actor.trim()) count++;
    if (filters.target.trim()) count++;
    if (filters.actionTypeId !== 'all') count++;
    if (filters.serverName.trim()) count++;
    if (filters.fromDate) count++;
    if (filters.toDate) count++;
    return count;
}

const buildActionQueryRequest = (
    filters: ActionFilterState,
    page: number,
    pageSize: number
): ActionQueryRequest => {
    const actor = filters.actor.trim();
    const target = filters.target.trim();
    const serverName = filters.serverName.trim();
    const fromMs = filters.fromDate ? new Date(filters.fromDate).getTime() : undefined;
    const toMs = filters.toDate ? new Date(filters.toDate).getTime() : undefined;

    return ActionQueryRequest.create({
        page,
        pageSize,
        actorUuid: actor && UUID_REGEX.test(actor) ? actor : undefined,
        actorName: actor && !UUID_REGEX.test(actor) ? actor : undefined,
        targetUuid: target && UUID_REGEX.test(target) ? target : undefined,
        targetName: target && !UUID_REGEX.test(target) ? target : undefined,
        actionCategory: filters.category === 'all' ? undefined : filters.category,
        actionTypeId: filters.actionTypeId === 'all' ? undefined : filters.actionTypeId,
        serverName: serverName || undefined,
        fromTimestamp: fromMs && !Number.isNaN(fromMs) ? fromMs : undefined,
        toTimestamp: toMs && !Number.isNaN(toMs) ? toMs : undefined,
        isEvidence: filters.onlyEvidence ? true : undefined,
    });
};

const HIGHLIGHTED_METADATA_KEYS = [
    'message',
    'msg',
    'command',
    'cmd',
    'reason',
    'note',
    'content',
    'text',
    'duration',
    'target_server',
    'to_server',
    'server',
    'world',
    'details',
    'description',
    'value',
] as const;

function getActionMetadataRecord(action: ActionEntry): Record<string, string> {
    if (action.metadata && Object.keys(action.metadata).length > 0) {
        return action.metadata;
    }
    if (action.metadataJson) {
        try {
            const parsed = JSON.parse(action.metadataJson);
            if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
                return Object.fromEntries(
                    Object.entries(parsed).map(([k, v]) => [k, v == null ? '' : String(v)])
                );
            }
        } catch {
            // Ignore malformed metadataJson
        }
    }
    return {};
}

function getHighlightedMetadata(action: ActionEntry): { key: string; value: string } | null {
    const metadata = getActionMetadataRecord(action);
    const entries = Object.entries(metadata).filter(([, value]) => value.trim().length > 0);
    if (entries.length === 0) return null;

    const byLowerKey = new Map(entries.map(([k, v]) => [k.toLowerCase(), { key: k, value: v }]));
    const typeId = action.actionTypeId?.toLowerCase() ?? '';

    let preferredKeys: readonly string[] = HIGHLIGHTED_METADATA_KEYS;
    if (action.actionType === ActionType.PLAYER_CHAT || typeId.includes('chat')) {
        preferredKeys = ['message', 'msg', 'content', 'text', ...HIGHLIGHTED_METADATA_KEYS];
    } else if (action.actionType === ActionType.PLAYER_COMMAND || typeId.includes('command')) {
        preferredKeys = ['command', 'cmd', 'message', ...HIGHLIGHTED_METADATA_KEYS];
    }

    for (const key of preferredKeys) {
        const match = byLowerKey.get(key);
        if (match) return match;
    }

    return { key: entries[0][0], value: entries[0][1] };
}

function matchesLiveFilters(action: ActionEntry, filters: ActionFilterState, quickSearch: string): boolean {
    if (filters.category !== 'all' && action.actionCategory !== filters.category) {
        return false;
    }
    if (filters.actionTypeId !== 'all' && action.actionTypeId !== filters.actionTypeId) {
        return false;
    }
    if (filters.onlyEvidence && !action.isEvidence) {
        return false;
    }

    const actorQuery = filters.actor.trim().toLowerCase();
    if (actorQuery) {
        const matchesActor =
            action.actor?.username?.toLowerCase().includes(actorQuery) ||
            action.actor?.uuid?.toLowerCase().includes(actorQuery);
        if (!matchesActor) return false;
    }

    const targetQuery = filters.target.trim().toLowerCase();
    if (targetQuery) {
        const matchesTarget =
            action.target?.username?.toLowerCase().includes(targetQuery) ||
            action.target?.uuid?.toLowerCase().includes(targetQuery);
        if (!matchesTarget) return false;
    }

    const serverQuery = filters.serverName.trim().toLowerCase();
    if (serverQuery && !action.serverName?.toLowerCase().includes(serverQuery)) {
        return false;
    }

    const tsMs = normalizeTimestampMs(action.createdAt);
    if (filters.fromDate) {
        const fromMs = new Date(filters.fromDate).getTime();
        if (!Number.isNaN(fromMs) && tsMs < fromMs) return false;
    }
    if (filters.toDate) {
        const toMs = new Date(filters.toDate).getTime();
        if (!Number.isNaN(toMs) && tsMs > toMs) return false;
    }

    const q = quickSearch.trim().toLowerCase();
    if (q) {
        const metadataValues = Object.values(getActionMetadataRecord(action));
        const matchesQuick =
            action.actor?.username?.toLowerCase().includes(q) ||
            action.actor?.uuid?.toLowerCase().includes(q) ||
            action.target?.username?.toLowerCase().includes(q) ||
            action.target?.uuid?.toLowerCase().includes(q) ||
            action.serverName?.toLowerCase().includes(q) ||
            action.actionTypeId?.toLowerCase().includes(q) ||
            metadataValues.some((v) => v.toLowerCase().includes(q));
        if (!matchesQuick) return false;
    }

    return true;
}

const columnHelper = createColumnHelper<DataTableFeatures, ActionEntry>();

export const ActionsExplorer = () => {
    const { t } = useTranslation();
    const { timeFormat } = useSettings();
    const { serverApi, isAuthenticated } = useDaiana();
    const liveActions = useActionStore((state) => state.liveActions);
    const actionRegistry = useActionStore((state) => state.actionRegistry);
    const cacheActions = useActionStore((state) => state.cacheActions);
    const clearLiveActions = useActionStore((state) => state.clearActions);

    const [mode, setMode] = useState<ExplorerMode>('query');
    const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
    const [liveSearch, setLiveSearch] = useState('');

    const [draftFilters, setDraftFilters] = useState<ActionFilterState>(DEFAULT_FILTERS);
    const [appliedFilters, setAppliedFilters] = useState<ActionFilterState>(DEFAULT_FILTERS);
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState<number>(15);
    const [refreshNonce, setRefreshNonce] = useState(0);

    const [actions, setActions] = useState<ActionEntry[]>([]);
    const [pagination, setPagination] = useState<Pagination | null>(null);
    const [loading, setLoading] = useState(false);
    const [hasError, setHasError] = useState(false);
    const [selectedAction, setSelectedAction] = useState<ActionEntry | undefined>(undefined);

    const sortedActionDefinitions = useMemo(
        () =>
            Array.from(actionRegistry.values()).sort((a, b) =>
                a.displayName.localeCompare(b.displayName)
            ),
        [actionRegistry]
    );

    const activeFilterCount = useMemo(
        () => countActiveFilters(mode === 'live' ? draftFilters : appliedFilters),
        [appliedFilters, draftFilters, mode]
    );
    const advancedFilterCount = useMemo(() => countAdvancedFilters(draftFilters), [draftFilters]);

    const filteredLiveActions = useMemo(
        () => liveActions.filter((action) => matchesLiveFilters(action, draftFilters, liveSearch)),
        [draftFilters, liveActions, liveSearch]
    );

    useEffect(() => {
        if (mode !== 'query' || !serverApi || !isAuthenticated) return;

        let cancelled = false;
        setLoading(true);
        setHasError(false);

        const request = buildActionQueryRequest(appliedFilters, page, pageSize);

        serverApi
            .sendRequest(request, ActionQueryRequest, ActionQueryResponse)
            .then((res) => {
                if (cancelled) return;
                setActions(res.actions);
                setPagination(res.pagination ?? null);
                cacheActions(res.actions);
            })
            .catch((err) => {
                if (cancelled) return;
                console.error('Failed to query ActionQueryRequest:', err);
                setHasError(true);
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });

        return () => {
            cancelled = true;
        };
    }, [appliedFilters, cacheActions, isAuthenticated, mode, page, pageSize, refreshNonce, serverApi]);

    const handleApplyFilters = (event: React.FormEvent) => {
        event.preventDefault();
        setPage(1);
        setAppliedFilters({ ...draftFilters });
    };

    const handleQuickCategoryChange = (category: 'all' | ActionCategory) => {
        const nextFilters: ActionFilterState = { ...draftFilters, category };
        setDraftFilters(nextFilters);
        setAppliedFilters(nextFilters);
        setPage(1);
    };

    const handleToggleEvidence = () => {
        const nextFilters: ActionFilterState = {
            ...draftFilters,
            onlyEvidence: !draftFilters.onlyEvidence,
        };
        setDraftFilters(nextFilters);
        setAppliedFilters(nextFilters);
        setPage(1);
    };

    const handleResetFilters = () => {
        setLiveSearch('');
        setDraftFilters(DEFAULT_FILTERS);
        setAppliedFilters(DEFAULT_FILTERS);
        setPage(1);
    };

    const handleRefresh = () => {
        setRefreshNonce((n) => n + 1);
    };

    const openCreatePunishment = useGlobalModalsStore((state) => state.openCreatePunishment);
    const [selectedActionIds, setSelectedActionIds] = useState<number[]>([]);

    const toggleActionSelection = useCallback((id: number) => {
        if (!id || id <= 0) return;
        setSelectedActionIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
    }, []);

    const handlePunishSelected = () => {
        if (selectedActionIds.length === 0) return;
        const allAvailable = [...actions, ...liveActions];
        const selectedEntries = selectedActionIds
            .map((id) => allAvailable.find((a) => a.id === id))
            .filter((a): a is ActionEntry => Boolean(a));
        const uniqueActors = Array.from(
            new Set(selectedEntries.map((a) => a.actor?.username).filter((u): u is string => Boolean(u)))
        );
        openCreatePunishment({
            target: uniqueActors.length === 1 ? uniqueActors[0] : undefined,
            attachedActionIds: selectedActionIds,
        });
        setSelectedActionIds([]);
    };

    const getCategoryLabel = useCallback(
        (category: ActionCategory) => {
            switch (category) {
                case ActionCategory.CATEGORY_STAFF:
                    return t('actions.categories.staff');
                case ActionCategory.CATEGORY_PLAYER:
                    return t('actions.categories.player');
                case ActionCategory.CATEGORY_SYSTEM:
                    return t('actions.categories.system');
                default:
                    return t('actions.categories.unknown');
            }
        },
        [t]
    );

    const columns = useMemo(
        () =>
            columnHelper.columns([
                columnHelper.display({
                    id: 'select',
                    enableHiding: false,
                    cell: ({ row }) => {
                        const id = row.original.id;
                        if (!id || id <= 0) return null;
                        return (
                            <div className='flex items-center' onClick={(e) => e.stopPropagation()}>
                                <Checkbox
                                    checked={selectedActionIds.includes(id)}
                                    onCheckedChange={() => toggleActionSelection(id)}
                                    aria-label={`Select action #${id}`}
                                />
                            </div>
                        );
                    },
                }),
                columnHelper.accessor('actor.username', {
                    id: 'actor',
                    enableSorting: false,
                    header: ({ column }) => <DataTableColumnHeader column={column} title={t('actions.actor')} />,
                    cell: ({ row }) => {
                        const action = row.original;
                        return (
                            <PlayerIdentity
                                username={action.actor?.username}
                                uuid={action.actor?.uuid}
                                avatarSize='sm'
                                inspectable={Boolean(action.actor?.username || action.actor?.uuid)}
                            />
                        );
                    },
                    meta: { label: t('actions.actor') },
                }),
                columnHelper.accessor('actionType', {
                    id: 'action',
                    enableSorting: false,
                    header: ({ column }) => <DataTableColumnHeader column={column} title={t('actions.action')} />,
                    cell: ({ row }) => {
                        const action = row.original;
                        return (
                            <div className='flex flex-wrap items-center gap-1.5'>
                                <ActionBadge action={action} />
                                {action.isEvidence && (
                                    <Badge
                                        variant='outline'
                                        className='gap-1 border-amber-500/40 bg-amber-500/10 text-[10px] text-amber-700 dark:text-amber-300'
                                    >
                                        <ShieldCheck className='size-3' />
                                        {t('actions.evidence')}
                                    </Badge>
                                )}
                            </div>
                        );
                    },
                    meta: { label: t('actions.action') },
                }),
                columnHelper.accessor('target.username', {
                    id: 'target',
                    enableSorting: false,
                    header: ({ column }) => <DataTableColumnHeader column={column} title={t('actions.target')} />,
                    cell: ({ row }) => {
                        const action = row.original;
                        if (!action.target?.username && !action.target?.uuid) {
                            return <span className='text-xs text-muted-foreground'>{t('actions.noTarget')}</span>;
                        }
                        return (
                            <PlayerIdentity
                                username={action.target.username}
                                uuid={action.target.uuid}
                                avatarSize='sm'
                                inspectable
                            />
                        );
                    },
                    meta: { label: t('actions.target') },
                }),
                columnHelper.display({
                    id: 'metadata',
                    enableSorting: false,
                    header: t('actions.metadata'),
                    cell: ({ row }) => {
                        const highlighted = getHighlightedMetadata(row.original);
                        if (!highlighted) {
                            return <span className='text-xs text-muted-foreground'>—</span>;
                        }
                        return (
                            <div
                                className='flex max-w-60 items-center gap-1.5 text-xs'
                                title={`${highlighted.key}: ${highlighted.value}`}
                            >
                                <span className='shrink-0 rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground'>
                                    {highlighted.key}
                                </span>
                                <span className='truncate font-mono text-foreground'>{highlighted.value}</span>
                            </div>
                        );
                    },
                    meta: { label: t('actions.metadata') },
                }),
                columnHelper.accessor('actionCategory', {
                    id: 'category',
                    enableSorting: false,
                    header: t('actions.category'),
                    cell: ({ row }) => (
                        <Badge variant='secondary' className='text-[10px]'>
                            {getCategoryLabel(row.original.actionCategory)}
                        </Badge>
                    ),
                    meta: { label: t('actions.category') },
                }),
                columnHelper.accessor('serverName', {
                    id: 'server',
                    enableSorting: false,
                    header: t('actions.locationServer'),
                    cell: ({ row }) => {
                        const action = row.original;
                        const loc = formatLocation(action.location);
                        return (
                            <div className='flex flex-col text-xs'>
                                <span className='font-medium'>{action.serverName || '—'}</span>
                                {loc && <span className='text-[11px] text-muted-foreground'>{loc}</span>}
                            </div>
                        );
                    },
                    meta: { label: t('actions.locationServer') },
                }),
                columnHelper.accessor('createdAt', {
                    id: 'timestamp',
                    enableSorting: false,
                    header: t('actions.timestamp'),
                    cell: ({ row }) => {
                        const tsMs = normalizeTimestampMs(row.original.createdAt);
                        return (
                            <div className='flex flex-col'>
                                <span className='text-xs tabular-nums'>
                                    {formatActionTimestamp(row.original.createdAt)}
                                </span>
                                <RelativeTime timestamp={tsMs} />
                            </div>
                        );
                    },
                    meta: { label: t('actions.timestamp') },
                }),
                columnHelper.display({
                    id: 'details',
                    enableHiding: false,
                    cell: ({ row }) => (
                        <div className='flex justify-end' onClick={(e) => e.stopPropagation()}>
                            <Button
                                type='button'
                                variant='ghost'
                                size='icon-xs'
                                aria-label={t('common.details')}
                                onClick={() => setSelectedAction(row.original)}
                            >
                                <IconEye className='size-4' />
                            </Button>
                        </div>
                    ),
                }),
            ]),
        [getCategoryLabel, selectedActionIds, t, timeFormat, toggleActionSelection]
    );

    const totalPages = Math.max(1, pagination?.totalPages ?? 1);
    const totalElements = mode === 'live' ? filteredLiveActions.length : (pagination?.totalElements ?? actions.length);
    const displayedData = mode === 'live' ? filteredLiveActions : actions;

    return (
        <div className='flex flex-col gap-4'>
            <Card>
                <CardHeader>
                    <div className='flex flex-wrap items-center gap-2'>
                        <Filter className='size-4 text-muted-foreground' />
                        <CardTitle className='text-base'>{t('actions.title')}</CardTitle>
                        <Badge variant='secondary' className='font-mono text-[11px]'>
                            {totalElements}
                        </Badge>
                    </div>
                    <CardDescription>{t('actions.description')}</CardDescription>
                    <CardAction className='flex flex-wrap items-center gap-2'>
                        <Tabs value={mode} onValueChange={(v) => setMode(v as ExplorerMode)}>
                            <TabsList className='h-8'>
                                <TabsTrigger value='query' className='gap-1.5 px-2.5 text-xs'>
                                    <History className='size-3.5' />
                                    {t('actions.queryTab')}
                                </TabsTrigger>
                                <TabsTrigger value='live' className='gap-1.5 px-2.5 text-xs'>
                                    <span className='size-1.5 animate-pulse rounded-full bg-emerald-500' />
                                    {t('actions.liveTab')}
                                    <Badge variant='secondary' className='ml-0.5 h-4 px-1 font-mono text-[10px]'>
                                        {liveActions.length}
                                    </Badge>
                                </TabsTrigger>
                            </TabsList>
                        </Tabs>

                        <DropdownMenu>
                            <DropdownMenuTrigger
                                render={
                                    <Button
                                        type='button'
                                        variant='outline'
                                        size='sm'
                                        disabled={displayedData.length === 0}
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
                                            displayedData,
                                            `actions-${new Date().toISOString().slice(0, 10)}.json`
                                        )
                                    }
                                >
                                    JSON
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                    onClick={() =>
                                        downloadCsv(
                                            displayedData.map((a) => ({
                                                id: a.id,
                                                actor: a.actor?.username || '',
                                                actorUuid: a.actor?.uuid || '',
                                                actionType: a.actionTypeId || a.actionType,
                                                target: a.target?.username || '',
                                                category: getCategoryLabel(a.actionCategory),
                                                server: a.serverName || '',
                                                isEvidence: a.isEvidence,
                                                metadata: JSON.stringify(getActionMetadataRecord(a)),
                                                createdAt: new Date(normalizeTimestampMs(a.createdAt)).toISOString(),
                                            })),
                                            `actions-${new Date().toISOString().slice(0, 10)}.csv`
                                        )
                                    }
                                >
                                    CSV
                                </DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>

                        {mode === 'query' ? (
                            <Button
                                type='button'
                                variant='outline'
                                size='sm'
                                onClick={handleRefresh}
                                disabled={loading || !isAuthenticated}
                            >
                                <RefreshCw className={loading ? 'size-3.5 animate-spin' : 'size-3.5'} />
                                {t('actions.refreshButton')}
                            </Button>
                        ) : (
                            <Button
                                type='button'
                                variant='outline'
                                size='sm'
                                onClick={clearLiveActions}
                                disabled={liveActions.length === 0}
                            >
                                <Trash2 className='size-3.5' />
                                {t('actions.clearLiveBuffer')}
                            </Button>
                        )}
                    </CardAction>
                </CardHeader>

                <CardContent className='flex flex-col gap-3'>
                    {/* Quick Filter Bar */}
                    <div className='flex flex-wrap items-center justify-between gap-2'>
                        <div className='flex flex-wrap items-center gap-1.5'>
                            <Button
                                type='button'
                                size='sm'
                                variant={draftFilters.category === 'all' ? 'default' : 'outline'}
                                onClick={() => handleQuickCategoryChange('all')}
                                className='h-8 text-xs'
                            >
                                {t('actions.allCategories')}
                            </Button>
                            <Button
                                type='button'
                                size='sm'
                                variant={draftFilters.category === ActionCategory.CATEGORY_STAFF ? 'default' : 'outline'}
                                onClick={() => handleQuickCategoryChange(ActionCategory.CATEGORY_STAFF)}
                                className='h-8 gap-1 text-xs'
                            >
                                <Shield className='size-3.5' />
                                {t('actions.categories.staff')}
                            </Button>
                            <Button
                                type='button'
                                size='sm'
                                variant={
                                    draftFilters.category === ActionCategory.CATEGORY_PLAYER ? 'default' : 'outline'
                                }
                                onClick={() => handleQuickCategoryChange(ActionCategory.CATEGORY_PLAYER)}
                                className='h-8 gap-1 text-xs'
                            >
                                <User className='size-3.5' />
                                {t('actions.categories.player')}
                            </Button>
                            <Button
                                type='button'
                                size='sm'
                                variant={
                                    draftFilters.category === ActionCategory.CATEGORY_SYSTEM ? 'default' : 'outline'
                                }
                                onClick={() => handleQuickCategoryChange(ActionCategory.CATEGORY_SYSTEM)}
                                className='h-8 text-xs'
                            >
                                {t('actions.categories.system')}
                            </Button>
                        </div>

                        <div className='flex flex-wrap items-center gap-2'>
                            {mode === 'live' && (
                                <div className='relative w-56'>
                                    <Search className='pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground' />
                                    <Input
                                        type='text'
                                        placeholder={t('actions.searchPlaceholder')}
                                        value={liveSearch}
                                        onChange={(e) => setLiveSearch(e.target.value)}
                                        className='h-8 pr-7 pl-8 text-xs'
                                    />
                                    {liveSearch && (
                                        <button
                                            type='button'
                                            onClick={() => setLiveSearch('')}
                                            className='absolute top-1/2 right-2 -translate-y-1/2 text-muted-foreground hover:text-foreground'
                                            aria-label={t('actions.clearFilters')}
                                        >
                                            <X className='size-3.5' />
                                        </button>
                                    )}
                                </div>
                            )}

                            <Button
                                type='button'
                                size='sm'
                                variant={draftFilters.onlyEvidence ? 'default' : 'outline'}
                                onClick={handleToggleEvidence}
                                className={
                                    draftFilters.onlyEvidence
                                        ? 'h-8 gap-1.5 border-amber-500/40 bg-amber-600 text-xs text-white hover:bg-amber-700'
                                        : 'h-8 gap-1.5 text-xs'
                                }
                            >
                                <ShieldCheck className='size-3.5' />
                                {t('actions.evidenceFilter')}
                            </Button>

                            <Button
                                type='button'
                                size='sm'
                                variant={showAdvancedFilters ? 'secondary' : 'outline'}
                                onClick={() => setShowAdvancedFilters((prev) => !prev)}
                                className='h-8 gap-1.5 text-xs'
                            >
                                <SlidersHorizontal className='size-3.5' />
                                {t('actions.filters')}
                                {advancedFilterCount > 0 && (
                                    <Badge variant='secondary' className='h-4 px-1 font-mono text-[10px]'>
                                        {advancedFilterCount}
                                    </Badge>
                                )}
                            </Button>

                            {(activeFilterCount > 0 || liveSearch.trim().length > 0) && (
                                <Button
                                    type='button'
                                    variant='ghost'
                                    size='sm'
                                    onClick={handleResetFilters}
                                    disabled={loading && mode === 'query'}
                                    className='h-8 gap-1 text-xs'
                                >
                                    <RotateCcw className='size-3.5' />
                                    {t('actions.clearFilters')}
                                </Button>
                            )}
                        </div>
                    </div>

                    {/* Collapsible Advanced Filters Panel */}
                    {showAdvancedFilters && (
                        <form
                            onSubmit={handleApplyFilters}
                            className='flex flex-col gap-3 rounded-lg border border-border/80 bg-muted/20 p-3'
                        >
                            <div className='grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3'>
                                <div className='flex flex-col gap-1.5'>
                                    <Label htmlFor='filter-actor' className='text-xs'>
                                        {t('actions.actorFilter')}
                                    </Label>
                                    <Input
                                        id='filter-actor'
                                        placeholder={t('actions.userPlaceholder')}
                                        value={draftFilters.actor}
                                        onChange={(e) =>
                                            setDraftFilters((prev) => ({ ...prev, actor: e.target.value }))
                                        }
                                    />
                                </div>

                                <div className='flex flex-col gap-1.5'>
                                    <Label htmlFor='filter-target' className='text-xs'>
                                        {t('actions.targetFilter')}
                                    </Label>
                                    <Input
                                        id='filter-target'
                                        placeholder={t('actions.userPlaceholder')}
                                        value={draftFilters.target}
                                        onChange={(e) =>
                                            setDraftFilters((prev) => ({ ...prev, target: e.target.value }))
                                        }
                                    />
                                </div>

                                <div className='flex flex-col gap-1.5'>
                                    <Label htmlFor='filter-type' className='text-xs'>
                                        {t('actions.filterActionType')}
                                    </Label>
                                    <select
                                        id='filter-type'
                                        value={draftFilters.actionTypeId}
                                        onChange={(e) =>
                                            setDraftFilters((prev) => ({ ...prev, actionTypeId: e.target.value }))
                                        }
                                        className='h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30'
                                    >
                                        <option value='all'>{t('actions.allTypes')}</option>
                                        {sortedActionDefinitions.map((def) => (
                                            <option key={def.id} value={def.id}>
                                                {def.displayName}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div className='flex flex-col gap-1.5'>
                                    <Label htmlFor='filter-server' className='text-xs'>
                                        {t('actions.serverFilter')}
                                    </Label>
                                    <Input
                                        id='filter-server'
                                        placeholder={t('actions.serverNodePlaceholder')}
                                        value={draftFilters.serverName}
                                        onChange={(e) =>
                                            setDraftFilters((prev) => ({ ...prev, serverName: e.target.value }))
                                        }
                                    />
                                </div>

                                <div className='flex flex-col gap-1.5'>
                                    <Label htmlFor='filter-from' className='text-xs'>
                                        {t('actions.fromDate')}
                                    </Label>
                                    <Input
                                        id='filter-from'
                                        type='datetime-local'
                                        value={draftFilters.fromDate}
                                        onChange={(e) =>
                                            setDraftFilters((prev) => ({ ...prev, fromDate: e.target.value }))
                                        }
                                    />
                                </div>

                                <div className='flex flex-col gap-1.5'>
                                    <Label htmlFor='filter-to' className='text-xs'>
                                        {t('actions.toDate')}
                                    </Label>
                                    <Input
                                        id='filter-to'
                                        type='datetime-local'
                                        value={draftFilters.toDate}
                                        onChange={(e) =>
                                            setDraftFilters((prev) => ({ ...prev, toDate: e.target.value }))
                                        }
                                    />
                                </div>
                            </div>

                            {mode === 'query' && (
                                <div className='flex flex-wrap items-center justify-end gap-2 border-t border-border/60 pt-2.5'>
                                    <Button
                                        type='button'
                                        variant='ghost'
                                        size='sm'
                                        onClick={handleResetFilters}
                                        disabled={loading}
                                    >
                                        <RotateCcw className='size-3.5' />
                                        {t('actions.clearFilters')}
                                    </Button>
                                    <Button type='submit' size='sm' disabled={loading || !isAuthenticated}>
                                        <Search className='size-3.5' />
                                        {t('actions.queryButton')}
                                    </Button>
                                </div>
                            )}
                        </form>
                    )}
                </CardContent>
            </Card>

            {mode === 'query' && hasError && (
                <Alert variant='destructive'>
                    <AlertDescription>{t('actions.queryError')}</AlertDescription>
                </Alert>
            )}

            <Card>
                <CardHeader>
                    <CardTitle className='flex items-center gap-2'>
                        <span>{mode === 'live' ? t('actions.liveTab') : t('actions.queryTab')}</span>
                        {mode === 'live' && (
                            <Badge
                                variant='outline'
                                className='h-5 gap-1 border-emerald-500/30 bg-emerald-500/10 text-[10px] font-medium text-emerald-600 dark:text-emerald-400'
                            >
                                <span className='size-1.5 animate-pulse rounded-full bg-emerald-500' />
                                {t('actions.liveBadge')}
                            </Badge>
                        )}
                    </CardTitle>
                    <CardDescription>{t('actions.totalCount', { count: totalElements })}</CardDescription>
                </CardHeader>

                <CardContent className='flex flex-col gap-4'>
                    {mode === 'query' && loading && actions.length === 0 ? (
                        <div className='flex flex-col gap-2'>
                            {Array.from({ length: 6 }).map((_, idx) => (
                                <Skeleton key={idx} className='h-11 w-full rounded-lg' />
                            ))}
                        </div>
                    ) : (
                        <DataTable
                            columns={columns}
                            data={displayedData}
                            ariaLabel={t('actions.title')}
                            pageSize={pageSize}
                            showPagination={mode === 'live'}
                            showViewOptions
                            onRowClick={(action) => setSelectedAction(action)}
                            emptyState={
                                <WidgetEmptyState
                                    icon={<Activity />}
                                    title={
                                        activeFilterCount > 0 || liveSearch.trim().length > 0
                                            ? t('actions.noResultsTitle')
                                            : t('actions.noActionsTitle')
                                    }
                                    description={
                                        activeFilterCount > 0 || liveSearch.trim().length > 0
                                            ? t('actions.noResultsDesc')
                                            : t('actions.noActionsDesc')
                                    }
                                />
                            }
                        />
                    )}

                    {mode === 'query' && (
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
                                    className='h-7 rounded-md border border-input bg-transparent px-2 text-xs text-foreground outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/50 dark:bg-input/30'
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
                                    {t('actions.pageInfo', { current: page, total: totalPages })}
                                </span>
                                <div className='flex items-center gap-1'>
                                    <Button
                                        type='button'
                                        variant='outline'
                                        size='sm'
                                        disabled={loading || !pagination?.hasPrevious}
                                        onClick={() => setPage((p) => Math.max(1, p - 1))}
                                    >
                                        <ChevronLeft className='size-3.5' />
                                        {t('actions.previous')}
                                    </Button>
                                    <Button
                                        type='button'
                                        variant='outline'
                                        size='sm'
                                        disabled={loading || !pagination?.hasNext}
                                        onClick={() => setPage((p) => p + 1)}
                                    >
                                        {t('actions.next')}
                                        <ChevronRight className='size-3.5' />
                                    </Button>
                                </div>
                            </div>
                        </div>
                    )}
                </CardContent>
            </Card>

            {selectedActionIds.length > 0 && (
                <div className='sticky bottom-4 z-30 mx-auto flex flex-wrap items-center gap-3 rounded-xl border border-border bg-popover/95 px-4 py-2.5 text-xs shadow-lg backdrop-blur-sm'>
                    <span className='font-medium text-foreground'>
                        {t('actions.selectedCount', { count: selectedActionIds.length })}
                    </span>
                    <Button
                        type='button'
                        size='sm'
                        variant='destructive'
                        onClick={handlePunishSelected}
                        className='h-7 gap-1.5 text-xs'
                    >
                        <Gavel className='size-3.5' />
                        {t('actions.punishWithSelected')}
                    </Button>
                    <Button
                        type='button'
                        size='sm'
                        variant='ghost'
                        onClick={() => setSelectedActionIds([])}
                        className='h-7 text-xs'
                    >
                        {t('actions.clearSelection')}
                    </Button>
                </div>
            )}

            <ActionDetailDialog selectedAction={selectedAction} onClose={() => setSelectedAction(undefined)} />
        </div>
    );
};
