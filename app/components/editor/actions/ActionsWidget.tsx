import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { DataTable } from '@/components/ui/data-table/data-table';
import { DataTableColumnHeader } from '@/components/ui/data-table/data-table-column-header';
import type { DataTableFeatures } from '@/components/ui/data-table/data-table-features';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useTranslation } from '@/i18n/i18n';
import { ActionCategory, type ActionEntry } from '@/protocol/action';
import { useActionStore } from '@/store/action-store';
import { IconArrowUpRight, IconEye } from '@tabler/icons-react';
import { createColumnHelper } from '@tanstack/react-table';
import { Activity, ShieldCheck } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router';
import { PlayerIdentity } from '../shared/PlayerIdentity';
import { RelativeTime } from '../shared/RelativeTime';
import { WidgetEmptyState } from '../shared/WidgetEmptyState';
import { ActionBadge } from './ActionBadge';
import ActionDetailDialog from './ActionDetailDialog';

interface ActionsWidgetProps {
    onSelectAction?: (action: ActionEntry) => void;
}

type WidgetFilter = 'all' | 'staff' | 'player' | 'system';

const columnHelper = createColumnHelper<DataTableFeatures, ActionEntry>();

function normalizeTimestampMs(timestamp: number): number {
    return timestamp < 1e11 ? timestamp * 1000 : timestamp;
}

export const ActionsWidget = ({ onSelectAction }: ActionsWidgetProps) => {
    const { roomId } = useParams();
    const liveActions = useActionStore((state) => state.liveActions);
    const [selectedAction, setSelectedAction] = useState<ActionEntry | undefined>(undefined);
    const [filter, setFilter] = useState<WidgetFilter>('all');
    const { t } = useTranslation();

    const staffCount = useMemo(
        () => liveActions.filter((a) => a.actionCategory === ActionCategory.CATEGORY_STAFF).length,
        [liveActions]
    );
    const playerCount = useMemo(
        () => liveActions.filter((a) => a.actionCategory === ActionCategory.CATEGORY_PLAYER).length,
        [liveActions]
    );
    const systemCount = useMemo(
        () => liveActions.filter((a) => a.actionCategory === ActionCategory.CATEGORY_SYSTEM).length,
        [liveActions]
    );

    const filteredActions = useMemo(() => {
        switch (filter) {
            case 'staff':
                return liveActions.filter((a) => a.actionCategory === ActionCategory.CATEGORY_STAFF);
            case 'player':
                return liveActions.filter((a) => a.actionCategory === ActionCategory.CATEGORY_PLAYER);
            case 'system':
                return liveActions.filter((a) => a.actionCategory === ActionCategory.CATEGORY_SYSTEM);
            default:
                return liveActions;
        }
    }, [filter, liveActions]);

    const handleOpenAction = (action: ActionEntry) => {
        if (onSelectAction) {
            onSelectAction(action);
        } else {
            setSelectedAction(action);
        }
    };

    const actionsPageUrl = roomId ? `/editor/${roomId}/actions` : '/editor/actions';

    const columns = useMemo(
        () =>
            columnHelper.columns([
                columnHelper.accessor('actor.username', {
                    enableSorting: false,
                    header: ({ column }) => <DataTableColumnHeader column={column} title={t('actions.actor')} />,
                    cell: ({ row }) => {
                        const action = row.original;
                        return (
                            <PlayerIdentity
                                username={action.actor?.username}
                                uuid={action.actor?.uuid}
                                avatarSize='sm'
                                showStatus
                                isOnline
                            />
                        );
                    },
                    meta: { label: t('actions.actor') },
                }),
                columnHelper.accessor('actionType', {
                    enableSorting: false,
                    header: ({ column }) => <DataTableColumnHeader column={column} title={t('actions.action')} />,
                    cell: ({ row }) => {
                        const action = row.original;
                        return (
                            <div className='flex flex-wrap items-center gap-1'>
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
                            </div>
                        );
                    },
                    meta: { label: t('actions.action') },
                }),
                columnHelper.accessor('createdAt', {
                    id: 'time',
                    enableSorting: false,
                    header: t('actions.time'),
                    cell: ({ row }) => <RelativeTime timestamp={normalizeTimestampMs(row.original.createdAt)} />,
                    meta: { label: t('actions.time') },
                }),
                columnHelper.display({
                    id: 'details',
                    enableHiding: false,
                    cell: ({ row }) => {
                        const action = row.original;
                        return (
                            <div className='flex justify-end' onClick={(e) => e.stopPropagation()}>
                                <Button
                                    type='button'
                                    onClick={() => handleOpenAction(action)}
                                    variant='ghost'
                                    size='icon-xs'
                                    aria-label={t('common.details')}
                                >
                                    <IconEye className='size-4' />
                                </Button>
                            </div>
                        );
                    },
                }),
            ]),
        [onSelectAction, t]
    );

    return (
        <Card className='h-full'>
            <CardHeader>
                <CardTitle className='flex items-center gap-2'>
                    <span>{t('actions.widgetTitle')}</span>
                    <Badge
                        variant='outline'
                        className='h-5 gap-1 border-emerald-500/30 bg-emerald-500/10 text-[10px] font-medium text-emerald-600 dark:text-emerald-400'
                    >
                        <span className='size-1.5 animate-pulse rounded-full bg-emerald-500' />
                        {t('actions.liveBadge')} ({liveActions.length})
                    </Badge>
                </CardTitle>
                <CardDescription>{t('actions.widgetDesc')}</CardDescription>
                <CardAction className='flex flex-wrap items-center gap-2'>
                    <Tabs value={filter} onValueChange={(v) => setFilter(v as WidgetFilter)}>
                        <TabsList className='h-7'>
                            <TabsTrigger value='all' className='px-2 text-[11px]'>
                                {t('actions.filterAll', { count: liveActions.length })}
                            </TabsTrigger>
                            <TabsTrigger value='staff' className='px-2 text-[11px]'>
                                {t('actions.filterStaff', { count: staffCount })}
                            </TabsTrigger>
                            <TabsTrigger value='player' className='px-2 text-[11px]'>
                                {t('actions.filterPlayer', { count: playerCount })}
                            </TabsTrigger>
                            {systemCount > 0 && (
                                <TabsTrigger value='system' className='px-2 text-[11px]'>
                                    {t('actions.filterSystem', { count: systemCount })}
                                </TabsTrigger>
                            )}
                        </TabsList>
                    </Tabs>
                    <Button
                        variant='ghost'
                        size='xs'
                        className='gap-1 text-xs text-muted-foreground hover:text-foreground'
                        render={
                            <Link to={actionsPageUrl}>
                                <span>{t('actions.viewAll')}</span>
                                <IconArrowUpRight className='size-3.5' />
                            </Link>
                        }
                    />
                </CardAction>
            </CardHeader>

            <CardContent className='h-full'>
                <DataTable
                    columns={columns}
                    data={filteredActions}
                    ariaLabel={t('actions.widgetTitle')}
                    showViewOptions={false}
                    pageSize={6}
                    searchColumn='actor_username'
                    searchPlaceholder={t('actions.searchPlaceholder')}
                    onRowClick={handleOpenAction}
                    emptyState={
                        <WidgetEmptyState
                            icon={<Activity />}
                            title={t('actions.noActionsTitle')}
                            description={t('actions.noActionsDesc')}
                        />
                    }
                />
            </CardContent>

            {!onSelectAction && (
                <ActionDetailDialog selectedAction={selectedAction} onClose={() => setSelectedAction(undefined)} />
            )}
        </Card>
    );
};
