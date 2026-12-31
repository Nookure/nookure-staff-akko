import type * as React from 'react';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useTranslation } from '@/i18n/i18n';
import type { SupportedChatType } from '@/lib/chat';
import { cn } from '@/lib/utils';
import { ChatType } from '@/protocol/chat';
import { LifeBuoy, MessageSquare, Shield, Snowflake } from 'lucide-react';

export const CHAT_CHANNEL_UI: Record<
    SupportedChatType,
    {
        icon: React.ComponentType<{ className?: string }>;
        labelKey: 'chat.channels.public' | 'chat.channels.staff' | 'chat.channels.freeze' | 'chat.channels.helpop';
        descriptionKey:
            | 'chat.channelDescriptions.public'
            | 'chat.channelDescriptions.staff'
            | 'chat.channelDescriptions.freeze'
            | 'chat.channelDescriptions.helpop';
    }
> = {
    [ChatType.CHAT_PUBLIC]: {
        icon: MessageSquare,
        labelKey: 'chat.channels.public',
        descriptionKey: 'chat.channelDescriptions.public',
    },
    [ChatType.CHAT_STAFF]: {
        icon: Shield,
        labelKey: 'chat.channels.staff',
        descriptionKey: 'chat.channelDescriptions.staff',
    },
    [ChatType.CHAT_FREEZE]: {
        icon: Snowflake,
        labelKey: 'chat.channels.freeze',
        descriptionKey: 'chat.channelDescriptions.freeze',
    },
    [ChatType.CHAT_HELPOP]: {
        icon: LifeBuoy,
        labelKey: 'chat.channels.helpop',
        descriptionKey: 'chat.channelDescriptions.helpop',
    },
};

interface ChatChannelTabsProps {
    availableChannels: SupportedChatType[];
    selectedChannel: SupportedChatType;
    unreadByChannel: Record<SupportedChatType, number>;
    onSelectChannel: (channel: SupportedChatType) => void;
}

export function ChatChannelTabs({
    availableChannels,
    selectedChannel,
    unreadByChannel,
    onSelectChannel,
}: ChatChannelTabsProps) {
    const { t } = useTranslation();

    return (
        <Tabs
            value={String(selectedChannel)}
            onValueChange={(value) => {
                const next = Number(value) as SupportedChatType;
                if (availableChannels.includes(next)) {
                    onSelectChannel(next);
                }
            }}
        >
            <TabsList className='h-auto w-full flex-wrap justify-start gap-1 sm:w-fit'>
                {availableChannels.map((channel) => {
                    const meta = CHAT_CHANNEL_UI[channel];
                    const Icon = meta.icon;
                    const unread = unreadByChannel[channel] ?? 0;
                    const isActive = channel === selectedChannel;

                    return (
                        <TabsTrigger key={channel} value={String(channel)} className='flex-none gap-1.5 px-3 py-1.5'>
                            <Icon className='size-3.5' />
                            <span>{t(meta.labelKey)}</span>
                            {unread > 0 && !isActive && (
                                <span
                                    className={cn(
                                        'py-0.2 ml-0.5 inline-flex min-w-4 items-center justify-center rounded-full bg-primary px-1.5 text-[10px] font-semibold text-primary-foreground tabular-nums'
                                    )}
                                >
                                    {unread > 99 ? '99+' : unread}
                                </span>
                            )}
                        </TabsTrigger>
                    );
                })}
            </TabsList>
        </Tabs>
    );
}
