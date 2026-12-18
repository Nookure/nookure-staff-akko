import { Link, useLocation, useParams } from 'react-router';
import {
    IconChartAreaLine,
    IconDashboard,
    IconGavel,
    IconHelp,
    IconHistory,
    IconMessages,
    IconSettings,
    IconShieldCheck,
    IconShoppingCart,
    IconTrophy,
    IconUsers,
} from '@tabler/icons-react';

import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
} from '@/components/ui/sidebar';
import { useTranslation } from '@/i18n/i18n';
import { useUserStore } from '@/store/user-store';
import { MainNavigation } from './MainNavigation';
import { SecondaryNavigation } from './SecondaryNavigation';
import SidebarUser from './SidebarUser';
import { SettingsDialog } from '@/components/settings/SettingsDialog';
import { usePunishmentStore } from '@/store/punishment-store';
import { useServerStore } from '@/store/server-store';
import { useChatStore } from '@/store/chat-store';
import { canViewAnyChat, getAvailableChatChannels } from '@/lib/chat';
import { supportsChatProtocol } from '@/lib/protocol-version';
import { isPunishmentEffectivelyActive } from '@/lib/punishment';
import { useEffect, useMemo, useState } from 'react';

export const EditorSidebar = ({ ...props }: React.ComponentProps<typeof Sidebar>) => {
    const { roomId } = useParams();
    const location = useLocation();
    const user = useUserStore((state) => state.user);
    const hasPermission = useUserStore((state) => state.hasPermission);
    const punishments = usePunishmentStore((state) => state.punishments);
    const unreadByChannel = useChatStore((state) => state.unreadByChannel);
    const { t } = useTranslation();
    const [settingsOpen, setSettingsOpen] = useState(false);

    const dashboardUrl = roomId ? `/editor/${roomId}` : '/editor';
    const playersUrl = roomId ? `/editor/${roomId}/players` : '/editor/players';
    const actionsUrl = roomId ? `/editor/${roomId}/actions` : '/editor/actions';
    const chatUrl = roomId ? `/editor/${roomId}/chat` : '/editor/chat';
    const punishmentsUrl = roomId ? `/editor/${roomId}/punishments` : '/editor/punishments';
    const statsActivityUrl = roomId ? `/editor/${roomId}/statistics` : '/editor/statistics';
    const statsPlayersUrl = roomId ? `/editor/${roomId}/statistics/players` : '/editor/statistics/players';
    const statsModerationUrl = roomId ? `/editor/${roomId}/statistics/moderation` : '/editor/statistics/moderation';

    const isDashboardActive = location.pathname === dashboardUrl;
    const isPlayersActive = location.pathname.startsWith(playersUrl);
    const isActionsActive = location.pathname === actionsUrl;
    const isChatActive = location.pathname.startsWith(chatUrl);
    const isPunishmentsActive = location.pathname.startsWith(punishmentsUrl);
    const isStatsActivityActive = location.pathname === statsActivityUrl;
    const isStatsPlayersActive = location.pathname === statsPlayersUrl;
    const isStatsModerationActive = location.pathname === statsModerationUrl;

    const pendingEvidenceCount = useMemo(
        () => punishments.filter((p) => p.requiresEvidence && isPunishmentEffectivelyActive(p)).length,
        [punishments]
    );

    const serverBranding = useServerStore((state) => state.serverBranding);
    const akkoProtocolVersion = useServerStore((state) => state.akkoProtocolVersion);

    const availableChatChannels = useMemo(() => {
        void user.permissions;
        void user.senderUuid;
        return getAvailableChatChannels(hasPermission);
    }, [hasPermission, user.permissions, user.senderUuid]);

    const canSeeChat = useMemo(() => {
        void user.permissions;
        void user.senderUuid;
        return supportsChatProtocol(akkoProtocolVersion) && canViewAnyChat(hasPermission);
    }, [akkoProtocolVersion, hasPermission, user.permissions, user.senderUuid]);

    const totalChatUnread = useMemo(
        () => availableChatChannels.reduce((acc, channel) => acc + (unreadByChannel[channel] ?? 0), 0),
        [availableChatChannels, unreadByChannel]
    );

    const [imageSrc, setImageSrc] = useState<string>('/logo.png');

    useEffect(() => {
        if (serverBranding.serverLogoUrl) {
            setImageSrc(serverBranding.serverLogoUrl);
        } else {
            setImageSrc('/logo.png');
        }
    }, [serverBranding.serverLogoUrl]);

    const navMainItems = [
        {
            title: t('sidebar.dashboard'),
            url: dashboardUrl,
            icon: IconDashboard,
            isActive: isDashboardActive,
        },
        {
            title: t('sidebar.players'),
            url: playersUrl,
            icon: IconUsers,
            isActive: isPlayersActive,
        },
        {
            title: t('sidebar.actions'),
            url: actionsUrl,
            icon: IconHistory,
            isActive: isActionsActive,
        },
        ...(canSeeChat
            ? [
                  {
                      title: t('sidebar.chat'),
                      url: chatUrl,
                      icon: IconMessages,
                      isActive: isChatActive,
                      badge: totalChatUnread > 0 ? totalChatUnread : undefined,
                  },
              ]
            : []),
        {
            title: t('sidebar.punishments'),
            url: punishmentsUrl,
            icon: IconGavel,
            isActive: isPunishmentsActive,
            badge: pendingEvidenceCount > 0 ? pendingEvidenceCount : undefined,
        },
    ];

    const navStatisticsItems = [
        {
            title: t('sidebar.statsActivity'),
            url: statsActivityUrl,
            icon: IconChartAreaLine,
            isActive: isStatsActivityActive,
        },
        {
            title: t('sidebar.statsActivePlayers'),
            url: statsPlayersUrl,
            icon: IconTrophy,
            isActive: isStatsPlayersActive,
        },
        {
            title: t('sidebar.statsModeration'),
            url: statsModerationUrl,
            icon: IconShieldCheck,
            isActive: isStatsModerationActive,
        },
    ];

    const navSecondaryItems = [
        {
            title: t('sidebar.settings'),
            url: '#',
            icon: IconSettings,
            onClick: () => setSettingsOpen(true),
        },
        {
            title: t('sidebar.help'),
            url: 'https://docs.nookure.com/nookure-staff/',
            icon: IconHelp,
        },
        {
            title: t('sidebar.buyNookureStaff'),
            url: 'https://builtbybit.com/resources/nookure-staff-staffmode-staff-utils.25460/',
            icon: IconShoppingCart,
            highlighted: true,
        },
    ];

    return (
        <Sidebar collapsible='offcanvas' {...props}>
            <SidebarHeader>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton size='lg' className='data-[slot=sidebar-menu-button]:p-1.5!'>
                            <Link to={dashboardUrl} className='flex w-full items-center gap-2 font-semibold'>
                                <img
                                    src={imageSrc}
                                    alt='Logo'
                                    className='flex size-8 h-8 w-8 shrink-0 items-center justify-center rounded-lg'
                                />
                                <div className='flex min-w-0 flex-1 flex-col gap-0.5 text-left leading-none'>
                                    <span className='truncate text-sm font-semibold'>{serverBranding.serverName}</span>
                                    <span className='truncate text-[10px] font-normal text-muted-foreground'>
                                        {t('sidebar.subtitle')}
                                    </span>
                                </div>
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>

            <SidebarContent>
                <MainNavigation items={navMainItems} label={t('sidebar.platform')} />
                <MainNavigation items={navStatisticsItems} label={t('sidebar.statisticsSection')} />
                <SecondaryNavigation items={navSecondaryItems} className='mt-auto' />
            </SidebarContent>

            <SidebarFooter>
                <SidebarUser
                    user={{
                        name: user.senderUsername.length > 0 ? user.senderUsername : t('sidebar.unknownUser'),
                        uuid: user.senderUuid.length > 0 ? user.senderUuid : t('sidebar.unknownUuid'),
                    }}
                />
            </SidebarFooter>
            <SettingsDialog open={settingsOpen} onOpenChange={setSettingsOpen} />
        </Sidebar>
    );
};
