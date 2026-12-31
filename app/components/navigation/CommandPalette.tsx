import { Badge } from '@/components/ui/badge';
import {
    Command,
    CommandDialog,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
    CommandSeparator,
} from '@/components/ui/command';
import PlayerAvatar from '@/components/user/PlayerAvatar';
import { useTranslation } from '@/i18n/i18n';
import { canViewAnyChat } from '@/lib/chat';
import { supportsChatProtocol } from '@/lib/protocol-version';
import { useGlobalModalsStore } from '@/store/player-inspect-store';
import { useServerStore } from '@/store/server-store';
import { useUserStore } from '@/store/user-store';
import {
    Activity,
    BarChart3,
    Gavel,
    LayoutDashboard,
    MessageSquare,
    Plus,
    Shield,
    ShieldCheck,
    Trophy,
    Users,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router';

interface CommandPaletteProps {
    open?: boolean;
    onOpenChange?: (open: boolean) => void;
}

export const CommandPalette = ({ open: controlledOpen, onOpenChange }: CommandPaletteProps) => {
    const { roomId } = useParams();
    const navigate = useNavigate();
    const { t } = useTranslation();

    const players = useServerStore((state) => state.players);
    const akkoProtocolVersion = useServerStore((state) => state.akkoProtocolVersion);
    const user = useUserStore((state) => state.user);
    const hasPermission = useUserStore((state) => state.hasPermission);
    const inspectPlayer = useGlobalModalsStore((state) => state.inspectPlayer);
    const openCreatePunishment = useGlobalModalsStore((state) => state.openCreatePunishment);

    const [internalOpen, setInternalOpen] = useState(false);
    const [search, setSearch] = useState('');

    const isOpen = controlledOpen ?? internalOpen;
    const setOpen = (next: boolean) => {
        onOpenChange ? onOpenChange(next) : setInternalOpen(next);
        if (!next) setSearch('');
    };

    useEffect(() => {
        const handleKeyDown = (event: KeyboardEvent) => {
            if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
                event.preventDefault();
                setOpen(!isOpen);
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isOpen]);

    const dashboardUrl = roomId ? `/editor/${roomId}` : '/editor';
    const playersUrl = roomId ? `/editor/${roomId}/players` : '/editor/players';
    const actionsUrl = roomId ? `/editor/${roomId}/actions` : '/editor/actions';
    const chatUrl = roomId ? `/editor/${roomId}/chat` : '/editor/chat';
    const punishmentsUrl = roomId ? `/editor/${roomId}/punishments` : '/editor/punishments';
    const statsActivityUrl = roomId ? `/editor/${roomId}/statistics` : '/editor/statistics';
    const statsPlayersUrl = roomId ? `/editor/${roomId}/statistics/players` : '/editor/statistics/players';
    const statsModerationUrl = roomId ? `/editor/${roomId}/statistics/moderation` : '/editor/statistics/moderation';

    const canSeeChat = (() => {
        void user.permissions;
        void user.senderUuid;
        return supportsChatProtocol(akkoProtocolVersion) && canViewAnyChat(hasPermission);
    })();

    const handleGo = (url: string) => {
        setOpen(false);
        navigate(url);
    };

    return (
        <CommandDialog open={isOpen} onOpenChange={setOpen} className='sm:max-w-lg'>
            <Command>
                <CommandInput value={search} onValueChange={setSearch} placeholder={t('players.searchPlaceholder')} />
                <CommandList>
                    <CommandEmpty>{t('dashboard.table.noResults')}</CommandEmpty>

                    <CommandGroup heading={t('punishments.table.actions')}>
                        <CommandItem
                            value={`sanction create punish ${t('punishments.createSanction')} ${search}`}
                            onSelect={() => {
                                const target = search.trim();
                                setOpen(false);
                                openCreatePunishment({ target: target || undefined });
                            }}
                        >
                            <Plus className='text-rose-500' />
                            <span>{t('punishments.createSanction')}</span>
                            {search.trim() && (
                                <Badge variant='secondary' className='ml-auto font-mono text-[10px]'>
                                    {search.trim()}
                                </Badge>
                            )}
                        </CommandItem>
                    </CommandGroup>

                    <CommandSeparator />

                    <CommandGroup heading={t('sidebar.platform')}>
                        <CommandItem
                            value={`dashboard ${t('sidebar.dashboard')}`}
                            onSelect={() => handleGo(dashboardUrl)}
                        >
                            <LayoutDashboard />
                            <span>{t('sidebar.dashboard')}</span>
                        </CommandItem>
                        <CommandItem
                            value={`players jugadores users ${t('sidebar.players')}`}
                            onSelect={() => handleGo(playersUrl)}
                        >
                            <Users />
                            <span>{t('sidebar.players')}</span>
                        </CommandItem>
                        <CommandItem
                            value={`actions logs ${t('sidebar.actions')}`}
                            onSelect={() => handleGo(actionsUrl)}
                        >
                            <Activity />
                            <span>{t('sidebar.actions')}</span>
                        </CommandItem>
                        {canSeeChat && (
                            <CommandItem
                                value={`chat staffchat freezechat helpop ${t('sidebar.chat')}`}
                                onSelect={() => handleGo(chatUrl)}
                            >
                                <MessageSquare />
                                <span>{t('sidebar.chat')}</span>
                            </CommandItem>
                        )}
                        <CommandItem
                            value={`punishments sanctions ${t('sidebar.punishments')}`}
                            onSelect={() => handleGo(punishmentsUrl)}
                        >
                            <Gavel />
                            <span>{t('sidebar.punishments')}</span>
                        </CommandItem>
                    </CommandGroup>

                    <CommandSeparator />

                    <CommandGroup heading={t('sidebar.statisticsSection')}>
                        <CommandItem
                            value={`statistics stats estadisticas activity actividad heatmap ${t('sidebar.statsActivity')}`}
                            onSelect={() => handleGo(statsActivityUrl)}
                        >
                            <BarChart3 />
                            <span>{t('sidebar.statsActivity')}</span>
                        </CommandItem>
                        <CommandItem
                            value={`statistics top players ranking jugadores activos sessions sesiones ${t('sidebar.statsActivePlayers')}`}
                            onSelect={() => handleGo(statsPlayersUrl)}
                        >
                            <Trophy />
                            <span>{t('sidebar.statsActivePlayers')}</span>
                        </CommandItem>
                        <CommandItem
                            value={`statistics moderation moderacion staff ${t('sidebar.statsModeration')}`}
                            onSelect={() => handleGo(statsModerationUrl)}
                        >
                            <ShieldCheck />
                            <span>{t('sidebar.statsModeration')}</span>
                        </CommandItem>
                    </CommandGroup>

                    {players.length > 0 && (
                        <>
                            <CommandSeparator />
                            <CommandGroup heading={`${t('players.title')} (${players.length})`}>
                                {players.map((player) => (
                                    <CommandItem
                                        key={player.uuid || player.username}
                                        value={`${player.username} ${player.uuid}`}
                                        onSelect={() => {
                                            setOpen(false);
                                            inspectPlayer(player);
                                        }}
                                    >
                                        <PlayerAvatar
                                            uuid={player.uuid}
                                            username={player.username}
                                            size='xs'
                                            showStatus
                                            isOnline
                                        />
                                        <span className='truncate'>{player.username}</span>
                                        {player.isStaff && (
                                            <Badge variant='secondary' className='ml-auto gap-1 text-[10px]'>
                                                <Shield className='size-2.5' />
                                                {t('players.staffBadge')}
                                            </Badge>
                                        )}
                                    </CommandItem>
                                ))}
                            </CommandGroup>
                        </>
                    )}
                </CommandList>
            </Command>
        </CommandDialog>
    );
};
