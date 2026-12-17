import { useLocation } from 'react-router';
import { Separator } from '@/components/ui/separator';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { EscalationNotificationsPopover } from '@/components/navigation/EscalationNotificationsPopover';
import { LanguageSelector } from '@/components/navigation/LanguageSelector';
import { ThemeSelector } from '@/components/navigation/ThemeSelector';
import { useTranslation } from '@/i18n/i18n';
import { useDaiana } from '@/hooks/daiana';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Search } from 'lucide-react';

export const EditorHeader = ({ onOpenCommandPalette }: { onOpenCommandPalette?: () => void }) => {
    const { daianaClient } = useDaiana();
    const location = useLocation();
    const { t } = useTranslation();

    const isStatsPlayersPage = location.pathname.endsWith('/statistics/players');
    const isStatsModerationPage = location.pathname.endsWith('/statistics/moderation');
    const isStatsActivityPage = location.pathname.endsWith('/statistics');
    const isActionsPage = location.pathname.endsWith('/actions');
    const isChatPage = location.pathname.endsWith('/chat');
    const isPlayersPage = !isStatsPlayersPage && location.pathname.includes('/players');
    const isPunishmentsPage = location.pathname.includes('/punishments');
    const pageTitle = isStatsPlayersPage
        ? t('header.statsActivePlayers')
        : isStatsModerationPage
          ? t('header.statsModeration')
          : isStatsActivityPage
            ? t('header.statsActivity')
            : isActionsPage
              ? t('header.actions')
              : isChatPage
                ? t('header.chat')
                : isPlayersPage
                  ? t('header.players')
                  : isPunishmentsPage
                    ? t('header.punishments')
                    : t('header.dashboard');

    return (
        <header className='flex h-(--header-height) shrink-0 items-center gap-2 border-b transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-(--header-height)'>
            <div className='flex w-full items-center gap-1 px-4 lg:gap-2 lg:px-6'>
                <SidebarTrigger className='-ml-1' />
                <Separator orientation='vertical' className='mx-2 data-[orientation=vertical]:h-4' />
                <h1 className='text-base font-medium'>{pageTitle}</h1>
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
