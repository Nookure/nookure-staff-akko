import { ActionBadge } from '@/components/editor/actions/ActionBadge';
import ActionDetailDialog from '@/components/editor/actions/ActionDetailDialog';
import { ActionMetadataPreview, getActionMetadataMap } from '@/components/editor/actions/ActionMetadataPreview';
import { DateRangePicker, type DateTimeRange } from '@/components/editor/shared/DateRangePicker';
import { PlayerIdentity } from '@/components/editor/shared/PlayerIdentity';
import { RelativeTime } from '@/components/editor/shared/RelativeTime';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useDaiana } from '@/hooks/daiana';
import { useTranslation } from '@/i18n/i18n';
import { normalizeTimestampMs } from '@/lib/utils';
import {
    ActionCategory,
    ActionQueryRequest,
    ActionQueryResponse,
    type ActionEntry,
    type Pagination,
} from '@/protocol/action';
import { useActionStore } from '@/store/action-store';
import {
    ChevronLeft,
    ChevronRight,
    Eye,
    History,
    MessageSquare,
    RefreshCw,
    Search,
    Shield,
    ShieldCheck,
    Terminal,
    User,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';

interface ActionPickerModalProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    initialSelectedIds?: number[];
    initialActorFilter?: string;
    onConfirm: (selectedActionIds: number[]) => void;
}

const EMPTY_IDS: number[] = [];
const PAGE_SIZE_OPTIONS = [15, 30, 50] as const;
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const ActionPickerModal = ({
    open,
    onOpenChange,
    initialSelectedIds = EMPTY_IDS,
    initialActorFilter = '',
    onConfirm,
}: ActionPickerModalProps) => {
    const { t } = useTranslation();
    const { serverApi, isAuthenticated } = useDaiana();
    const liveActions = useActionStore((state) => state.liveActions);
    const actionRegistry = useActionStore((state) => state.actionRegistry);
    const cacheActions = useActionStore((state) => state.cacheActions);

    const [sourceTab, setSourceTab] = useState<'query' | 'live'>('query');
    const [actorFilter, setActorFilter] = useState(initialActorFilter);
    const [onlyEvidence, setOnlyEvidence] = useState(false);
    const [category, setCategory] = useState<'all' | ActionCategory>('all');
    const [actionTypeId, setActionTypeId] = useState<string>('all');
    const [dateRange, setDateRange] = useState<DateTimeRange>({});
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState<number>(30);
    const [pagination, setPagination] = useState<Pagination | null>(null);
    const [selectedIds, setSelectedIds] = useState<number[]>(initialSelectedIds);
    const [inspectedAction, setInspectedAction] = useState<ActionEntry | undefined>(undefined);

    const [queriedActions, setQueriedActions] = useState<ActionEntry[]>([]);
    const [loading, setLoading] = useState(false);
    const [refreshNonce, setRefreshNonce] = useState(0);
    const wasOpenRef = useRef(false);

    const sortedActionDefinitions = useMemo(
        () => Array.from(actionRegistry.values()).sort((a, b) => a.displayName.localeCompare(b.displayName)),
        [actionRegistry]
    );

    useEffect(() => {
        const justOpened = open && !wasOpenRef.current;
        wasOpenRef.current = open;
        if (!justOpened) return;
        setSelectedIds(initialSelectedIds);
        setPage(1);
        if (initialActorFilter) {
            setActorFilter(initialActorFilter);
        }
    }, [open, initialActorFilter, initialSelectedIds]);

    useEffect(() => {
        if (!open || sourceTab !== 'query' || !serverApi || !isAuthenticated) return;

        let cancelled = false;
        setLoading(true);

        const trimmed = actorFilter.trim();
        const fromTimestamp = dateRange.from ? dateRange.from.getTime() : undefined;
        const toTimestamp = dateRange.to ? dateRange.to.getTime() : undefined;

        const request = ActionQueryRequest.create({
            page,
            pageSize,
            actorUuid: trimmed && UUID_REGEX.test(trimmed) ? trimmed : undefined,
            actorName: trimmed && !UUID_REGEX.test(trimmed) ? trimmed : undefined,
            actionCategory: category === 'all' ? undefined : category,
            actionTypeId: actionTypeId === 'all' ? undefined : actionTypeId,
            fromTimestamp,
            toTimestamp,
            isEvidence: onlyEvidence ? true : undefined,
        });

        serverApi
            .sendRequest(request, ActionQueryRequest, ActionQueryResponse)
            .then((res) => {
                if (cancelled) return;
                setQueriedActions(res.actions);
                setPagination(res.pagination ?? null);
                cacheActions(res.actions);
            })
            .catch((err) => {
                if (!cancelled) console.error('ActionPickerModal query failed:', err);
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });

        return () => {
            cancelled = true;
        };
    }, [
        actionTypeId,
        actorFilter,
        cacheActions,
        category,
        dateRange.from,
        dateRange.to,
        isAuthenticated,
        onlyEvidence,
        open,
        page,
        pageSize,
        refreshNonce,
        serverApi,
        sourceTab,
    ]);

    const displayedActions = useMemo(() => {
        if (sourceTab === 'query') return queriedActions;
        const q = actorFilter.trim().toLowerCase();
        const fromMs = dateRange.from ? dateRange.from.getTime() : undefined;
        const toMs = dateRange.to ? dateRange.to.getTime() : undefined;
        return liveActions.filter((a) => {
            if (onlyEvidence && !a.isEvidence) return false;
            if (category !== 'all' && a.actionCategory !== category) return false;
            if (actionTypeId !== 'all' && a.actionTypeId !== actionTypeId) return false;
            if (fromMs !== undefined || toMs !== undefined) {
                const ts = normalizeTimestampMs(a.createdAt);
                if (fromMs !== undefined && ts < fromMs) return false;
                if (toMs !== undefined && ts > toMs) return false;
            }
            if (!q) return true;
            const metaValues = Object.values(getActionMetadataMap(a));
            return (
                a.actor?.username?.toLowerCase().includes(q) ||
                a.actor?.uuid?.toLowerCase().includes(q) ||
                a.target?.username?.toLowerCase().includes(q) ||
                a.serverName?.toLowerCase().includes(q) ||
                metaValues.some((v) => v.toLowerCase().includes(q))
            );
        });
    }, [
        actionTypeId,
        actorFilter,
        category,
        dateRange.from,
        dateRange.to,
        liveActions,
        onlyEvidence,
        queriedActions,
        sourceTab,
    ]);

    const toggleAction = (id: number) => {
        if (!id || id <= 0) return;
        setSelectedIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
    };

    const handleConfirm = () => {
        onConfirm(selectedIds);
        onOpenChange(false);
    };

    const selectQuickPreset = (preset: 'all' | 'chat' | 'command' | 'staff' | 'player') => {
        setPage(1);
        if (preset === 'all') {
            setCategory('all');
            setActionTypeId('all');
        } else if (preset === 'chat') {
            setCategory('all');
            setActionTypeId('PLAYER_CHAT');
        } else if (preset === 'command') {
            setCategory('all');
            setActionTypeId('PLAYER_COMMAND');
        } else if (preset === 'staff') {
            setCategory(ActionCategory.CATEGORY_STAFF);
            setActionTypeId('all');
        } else if (preset === 'player') {
            setCategory(ActionCategory.CATEGORY_PLAYER);
            setActionTypeId('all');
        }
    };

    const totalPages = Math.max(1, pagination?.totalPages ?? 1);
    const totalElements = pagination?.totalElements ?? queriedActions.length;

    return (
        <>
            <Dialog open={open} onOpenChange={onOpenChange}>
                <DialogContent className='flex max-h-[88vh] max-w-4xl flex-col gap-0 overflow-hidden p-0 sm:max-w-4xl'>
                    <DialogHeader className='border-b border-border/70 px-5 py-4'>
                        <div className='flex flex-wrap items-center justify-between gap-2 pr-6'>
                            <div>
                                <DialogTitle>{t('punishments.actionPicker.title')}</DialogTitle>
                                <DialogDescription className='mt-0.5 text-xs'>
                                    {t('punishments.actionPicker.desc')}
                                </DialogDescription>
                            </div>
                            <Tabs value={sourceTab} onValueChange={(v) => setSourceTab(v as 'query' | 'live')}>
                                <TabsList className='h-8'>
                                    <TabsTrigger value='query' className='gap-1.5 px-2.5 text-xs'>
                                        <History className='size-3.5' />
                                        {t('actions.queryTab')}
                                    </TabsTrigger>
                                    <TabsTrigger value='live' className='gap-1.5 px-2.5 text-xs'>
                                        <span className='size-1.5 animate-pulse rounded-full bg-emerald-500' />
                                        {t('actions.liveTab')}
                                    </TabsTrigger>
                                </TabsList>
                            </Tabs>
                        </div>

                        {/* Quick Type / Category Presets */}
                        <div className='mt-3 flex flex-wrap items-center gap-1.5'>
                            <Button
                                type='button'
                                size='xs'
                                variant={category === 'all' && actionTypeId === 'all' ? 'default' : 'outline'}
                                onClick={() => selectQuickPreset('all')}
                                className='h-7 text-xs'
                            >
                                {t('actions.allTypes')}
                            </Button>
                            <Button
                                type='button'
                                size='xs'
                                variant={actionTypeId === 'PLAYER_CHAT' ? 'default' : 'outline'}
                                onClick={() => selectQuickPreset('chat')}
                                className='h-7 gap-1 text-xs'
                            >
                                <MessageSquare className='size-3' />
                                {t('actions.types.playerChat')}
                            </Button>
                            <Button
                                type='button'
                                size='xs'
                                variant={actionTypeId === 'PLAYER_COMMAND' ? 'default' : 'outline'}
                                onClick={() => selectQuickPreset('command')}
                                className='h-7 gap-1 text-xs'
                            >
                                <Terminal className='size-3' />
                                {t('actions.types.playerCommand')}
                            </Button>
                            <Button
                                type='button'
                                size='xs'
                                variant={
                                    category === ActionCategory.CATEGORY_STAFF && actionTypeId === 'all'
                                        ? 'default'
                                        : 'outline'
                                }
                                onClick={() => selectQuickPreset('staff')}
                                className='h-7 gap-1 text-xs'
                            >
                                <Shield className='size-3' />
                                {t('actions.categories.staff')}
                            </Button>
                            <Button
                                type='button'
                                size='xs'
                                variant={
                                    category === ActionCategory.CATEGORY_PLAYER && actionTypeId === 'all'
                                        ? 'default'
                                        : 'outline'
                                }
                                onClick={() => selectQuickPreset('player')}
                                className='h-7 gap-1 text-xs'
                            >
                                <User className='size-3' />
                                {t('actions.categories.player')}
                            </Button>
                        </div>

                        {/* Detailed Filter Controls */}
                        <div className='mt-2.5 flex flex-wrap items-center gap-2'>
                            <div className='relative min-w-44 flex-1'>
                                <Search className='pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground' />
                                <Input
                                    value={actorFilter}
                                    onChange={(e) => {
                                        setActorFilter(e.target.value);
                                        setPage(1);
                                    }}
                                    placeholder={t('actions.actorFilter')}
                                    className='h-8 pl-8 text-xs'
                                />
                            </div>

                            <select
                                aria-label={t('actions.filterCategory')}
                                value={String(category)}
                                onChange={(e) => {
                                    setCategory(
                                        e.target.value === 'all' ? 'all' : (Number(e.target.value) as ActionCategory)
                                    );
                                    setPage(1);
                                }}
                                className='h-8 rounded-lg border border-input bg-transparent px-2.5 text-xs outline-none focus-visible:border-ring dark:bg-input/30'
                            >
                                <option value='all'>{t('actions.allCategories')}</option>
                                <option value={String(ActionCategory.CATEGORY_STAFF)}>
                                    {t('actions.categories.staff')}
                                </option>
                                <option value={String(ActionCategory.CATEGORY_PLAYER)}>
                                    {t('actions.categories.player')}
                                </option>
                                <option value={String(ActionCategory.CATEGORY_SYSTEM)}>
                                    {t('actions.categories.system')}
                                </option>
                            </select>

                            <select
                                aria-label={t('actions.filterActionType')}
                                value={actionTypeId}
                                onChange={(e) => {
                                    setActionTypeId(e.target.value);
                                    setPage(1);
                                }}
                                className='h-8 max-w-52 rounded-lg border border-input bg-transparent px-2.5 text-xs outline-none focus-visible:border-ring dark:bg-input/30'
                            >
                                <option value='all'>{t('actions.allTypes')}</option>
                                {sortedActionDefinitions.length > 0 ? (
                                    sortedActionDefinitions.map((def) => (
                                        <option key={def.id} value={def.id}>
                                            {def.displayName}
                                        </option>
                                    ))
                                ) : (
                                    <>
                                        <option value='PLAYER_CHAT'>{t('actions.types.playerChat')}</option>
                                        <option value='PLAYER_COMMAND'>{t('actions.types.playerCommand')}</option>
                                        <option value='PLAYER_LOGIN'>{t('actions.types.playerLogin')}</option>
                                        <option value='PLAYER_QUIT'>{t('actions.types.playerQuit')}</option>
                                        <option value='PLAYER_TELEPORT'>{t('actions.types.playerTeleport')}</option>
                                    </>
                                )}
                            </select>

                            <Button
                                type='button'
                                size='sm'
                                variant={onlyEvidence ? 'default' : 'outline'}
                                onClick={() => {
                                    setOnlyEvidence((prev) => !prev);
                                    setPage(1);
                                }}
                                className={
                                    onlyEvidence
                                        ? 'h-8 gap-1.5 bg-amber-600 text-xs text-white hover:bg-amber-700'
                                        : 'h-8 gap-1.5 text-xs'
                                }
                            >
                                <ShieldCheck className='size-3.5' />
                                {t('actions.evidenceFilter')}
                            </Button>

                            {sourceTab === 'query' && (
                                <Button
                                    type='button'
                                    variant='outline'
                                    size='icon-sm'
                                    onClick={() => setRefreshNonce((n) => n + 1)}
                                    disabled={loading}
                                    aria-label={t('actions.refreshButton')}
                                >
                                    <RefreshCw className={loading ? 'size-3.5 animate-spin' : 'size-3.5'} />
                                </Button>
                            )}
                        </div>

                        {/* Date Range Filter (shadcn Popover + Calendar) */}
                        <div className='mt-2 flex flex-wrap items-center gap-2'>
                            <DateRangePicker
                                value={dateRange}
                                onChange={(next) => {
                                    setDateRange(next);
                                    setPage(1);
                                }}
                                fromLabel={t('actions.fromDate')}
                                toLabel={t('actions.toDate')}
                                clearLabel={t('playersPage.resetFilters')}
                            />
                        </div>
                    </DialogHeader>

                    {/* Action list with formatted metadata */}
                    <div className='flex-1 overflow-y-auto px-5 py-3'>
                        {loading && displayedActions.length === 0 ? (
                            <div className='space-y-2'>
                                {Array.from({ length: 5 }).map((_, idx) => (
                                    <Skeleton key={idx} className='h-16 w-full rounded-lg' />
                                ))}
                            </div>
                        ) : displayedActions.length === 0 ? (
                            <div className='rounded-lg border border-dashed border-border/80 bg-muted/15 py-10 text-center text-xs text-muted-foreground'>
                                {t('actions.noResultsTitle')}
                            </div>
                        ) : (
                            <div className='space-y-2'>
                                {displayedActions.map((action) => {
                                    const isChecked = selectedIds.includes(action.id);
                                    return (
                                        <div
                                            key={action.id}
                                            onClick={() => toggleAction(action.id)}
                                            className={`flex cursor-pointer flex-col gap-2 rounded-lg border px-3 py-2.5 text-xs transition-colors ${
                                                isChecked
                                                    ? 'border-primary/60 bg-primary/5'
                                                    : 'border-border/60 bg-card/60 hover:border-border hover:bg-accent/40'
                                            }`}
                                        >
                                            <div className='flex items-center justify-between gap-3'>
                                                <div className='flex min-w-0 flex-wrap items-center gap-2.5'>
                                                    <div onClick={(e) => e.stopPropagation()}>
                                                        <Checkbox
                                                            checked={isChecked}
                                                            onCheckedChange={() => toggleAction(action.id)}
                                                        />
                                                    </div>
                                                    <PlayerIdentity
                                                        username={action.actor?.username}
                                                        uuid={action.actor?.uuid}
                                                        avatarSize='sm'
                                                    />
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
                                                    {action.target?.username && (
                                                        <span className='text-[11px] text-muted-foreground'>
                                                            →{' '}
                                                            <strong className='font-medium text-foreground'>
                                                                {action.target.username}
                                                            </strong>
                                                        </span>
                                                    )}
                                                    <span className='font-mono text-[10px] text-muted-foreground'>
                                                        #{action.id}
                                                    </span>
                                                </div>

                                                <div
                                                    className='flex shrink-0 items-center gap-2'
                                                    onClick={(e) => e.stopPropagation()}
                                                >
                                                    {action.serverName && (
                                                        <span className='hidden font-mono text-[11px] text-muted-foreground sm:inline'>
                                                            {action.serverName}
                                                        </span>
                                                    )}
                                                    <RelativeTime timestamp={normalizeTimestampMs(action.createdAt)} />
                                                    <Button
                                                        type='button'
                                                        variant='ghost'
                                                        size='icon-xs'
                                                        aria-label={t('common.details')}
                                                        onClick={() => setInspectedAction(action)}
                                                    >
                                                        <Eye className='size-3.5' />
                                                    </Button>
                                                </div>
                                            </div>

                                            <div className='pl-7'>
                                                <ActionMetadataPreview action={action} />
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>

                    {sourceTab === 'query' && (
                        <div className='flex flex-wrap items-center justify-between gap-2 border-t border-border/60 bg-muted/20 px-5 py-2 text-xs text-muted-foreground'>
                            <div className='flex items-center gap-2'>
                                <span className='tabular-nums'>
                                    {t('actions.totalCount', { count: totalElements })}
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
                                    {t('actions.pageInfo', { current: page, total: totalPages })}
                                </span>
                                <Button
                                    type='button'
                                    variant='outline'
                                    size='xs'
                                    disabled={!(pagination?.hasNext ?? page < totalPages) || loading}
                                    onClick={() => setPage((p) => p + 1)}
                                >
                                    <ChevronRight className='size-3.5' />
                                </Button>
                            </div>
                        </div>
                    )}

                    <DialogFooter className='m-0 flex-row items-center justify-between border-t border-border/70 bg-muted/40 px-5 py-3 sm:justify-between'>
                        <span className='text-xs text-muted-foreground'>
                            {t('punishments.actionPicker.selected', { count: selectedIds.length })}
                        </span>
                        <div className='flex items-center gap-2'>
                            <Button type='button' variant='outline' size='sm' onClick={() => onOpenChange(false)}>
                                {t('punishments.modal.cancel')}
                            </Button>
                            <Button type='button' size='sm' onClick={handleConfirm}>
                                {t('punishments.actionPicker.confirm', { count: selectedIds.length })}
                            </Button>
                        </div>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            <ActionDetailDialog selectedAction={inspectedAction} onClose={() => setInspectedAction(undefined)} />
        </>
    );
};
