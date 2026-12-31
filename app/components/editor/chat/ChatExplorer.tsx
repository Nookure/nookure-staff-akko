import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty';
import { toast } from '@/components/ui/toast';
import { useDaiana } from '@/hooks/daiana';
import { usePageTitle } from '@/hooks/use-page-title';
import { useTranslation } from '@/i18n/i18n';
import {
    buildChatHistoryQueryRequest,
    canSendChatChannel,
    DEFAULT_CHAT_FILTERS,
    DEFAULT_CHAT_PAGE_SIZE,
    getAvailableChatChannels,
    hasActiveChatFilters,
    type ChatFilterState,
    type HelpOpReplyTarget,
    type SupportedChatType,
} from '@/lib/chat';
import {
    ChatHistoryQueryRequest,
    ChatHistoryQueryResponse,
    ChatType,
    SendChatMessageRequest,
    SendChatMessageResponse,
} from '@/protocol/chat';
import { useChatStore } from '@/store/chat-store';
import { useUserStore } from '@/store/user-store';
import { ShieldAlert } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CHAT_CHANNEL_UI, ChatChannelTabs } from './ChatChannelTabs';
import { ChatComposer } from './ChatComposer';
import { ChatFilterBar } from './ChatFilterBar';
import { ChatMessageList } from './ChatMessageList';

function createDefaultFiltersByChannel(): Record<SupportedChatType, ChatFilterState> {
    return {
        [ChatType.CHAT_PUBLIC]: { ...DEFAULT_CHAT_FILTERS },
        [ChatType.CHAT_STAFF]: { ...DEFAULT_CHAT_FILTERS },
        [ChatType.CHAT_FREEZE]: { ...DEFAULT_CHAT_FILTERS },
        [ChatType.CHAT_HELPOP]: { ...DEFAULT_CHAT_FILTERS },
    };
}

export function ChatExplorer() {
    const { t } = useTranslation();
    const { serverApi, isAuthenticated } = useDaiana();
    const user = useUserStore((state) => state.user);
    const hasPermission = useUserStore((state) => state.hasPermission);

    const messagesByChannel = useChatStore((state) => state.messagesByChannel);
    const paginationByChannel = useChatStore((state) => state.paginationByChannel);
    const loadedPageByChannel = useChatStore((state) => state.loadedPageByChannel);
    const unreadByChannel = useChatStore((state) => state.unreadByChannel);
    const pausedLiveCountByChannel = useChatStore((state) => state.pausedLiveCountByChannel);
    const setActiveChannel = useChatStore((state) => state.setActiveChannel);
    const setChannelFiltersActive = useChatStore((state) => state.setChannelFiltersActive);
    const setChannelHistory = useChatStore((state) => state.setChannelHistory);
    const upsertSentMessage = useChatStore((state) => state.upsertSentMessage);

    const availableChannels = useMemo(() => {
        void user.permissions;
        void user.senderUuid;
        return getAvailableChatChannels(hasPermission);
    }, [hasPermission, user.permissions, user.senderUuid]);

    const [selectedChannel, setSelectedChannel] = useState<SupportedChatType>(
        () => availableChannels[0] ?? ChatType.CHAT_PUBLIC
    );
    const [draftFiltersByChannel, setDraftFiltersByChannel] =
        useState<Record<SupportedChatType, ChatFilterState>>(createDefaultFiltersByChannel);
    const [appliedFiltersByChannel, setAppliedFiltersByChannel] =
        useState<Record<SupportedChatType, ChatFilterState>>(createDefaultFiltersByChannel);
    const [refreshNonceByChannel, setRefreshNonceByChannel] = useState<Record<SupportedChatType, number>>({
        [ChatType.CHAT_PUBLIC]: 0,
        [ChatType.CHAT_STAFF]: 0,
        [ChatType.CHAT_FREEZE]: 0,
        [ChatType.CHAT_HELPOP]: 0,
    });

    const [loading, setLoading] = useState(false);
    const [loadingOlder, setLoadingOlder] = useState(false);
    const [hasError, setHasError] = useState(false);

    const [helpOpTarget, setHelpOpTarget] = useState<HelpOpReplyTarget | null>(null);
    const [sending, setSending] = useState(false);
    const [sendError, setSendError] = useState<string | null>(null);
    const composerInputRef = useRef<HTMLTextAreaElement | null>(null);

    useEffect(() => {
        if (availableChannels.length > 0 && !availableChannels.includes(selectedChannel)) {
            setSelectedChannel(availableChannels[0]);
        }
    }, [availableChannels, selectedChannel]);

    usePageTitle(t('header.chat'), {
        subtitle: availableChannels.length > 0 ? t(CHAT_CHANNEL_UI[selectedChannel].labelKey) : undefined,
    });

    useEffect(() => {
        if (availableChannels.length === 0) {
            setActiveChannel(null);
            return;
        }
        setActiveChannel(selectedChannel);
        return () => {
            setActiveChannel(null);
        };
    }, [availableChannels.length, selectedChannel, setActiveChannel]);

    const currentDraftFilters = draftFiltersByChannel[selectedChannel];
    const currentAppliedFilters = appliedFiltersByChannel[selectedChannel];
    const currentRefreshNonce = refreshNonceByChannel[selectedChannel];
    const currentFiltersActive = hasActiveChatFilters(currentAppliedFilters);

    useEffect(() => {
        setChannelFiltersActive(selectedChannel, currentFiltersActive);
    }, [selectedChannel, currentFiltersActive, setChannelFiltersActive]);

    useEffect(() => {
        setSendError(null);
    }, [selectedChannel]);

    useEffect(() => {
        if (!serverApi || !isAuthenticated || availableChannels.length === 0) return;

        let cancelled = false;
        setLoading(true);
        setHasError(false);

        const request = buildChatHistoryQueryRequest(selectedChannel, currentAppliedFilters, 1, DEFAULT_CHAT_PAGE_SIZE);

        serverApi
            .sendRequest(request, ChatHistoryQueryRequest, ChatHistoryQueryResponse)
            .then((response) => {
                if (cancelled) return;
                setChannelHistory(selectedChannel, response.messages, response.pagination ?? null, 1, false);
            })
            .catch((err) => {
                if (cancelled) return;
                console.error('Failed to query chat history:', err);
                setHasError(true);
            })
            .finally(() => {
                if (!cancelled) {
                    setLoading(false);
                }
            });

        return () => {
            cancelled = true;
        };
    }, [
        availableChannels.length,
        currentAppliedFilters,
        currentRefreshNonce,
        isAuthenticated,
        selectedChannel,
        serverApi,
        setChannelHistory,
    ]);

    const handleLoadOlder = useCallback(() => {
        if (!serverApi || !isAuthenticated || loadingOlder) return;
        const currentPagination = paginationByChannel[selectedChannel];
        if (!currentPagination?.hasNext) return;

        const nextPage = Math.max(2, (loadedPageByChannel[selectedChannel] || 1) + 1);
        setLoadingOlder(true);
        setHasError(false);

        const request = buildChatHistoryQueryRequest(
            selectedChannel,
            currentAppliedFilters,
            nextPage,
            DEFAULT_CHAT_PAGE_SIZE
        );

        serverApi
            .sendRequest(request, ChatHistoryQueryRequest, ChatHistoryQueryResponse)
            .then((response) => {
                setChannelHistory(selectedChannel, response.messages, response.pagination ?? null, nextPage, true);
            })
            .catch((err) => {
                console.error('Failed to load older chat messages:', err);
                setHasError(true);
            })
            .finally(() => {
                setLoadingOlder(false);
            });
    }, [
        currentAppliedFilters,
        isAuthenticated,
        loadedPageByChannel,
        loadingOlder,
        paginationByChannel,
        selectedChannel,
        serverApi,
        setChannelHistory,
    ]);

    const handleApplyFilters = useCallback(() => {
        setAppliedFiltersByChannel((prev) => ({
            ...prev,
            [selectedChannel]: { ...prev[selectedChannel], ...draftFiltersByChannel[selectedChannel] },
        }));
    }, [draftFiltersByChannel, selectedChannel]);

    const handleResetFilters = useCallback(() => {
        setDraftFiltersByChannel((prev) => ({
            ...prev,
            [selectedChannel]: { ...DEFAULT_CHAT_FILTERS },
        }));
        setAppliedFiltersByChannel((prev) => ({
            ...prev,
            [selectedChannel]: { ...DEFAULT_CHAT_FILTERS },
        }));
    }, [selectedChannel]);

    const handleRefresh = useCallback(() => {
        setRefreshNonceByChannel((prev) => ({
            ...prev,
            [selectedChannel]: prev[selectedChannel] + 1,
        }));
    }, [selectedChannel]);

    const handleReplyHelpOp = useCallback((target: HelpOpReplyTarget) => {
        setHelpOpTarget(target);
        setSendError(null);
        requestAnimationFrame(() => {
            composerInputRef.current?.focus();
        });
    }, []);

    const handleSendMessage = useCallback(
        async (rawMessage: string): Promise<boolean> => {
            if (!serverApi || !isAuthenticated) {
                return false;
            }

            setSending(true);
            setSendError(null);

            try {
                const request = SendChatMessageRequest.create({
                    chatType: selectedChannel,
                    message: rawMessage,
                    targetUuid: selectedChannel === ChatType.CHAT_HELPOP ? helpOpTarget?.uuid : undefined,
                    targetName: selectedChannel === ChatType.CHAT_HELPOP ? helpOpTarget?.username : undefined,
                });

                const response = await serverApi.sendRequest(request, SendChatMessageRequest, SendChatMessageResponse);

                if (!response.success) {
                    const message = response.errorMessage?.trim() || t('chat.sendErrorFallback');
                    setSendError(message);
                    toast.add({
                        title: t('chat.sendErrorFallback'),
                        description: message,
                        type: 'error',
                    });
                    return false;
                }

                if (response.chatMessage) {
                    upsertSentMessage(response.chatMessage);
                }
                return true;
            } catch (err) {
                const message = err instanceof Error ? err.message : t('chat.sendErrorFallback');
                setSendError(message);
                toast.add({
                    title: t('chat.sendErrorFallback'),
                    description: message,
                    type: 'error',
                });
                return false;
            } finally {
                setSending(false);
            }
        },
        [helpOpTarget, isAuthenticated, selectedChannel, serverApi, t, upsertSentMessage]
    );

    if (availableChannels.length === 0) {
        return (
            <Empty className='h-80 border'>
                <EmptyHeader>
                    <EmptyMedia variant='icon'>
                        <ShieldAlert />
                    </EmptyMedia>
                    <EmptyTitle>{t('chat.noPermissionTitle')}</EmptyTitle>
                    <EmptyDescription>{t('chat.noPermissionDesc')}</EmptyDescription>
                </EmptyHeader>
            </Empty>
        );
    }

    const canSendCurrent = canSendChatChannel(selectedChannel, hasPermission);
    const canReplyHelpOp = canSendChatChannel(ChatType.CHAT_HELPOP, hasPermission);
    const currentMessages = messagesByChannel[selectedChannel];
    const currentPagination = paginationByChannel[selectedChannel];
    const pausedLiveCount = pausedLiveCountByChannel[selectedChannel];
    const channelMeta = CHAT_CHANNEL_UI[selectedChannel];

    return (
        <Card className='flex h-full min-h-0 flex-1 flex-col gap-0 overflow-hidden py-0'>
            <CardHeader className='flex shrink-0 flex-col gap-3 border-b border-border/70 px-4 py-3.5'>
                <div className='flex flex-wrap items-start justify-between gap-3'>
                    <div className='flex flex-col gap-0.5'>
                        <div className='flex items-center gap-2'>
                            <CardTitle className='text-base'>{t('chat.title')}</CardTitle>
                            <Badge
                                variant='outline'
                                className='gap-1.5 border-emerald-500/30 bg-emerald-500/10 text-[10px] text-emerald-700 dark:text-emerald-300'
                            >
                                <span className='size-1.5 rounded-full bg-emerald-500' />
                                {t('chat.liveIndicator')}
                            </Badge>
                        </div>
                        <CardDescription className='text-xs'>{t(channelMeta.descriptionKey)}</CardDescription>
                    </div>

                    <ChatChannelTabs
                        availableChannels={availableChannels}
                        selectedChannel={selectedChannel}
                        unreadByChannel={unreadByChannel}
                        onSelectChannel={setSelectedChannel}
                    />
                </div>

                <ChatFilterBar
                    draftFilters={currentDraftFilters}
                    appliedFilters={currentAppliedFilters}
                    pausedLiveCount={pausedLiveCount}
                    loading={loading}
                    onDraftChange={(updater) => {
                        const prevDraft = draftFiltersByChannel[selectedChannel];
                        const nextDraft = updater(prevDraft);
                        setDraftFiltersByChannel((prev) => ({
                            ...prev,
                            [selectedChannel]: nextDraft,
                        }));
                        if (nextDraft.fromAkkoOnly !== prevDraft.fromAkkoOnly) {
                            setAppliedFiltersByChannel((prev) => ({
                                ...prev,
                                [selectedChannel]: {
                                    ...prev[selectedChannel],
                                    fromAkkoOnly: nextDraft.fromAkkoOnly,
                                },
                            }));
                        }
                    }}
                    onApply={handleApplyFilters}
                    onReset={handleResetFilters}
                    onRefresh={handleRefresh}
                />
            </CardHeader>

            <CardContent className='flex min-h-0 flex-1 flex-col overflow-hidden p-0'>
                <ChatMessageList
                    channel={selectedChannel}
                    messages={currentMessages}
                    loading={loading}
                    loadingOlder={loadingOlder}
                    hasMoreOlder={Boolean(currentPagination?.hasNext)}
                    hasError={hasError}
                    filtersActive={currentFiltersActive}
                    canReplyHelpOp={canReplyHelpOp}
                    onLoadOlder={handleLoadOlder}
                    onRetry={handleRefresh}
                    onReplyHelpOp={handleReplyHelpOp}
                />

                <ChatComposer
                    channel={selectedChannel}
                    canSend={canSendCurrent}
                    sending={sending}
                    sendError={sendError}
                    helpOpTarget={helpOpTarget}
                    inputRef={composerInputRef}
                    onChangeHelpOpTarget={setHelpOpTarget}
                    onClearError={() => setSendError(null)}
                    onSendMessage={handleSendMessage}
                />
            </CardContent>
        </Card>
    );
}
