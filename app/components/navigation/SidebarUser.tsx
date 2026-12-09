'use client';

import { IconDotsVertical, IconLogout } from '@tabler/icons-react';

import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem, useSidebar } from '@/components/ui/sidebar';
import { Menu } from '@base-ui/react';
import { useTranslation } from '@/i18n/i18n';
import { PlayerAvatar } from '@/components/user/PlayerAvatar';
import { useDaiana } from '@/hooks/daiana';
import { DisconnectReason } from '@/protocol/auth';
import { useUserStore } from '@/store/user-store';
import { useServerStore } from '@/store/server-store';
import { useActionStore } from '@/store/action-store';
import { usePunishmentStore } from '@/store/punishment-store';
import { useGlobalModalsStore } from '@/store/player-inspect-store';

export const SidebarUser = ({
    user,
}: {
    user: {
        name: string;
        uuid: string;
    };
}) => {
    const { isMobile } = useSidebar();
    const { t } = useTranslation();
    const { close } = useDaiana();

    const handleLogout = () => {
        close(DisconnectReason.AKKO_CLOSED);
        useUserStore.getState().reset();
        useServerStore.getState().setPlayers([]);
        useActionStore.getState().clearActions();
        usePunishmentStore.getState().clearPunishments();
        useGlobalModalsStore.getState().closePlayerInspect();
        useGlobalModalsStore.getState().setCreatePunishmentOpen(false);
    };

    return (
        <SidebarMenu>
            <SidebarMenuItem>
                <DropdownMenu>
                    <DropdownMenuTrigger>
                        <SidebarMenuButton
                            size='lg'
                            className='data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground'
                        >
                            <PlayerAvatar uuid={user.uuid} username={user.name} size='md' rounded='lg' />
                            <div className='grid flex-1 text-left text-sm leading-tight'>
                                <span className='truncate font-medium'>{user.name}</span>
                                <span className='truncate text-xs text-muted-foreground'>{user.uuid}</span>
                            </div>
                            <IconDotsVertical className='ml-auto size-4' />
                        </SidebarMenuButton>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent
                        className='w-(--radix-dropdown-menu-trigger-width) min-w-56 rounded-lg'
                        side={isMobile ? 'bottom' : 'right'}
                        align='end'
                        sideOffset={4}
                    >
                        <Menu.Group>
                            <DropdownMenuLabel className='p-0 font-normal'>
                                <div className='flex items-center gap-2 px-1 py-1.5 text-left text-sm'>
                                    <PlayerAvatar uuid={user.uuid} username={user.name} size='md' rounded='lg' />
                                    <div className='grid flex-1 text-left text-sm leading-tight'>
                                        <span className='truncate font-medium'>{user.name}</span>
                                        <span className='truncate text-xs text-muted-foreground'>{user.uuid}</span>
                                    </div>
                                </div>
                            </DropdownMenuLabel>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                                onClick={handleLogout}
                                className='cursor-pointer text-xs text-destructive focus:text-destructive'
                            >
                                <IconLogout className='size-4' />
                                <span>{t('sidebar.logout')}</span>
                            </DropdownMenuItem>
                        </Menu.Group>
                    </DropdownMenuContent>
                </DropdownMenu>
            </SidebarMenuItem>
        </SidebarMenu>
    );
};

export default SidebarUser;
