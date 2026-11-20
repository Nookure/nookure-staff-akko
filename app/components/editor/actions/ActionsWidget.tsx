import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { DataTable } from '@/components/ui/data-table/data-table';
import { DataTableColumnHeader } from '@/components/ui/data-table/data-table-column-header';
import type { DataTableFeatures } from '@/components/ui/data-table/data-table-features';
import { ActionCategory, type ActionEntry } from '@/protocol/action';
import { useActionStore } from '@/store/action-store';
import { createColumnHelper } from '@tanstack/react-table';
import { useMemo, useState } from 'react';
import { PlayerIdentity } from '../shared/PlayerIdentity';
import { ActionBadge } from './ActionBadge';
import ActionDetailDialog from './ActionDetailDialog';
import { Button } from '@/components/ui/button';
import { IconEye } from '@tabler/icons-react';
import { useTranslation } from '@/i18n/i18n';
import { WidgetEmptyState } from '../shared/WidgetEmptyState';
import { Activity } from 'lucide-react';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';

interface ActionsWidgetProps {
    onSelectAction: (action: ActionEntry) => void;
}

const columnHelper = createColumnHelper<DataTableFeatures, ActionEntry>();

export const ActionsWidget = ({ onSelectAction }: ActionsWidgetProps) => {
    const liveActions = useActionStore((state) => state.liveActions);
    const [selectedAction, setSelectedAction] = useState<ActionEntry | undefined>(undefined);
    const [filter, setFilter] = useState<'all' | 'staff'>('all');
    const staffCount = useMemo(
        () => liveActions.filter((a) => a.actionCategory === ActionCategory.CATEGORY_STAFF).length,
        [liveActions]
    );
    const filteredActions = useMemo(
        () =>
            filter === 'staff'
                ? liveActions.filter((a) => a.actionCategory === ActionCategory.CATEGORY_STAFF)
                : liveActions,
        [filter, liveActions]
    );
    const { t } = useTranslation();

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
                        return <ActionBadge action={action} />;
                    },
                    meta: { label: t('actions.action') },
                }),
                columnHelper.display({
                    id: 'details',
                    enableHiding: false,
                    cell: ({ row }) => {
                        const action = row.original;
                        return (
                            <Button
                                onClick={() => setSelectedAction(action)}
                                variant='ghost'
                                aria-label={t('common.details')}
                            >
                                <IconEye className='mr-2 h-4 w-4' />
                            </Button>
                        );
                    },
                }),
            ]),
        [t]
    );

    return (
        <Card className='h-full'>
            <CardHeader>
                <CardTitle>{t('actions.widgetTitle')}</CardTitle>
                <CardDescription>{t('actions.widgetDesc')}</CardDescription>
                <CardAction>
                    <Tabs value={filter} onValueChange={(v) => setFilter(v as 'all' | 'staff')}>
                        <TabsList className='h-7'>
                            <TabsTrigger value='all' className='px-2 text-[11px]'>
                                {t('actions.filterAll', { count: liveActions.length })}
                            </TabsTrigger>
                            <TabsTrigger value='staff' className='px-2 text-[11px]'>
                                {t('actions.filterStaff', { count: staffCount })}
                            </TabsTrigger>
                        </TabsList>
                    </Tabs>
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
                    onRowClick={(action) => {
                        setSelectedAction(action);
                    }}
                    emptyState={
                        <WidgetEmptyState
                            icon={<Activity />}
                            title={t('actions.noActionsTitle')}
                            description={t('actions.noActionsDesc')}
                        />
                    }
                />
            </CardContent>

            <ActionDetailDialog selectedAction={selectedAction} onClose={() => setSelectedAction(undefined)} />
        </Card>
    );
};
