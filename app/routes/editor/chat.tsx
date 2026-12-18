import { ChatExplorer } from '@/components/editor/chat/ChatExplorer';
import { Button } from '@/components/ui/button';
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty';
import { usePageTitle } from '@/hooks/use-page-title';
import { useTranslation } from '@/i18n/i18n';
import { CHAT_MIN_PROTOCOL_VERSION, supportsChatProtocol } from '@/lib/protocol-version';
import { useServerStore } from '@/store/server-store';
import { ArrowLeft, ArrowUpCircle } from 'lucide-react';
import { Link, useParams } from 'react-router';

function ChatProtocolUnsupported() {
    const { t } = useTranslation();
    const { roomId } = useParams();
    usePageTitle(t('header.chat'));

    const dashboardPath = roomId ? `/editor/${roomId}` : '/editor';

    return (
        <div className='flex flex-1 flex-col p-4 lg:p-6'>
            <Empty className='h-80 border'>
                <EmptyHeader>
                    <EmptyMedia variant='icon'>
                        <ArrowUpCircle />
                    </EmptyMedia>
                    <EmptyTitle>{t('protocolUpdate.chatUnsupportedTitle')}</EmptyTitle>
                    <EmptyDescription>
                        {t('protocolUpdate.chatUnsupportedDesc', { requiredVersion: CHAT_MIN_PROTOCOL_VERSION })}
                    </EmptyDescription>
                </EmptyHeader>
                <EmptyContent>
                    <Button
                        variant='outline'
                        size='sm'
                        render={
                            <Link to={dashboardPath}>
                                <ArrowLeft className='size-3.5' />
                                {t('protocolUpdate.backToDashboard')}
                            </Link>
                        }
                    />
                </EmptyContent>
            </Empty>
        </div>
    );
}

const Chat = () => {
    const akkoProtocolVersion = useServerStore((state) => state.akkoProtocolVersion);

    if (!supportsChatProtocol(akkoProtocolVersion)) {
        return <ChatProtocolUnsupported />;
    }

    return (
        <div className='flex h-[calc(100dvh-var(--header-height))] max-h-[calc(100dvh-var(--header-height))] min-h-0 flex-col overflow-hidden p-4 md:h-[calc(100dvh-var(--header-height)-1rem)] md:max-h-[calc(100dvh-var(--header-height)-1rem)] lg:p-6'>
            <ChatExplorer />
        </div>
    );
};

export default Chat;
