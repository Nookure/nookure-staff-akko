import { CreatePunishmentModal } from '@/components/editor/punishments/CreatePunishmentModal';
import { PunishmentDetailModal } from '@/components/editor/punishments/PunishmentDetailModal';
import { PunishmentStatusBadge, PunishmentTypeBadge } from '@/components/editor/punishments/PunishmentTypeBadge';
import { PlayerIdentity } from '@/components/editor/shared/PlayerIdentity';
import { RelativeTime } from '@/components/editor/shared/RelativeTime';
import { WidgetEmptyState } from '@/components/editor/shared/WidgetEmptyState';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { DataTable } from '@/components/ui/data-table/data-table';
import { DataTableColumnHeader } from '@/components/ui/data-table/data-table-column-header';
import type { DataTableFeatures } from '@/components/ui/data-table/data-table-features';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useDaiana } from '@/hooks/daiana';
import { useTranslation } from '@/i18n/i18n';
import { isPunishmentEffectivelyActive } from '@/lib/punishment';
import { normalizeTimestampMs } from '@/lib/utils';
import { PunishmentQueryRequest, PunishmentQueryResponse, type PunishmentEntry } from '@/protocol/punishment';
import { usePunishmentStore } from '@/store/punishment-store';
import { IconArrowUpRight, IconEye } from '@tabler/icons-react';
import { createColumnHelper } from '@tanstack/react-table';
import { Gavel, Maximize2, Plus } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';

type WidgetFilter = 'all' | 'active' | 'pendingEvidence';

const columnHelper = createColumnHelper<DataTableFeatures, PunishmentEntry>();

export const PunishmentsWidget = () => {
    const { roomId } = useParams();
    const navigate = useNavigate();
    const { t } = useTranslation();
    const { serverApi, isAuthenticated } = useDaiana();

    const punishments = usePunishmentStore((state) => state.punishments);
    const setPunishments = usePunishmentStore((state) => state.setPunishments);

    const [filter, setFilter] = useState<WidgetFilter>('all');
    const [selectedPunishment, setSelectedPunishment] = useState<PunishmentEntry | null>(null);
    const [createModalOpen, setCreateModalOpen] = useState(false);
    const hasFetchedRef = useRef(false);

    useEffect(() => {
        if (!serverApi || !isAuthenticated || hasFetchedRef.current || punishments.length > 0) return;
        hasFetchedRef.current = true;

        const request = PunishmentQueryRequest.create({
            page: 1,
            pageSize: 25,
        });

        serverApi
            .sendRequest(request, PunishmentQueryRequest, PunishmentQueryResponse)
            .then((res) => {
                setPunishments(res.punishments, res.pagination ?? null);
            })
            .catch((err) => {
                console.error('Failed to load recent punishments for widget:', err);
            });
    }, [isAuthenticated, punishments.length, serverApi, setPunishments]);

    const activeCount = useMemo(
        () => punishments.filter((p) => isPunishmentEffectivelyActive(p)).length,
        [punishments]
    );
    const pendingEvidenceCount = useMemo(
        () => punishments.filter((p) => p.requiresEvidence && isPunishmentEffectivelyActive(p)).length,
        [punishments]
    );

    const filteredPunishments = useMemo(() => {
        if (filter === 'active') return punishments.filter((p) => isPunishmentEffectivelyActive(p));
        if (filter === 'pendingEvidence')
            return punishments.filter((p) => p.requiresEvidence && isPunishmentEffectivelyActive(p));
        return punishments;
    }, [filter, punishments]);

    const punishmentsBasePath = roomId ? `/editor/${roomId}/punishments` : '/editor/punishments';

    const columns = useMemo(
        () =>
            columnHelper.columns([
                columnHelper.accessor((row) => row.target?.username || row.targetIp || '', {
                    id: 'player',
                    enableSorting: false,
                    header: ({ column }) => (
                        <DataTableColumnHeader column={column} title={t('punishments.table.player')} />
                    ),
                    cell: ({ row }) => (
                        <PlayerIdentity
                            username={row.original.target?.username || row.original.targetIp}
                            uuid={row.original.target?.uuid}
                            avatarSize='sm'
                        />
                    ),
                    meta: { label: t('punishments.table.player') },
                }),
                columnHelper.accessor('type', {
                    id: 'type',
                    enableSorting: false,
                    header: t('punishments.table.type'),
                    cell: ({ row }) => (
                        <div className='flex flex-wrap items-center gap-1'>
                            <PunishmentTypeBadge type={row.original.type} className='text-[10px]' />
                            <PunishmentStatusBadge punishment={row.original} showSilent={false} showPendingEvidence />
                        </div>
                    ),
                    meta: { label: t('punishments.table.type') },
                }),
                columnHelper.accessor('reason', {
                    id: 'reason',
                    enableSorting: false,
                    header: t('punishments.table.reason'),
                    cell: ({ row }) => (
                        <span className='block max-w-44 truncate text-xs text-foreground' title={row.original.reason}>
                            {row.original.reason}
                        </span>
                    ),
                    meta: { label: t('punishments.table.reason') },
                }),
                columnHelper.accessor('createdAt', {
                    id: 'time',
                    enableSorting: false,
                    header: t('actions.time'),
                    cell: ({ row }) => <RelativeTime timestamp={normalizeTimestampMs(row.original.createdAt)} />,
                    meta: { label: t('actions.time') },
                }),
                columnHelper.display({
                    id: 'actions',
                    enableHiding: false,
                    cell: ({ row }) => (
                        <div className='flex justify-end gap-0.5' onClick={(e) => e.stopPropagation()}>
                            <Button
                                type='button'
                                variant='ghost'
                                size='icon-xs'
                                aria-label={t('common.details')}
                                onClick={() => setSelectedPunishment(row.original)}
                            >
                                <IconEye className='size-4' />
                            </Button>
                            <Button
                                type='button'
                                variant='ghost'
                                size='icon-xs'
                                aria-label={t('punishments.openFullscreen')}
                                onClick={() => navigate(`${punishmentsBasePath}/${row.original.id}`)}
                            >
                                <Maximize2 className='size-3.5' />
                            </Button>
                        </div>
                    ),
                }),
            ]),
        [navigate, punishmentsBasePath, t]
    );

    return (
        <Card className='h-full'>
            <CardHeader>
                <CardTitle className='flex items-center gap-2'>
                    <span>{t('punishments.widgetTitle')}</span>
                    <Badge
                        variant='outline'
                        className='h-5 gap-1 border-rose-500/30 bg-rose-500/10 text-[10px] font-medium text-rose-600 dark:text-rose-400'
                    >
                        <span className='size-1.5 animate-pulse rounded-full bg-rose-500' />
                        {t('punishments.activeCount', { count: activeCount })}
                    </Badge>
                </CardTitle>
                <CardDescription>{t('punishments.widgetDesc')}</CardDescription>
                <CardAction className='flex flex-wrap items-center gap-2'>
                    <Tabs value={filter} onValueChange={(v) => setFilter(v as WidgetFilter)}>
                        <TabsList className='h-7'>
                            <TabsTrigger value='all' className='px-2 text-[11px]'>
                                {t('punishments.filterAll', { count: punishments.length })}
                            </TabsTrigger>
                            <TabsTrigger value='active' className='px-2 text-[11px]'>
                                {t('punishments.filterActive', { count: activeCount })}
                            </TabsTrigger>
                            {pendingEvidenceCount > 0 && (
                                <TabsTrigger value='pendingEvidence' className='px-2 text-[11px]'>
                                    {t('punishments.filterEvidencePending', { count: pendingEvidenceCount })}
                                </TabsTrigger>
                            )}
                        </TabsList>
                    </Tabs>

                    <Button
                        type='button'
                        size='xs'
                        variant='destructive'
                        onClick={() => setCreateModalOpen(true)}
                        disabled={!isAuthenticated}
                        className='h-7 gap-1 text-xs'
                    >
                        <Plus className='size-3.5' />
                        {t('punishments.createSanction')}
                    </Button>

                    <Button
                        variant='ghost'
                        size='xs'
                        className='gap-1 text-xs text-muted-foreground hover:text-foreground'
                        render={
                            <Link to={punishmentsBasePath}>
                                <span>{t('punishments.viewAll')}</span>
                                <IconArrowUpRight className='size-3.5' />
                            </Link>
                        }
                    />
                </CardAction>
            </CardHeader>

            <CardContent className='flex-1'>
                <DataTable
                    columns={columns}
                    data={filteredPunishments}
                    ariaLabel={t('punishments.widgetTitle')}
                    searchColumn='player'
                    searchPlaceholder={t('punishments.searchPlaceholder')}
                    pageSize={6}
                    showViewOptions={false}
                    onRowClick={(p) => setSelectedPunishment(p)}
                    emptyState={
                        <WidgetEmptyState
                            icon={<Gavel />}
                            title={t('punishments.noPunishmentsTitle')}
                            description={t('punishments.noPunishmentsDesc')}
                        />
                    }
                />
            </CardContent>

            <PunishmentDetailModal
                punishment={selectedPunishment}
                open={Boolean(selectedPunishment)}
                onOpenChange={(open) => !open && setSelectedPunishment(null)}
            />

            <CreatePunishmentModal open={createModalOpen} onOpenChange={setCreateModalOpen} />
        </Card>
    );
};
