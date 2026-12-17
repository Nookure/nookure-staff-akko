import { Separator } from '@/components/ui/separator';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { EscalationNotificationsPopover } from '@/components/navigation/EscalationNotificationsPopover';
import { LanguageSelector } from '@/components/navigation/LanguageSelector';
import { ThemeSelector } from '@/components/navigation/ThemeSelector';
import { useTranslation } from '@/i18n/i18n';
import { useDaiana } from '@/hooks/daiana';
import { getAvailableChatChannels } from '@/lib/chat';
import { supportsChatProtocol } from '@/lib/protocol-version';
import { useChatStore } from '@/store/chat-store';
import { usePageTitleStore } from '@/store/page-title-store';
import { useServerStore } from '@/store/server-store';
import { useUserStore } from '@/store/user-store';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Search } from 'lucide-react';
import { useEffect, useMemo } from 'react';

export const EditorHeader = ({ onOpenCommandPalette }: { onOpenCommandPalette?: () => void }) => {
    const { daianaClient } = useDaiana();
    const { t } = useTranslation();

    const title = usePageTitleStore((state) => state.title);
    const subtitle = usePageTitleStore((state) => state.subtitle);
    const documentTitle = usePageTitleStore((state) => state.documentTitle);
    const serverName = useServerStore((state) => state.serverBranding.serverName);
    const akkoProtocolVersion = useServerStore((state) => state.akkoProtocolVersion);
    const unreadByChannel = useChatStore((state) => state.unreadByChannel);
    const user = useUserStore((state) => state.user);
    const hasPermission = useUserStore((state) => state.hasPermission);

    const availableChatChannels = useMemo(() => {
        void user.permissions;
        void user.senderUuid;
        return getAvailableChatChannels(hasPermission);
    }, [hasPermission, user.permissions, user.senderUuid]);

    const totalChatUnread = useMemo(
        () =>
            supportsChatProtocol(akkoProtocolVersion)
                ? availableChatChannels.reduce((acc, channel) => acc + (unreadByChannel[channel] ?? 0), 0)
                : 0,
        [akkoProtocolVersion, availableChatChannels, unreadByChannel]
    );

    const resolvedTitle = title || t('header.dashboard');

    useEffect(() => {
        const docBase = documentTitle || (subtitle ? `${resolvedTitle} · ${subtitle}` : resolvedTitle);
        const brand = serverName?.trim() || t('sidebar.title');
        const unreadPrefix = totalChatUnread > 0 ? `(${totalChatUnread > 99 ? '99+' : totalChatUnread}) ` : '';
        document.title = `${unreadPrefix}${docBase} — ${brand}`;
    }, [documentTitle, resolvedTitle, serverName, subtitle, t, totalChatUnread]);

    return (
        <header className='flex h-(--header-height) shrink-0 items-center gap-2 border-b transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-(--header-height)'>
            <div className='flex w-full items-center gap-1 px-4 lg:gap-2 lg:px-6'>
                <SidebarTrigger className='-ml-1' />
                <Separator orientation='vertical' className='mx-2 data-[orientation=vertical]:h-4' />
                <div className='flex min-w-0 items-center gap-2'>
                    <h1 className='truncate text-base font-medium'>{resolvedTitle}</h1>
                    {subtitle && (
                        <>
                            <span className='text-muted-foreground/50' aria-hidden='true'>
                                ·
                            </span>
                            <span className='truncate text-sm text-muted-foreground'>{subtitle}</span>
                        </>
                    )}
                </div>
                <div className='ml-auto flex items-center gap-2'>
                    {onOpenCommandPalette && (
                        <Button
                            type='button'
                            variant='outline'
                            size='xs'
                            onClick={onOpenCommandPalette}
                            className='hidden h-7 gap-2 px-2.5 text-xs text-muted-foreground sm:inline-flex'
                        >
                            <Search className='size-3.5' />
                            <span>Ctrl+K</span>
                        </Button>
                    )}
                    <EscalationNotificationsPopover />
                    <ThemeSelector />
                    <LanguageSelector />
                    <Separator orientation='vertical' className='mx-1 data-[orientation=vertical]:h-4' />
                    {daianaClient != null && daianaClient.isConnected() ? (
                        <Badge
                            variant='ghost'
                            className='border-emerald-200 bg-emerald-100 text-emerald-800 hover:bg-emerald-200 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                        >
                            <span className='mr-1.5 size-1.5 rounded-full bg-emerald-500' />
                            {t('header.statusConnected')}
                        </Badge>
                    ) : (
                        <Badge
                            variant='ghost'
                            className='border-rose-200 bg-rose-100 text-rose-800 hover:bg-rose-200 dark:border-rose-800 dark:bg-rose-950 dark:text-rose-300'
                        >
                            <span className='mr-1.5 size-1.5 rounded-full bg-rose-500' />
                            {t('header.statusDisconnected')}
                        </Badge>
                    )}
                </div>
            </div>
        </header>
    );
};

export default EditorHeader;
