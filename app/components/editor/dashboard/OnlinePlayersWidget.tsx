import { createColumnHelper } from '@tanstack/react-table';
import { Eye, Gavel, MoreHorizontal, Users } from 'lucide-react';
import { PlayerIdentity } from '@/components/editor/shared/PlayerIdentity';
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
import { WidgetEmptyState } from '@/components/editor/shared/WidgetEmptyState';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useTranslation } from '@/i18n/i18n';
import type { PlayerInfo } from '@/protocol/server';
import { useServerStore } from '@/store/server-store';
import { useMemo, useState } from 'react';

interface OnlinePlayersWidgetProps {
    onInspectPlayer: (player: PlayerInfo) => void;
    onSanctionPlayer: (username: string) => void;
}

const columnHelper = createColumnHelper<DataTableFeatures, PlayerInfo>();

export const OnlinePlayersWidget = ({ onInspectPlayer, onSanctionPlayer }: OnlinePlayersWidgetProps) => {
    const { t } = useTranslation();
    const players = useServerStore((state) => state.players);
    const [filter, setFilter] = useState<'all' | 'staff'>('all');

    const staffCount = useMemo(() => players.filter((p) => p.isStaff).length, [players]);
    const filteredPlayers = useMemo(
        () => (filter === 'staff' ? players.filter((p) => p.isStaff) : players),
        [filter, players]
    );

    const columns = useMemo(
        () =>
            columnHelper.columns([
                columnHelper.accessor('username', {
                    header: ({ column }) => <DataTableColumnHeader column={column} title={t('players.title')} />,
                    cell: ({ row }) => {
                        const player = row.original;
                        return (
                            <PlayerIdentity
                                username={player.username}
                                uuid={player.uuid}
                                avatarSize='sm'
                                showStatus
                                isOnline
                            />
                        );
                    },
                    meta: { label: t('players.title') },
                }),
                columnHelper.accessor('isStaff', {
                    id: 'role',
                    header: t('actions.category'),
                    cell: ({ row }) => {
                        const player = row.original;
                        return (
                            <div className='flex flex-wrap items-center gap-1'>
                                {player.isStaff ? (
                                    <Badge variant='secondary' className='text-[10px]'>
                                        {t('players.staffBadge')}
                                    </Badge>
                                ) : (
                                    <Badge variant='outline' className='text-[10px] text-muted-foreground'>
                                        {t('actions.categories.player')}
                                    </Badge>
                                )}
                                {player.staffMode && (
                                    <Badge
                                        variant='outline'
                                        className='border-amber-500/40 text-[10px] text-amber-600 dark:text-amber-300'
                                    >
                                        Staff Mode
                                    </Badge>
                                )}
                                {player.vanished && (
                                    <Badge
                                        variant='outline'
                                        className='border-violet-500/40 text-[10px] text-violet-600 dark:text-violet-300'
                                    >
                                        {t('players.vanishedBadge')}
                                    </Badge>
                                )}
                            </div>
                        );
                    },
                    meta: { label: t('actions.category') },
                }),
                columnHelper.display({
                    id: 'actions',
                    enableHiding: false,
                    cell: ({ row }) => {
                        const player = row.original;
                        return (
                            <div className='flex justify-end' onClick={(e) => e.stopPropagation()}>
                                <DropdownMenu>
                                    <DropdownMenuTrigger
                                        render={<Button type='button' variant='ghost' size='icon-xs' />}
                                    >
                                        <span className='sr-only'>{t('players.playerOptions')}</span>
                                        <MoreHorizontal />
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent align='end' className='w-44'>
                                        <DropdownMenuGroup>
                                            <DropdownMenuLabel>{player.username}</DropdownMenuLabel>
                                            <DropdownMenuItem onClick={() => onInspectPlayer(player)}>
                                                <Eye className='size-3.5' aria-hidden='true' />
                                                {t('common.details')}
                                            </DropdownMenuItem>
                                            <DropdownMenuItem
                                                onClick={() => navigator.clipboard.writeText(player.uuid)}
                                            >
                                                {t('common.copyUuid')}
                                            </DropdownMenuItem>
                                        </DropdownMenuGroup>
                                        <DropdownMenuSeparator />
                                        <DropdownMenuItem
                                            variant='destructive'
                                            onClick={() => onSanctionPlayer(player.username)}
                                        >
                                            <Gavel className='size-3.5' aria-hidden='true' />
                                            {t('dashboard.playerInspect.sanctionPlayer')}
                                        </DropdownMenuItem>
                                    </DropdownMenuContent>
                                </DropdownMenu>
                            </div>
                        );
                    },
                }),
            ]),
        [onInspectPlayer, onSanctionPlayer, t]
    );

    return (
        <Card className='h-full'>
            <CardHeader>
                <CardTitle>{t('players.title')}</CardTitle>
                <CardDescription>{t('players.description')}</CardDescription>
                <CardAction>
                    <Tabs value={filter} onValueChange={(v) => setFilter(v as 'all' | 'staff')}>
                        <TabsList className='h-7'>
                            <TabsTrigger value='all' className='px-2 text-[11px]'>
                                {t('players.filterAll', { count: players.length })}
                            </TabsTrigger>
                            <TabsTrigger value='staff' className='px-2 text-[11px]'>
                                {t('players.filterStaff', { count: staffCount })}
                            </TabsTrigger>
                        </TabsList>
                    </Tabs>
                </CardAction>
            </CardHeader>

            <CardContent className='flex-1'>
                <DataTable
                    columns={columns}
                    data={filteredPlayers}
                    ariaLabel={t('players.title')}
                    searchColumn='username'
                    searchPlaceholder={t('players.searchPlaceholder')}
                    pageSize={6}
                    showViewOptions={false}
                    onRowClick={onInspectPlayer}
                    emptyState={
                        <WidgetEmptyState
                            icon={<Users />}
                            title={t('players.noPlayersTitle')}
                            description={t('players.noPlayersDesc')}
                        />
                    }
                />
            </CardContent>
        </Card>
    );
};
