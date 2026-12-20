import {
    compareChatMessagesAsc,
    isSupportedChatType,
    mergeChatMessages,
    SUPPORTED_CHAT_TYPES,
    type SupportedChatType,
} from '@/lib/chat';
import type { Pagination } from '@/protocol/action';
import { ChatType, type ChatMessageEntry } from '@/protocol/chat';
import { create } from 'zustand';
import { devtools } from 'zustand/middleware';

type ChannelRecord<T> = Record<SupportedChatType, T>;

function createChannelRecord<T>(factory: () => T): ChannelRecord<T> {
    return {
        [ChatType.CHAT_PUBLIC]: factory(),
        [ChatType.CHAT_STAFF]: factory(),
        [ChatType.CHAT_FREEZE]: factory(),
        [ChatType.CHAT_HELPOP]: factory(),
    };
}

interface ChatStore {
    messagesByChannel: ChannelRecord<ChatMessageEntry[]>;
    paginationByChannel: ChannelRecord<Pagination | null>;
    loadedPageByChannel: ChannelRecord<number>;
    unreadByChannel: ChannelRecord<number>;
    filtersActiveByChannel: ChannelRecord<boolean>;
    pausedLiveCountByChannel: ChannelRecord<number>;
    hasLoadedChannel: ChannelRecord<boolean>;
    activeChannel: SupportedChatType | null;

    setActiveChannel: (channel: SupportedChatType | null) => void;
    setChannelFiltersActive: (channel: SupportedChatType, active: boolean) => void;
    setChannelHistory: (
        channel: SupportedChatType,
        messages: ChatMessageEntry[],
        pagination: Pagination | null,
        page: number,
        appendOlder: boolean
    ) => void;
    upsertSentMessage: (entry: ChatMessageEntry) => void;
    receiveNotifications: (entries: ChatMessageEntry[]) => void;
    markChannelRead: (channel: SupportedChatType) => void;
    reset: () => void;
}

const createInitialState = () => ({
    messagesByChannel: createChannelRecord<ChatMessageEntry[]>(() => []),
    paginationByChannel: createChannelRecord<Pagination | null>(() => null),
    loadedPageByChannel: createChannelRecord<number>(() => 0),
    unreadByChannel: createChannelRecord<number>(() => 0),
    filtersActiveByChannel: createChannelRecord<boolean>(() => false),
    pausedLiveCountByChannel: createChannelRecord<number>(() => 0),
    hasLoadedChannel: createChannelRecord<boolean>(() => false),
    activeChannel: null as SupportedChatType | null,
});

export const useChatStore = create<ChatStore>()(
    devtools(
        (set) => ({
            ...createInitialState(),

            setActiveChannel: (channel) =>
                set(
                    (state) => {
                        if (channel === null) {
                            return { activeChannel: null };
                        }
                        return {
                            activeChannel: channel,
                            unreadByChannel: {
                                ...state.unreadByChannel,
                                [channel]: 0,
                            },
                        };
                    },
                    undefined,
                    'chat/setActiveChannel'
                ),

            setChannelFiltersActive: (channel, active) =>
                set(
                    (state) => ({
                        filtersActiveByChannel: {
                            ...state.filtersActiveByChannel,
                            [channel]: active,
                        },
                        pausedLiveCountByChannel: active
                            ? state.pausedLiveCountByChannel
                            : {
                                  ...state.pausedLiveCountByChannel,
                                  [channel]: 0,
                              },
                    }),
                    undefined,
                    'chat/setChannelFiltersActive'
                ),

            setChannelHistory: (channel, messages, pagination, page, appendOlder) =>
                set(
                    (state) => {
                        const existing = state.messagesByChannel[channel];
                        const isFiltered = state.filtersActiveByChannel[channel];

                        let nextMessages: ChatMessageEntry[];
                        if (appendOlder) {
                            nextMessages = mergeChatMessages(existing, messages);
                        } else if (isFiltered) {
                            nextMessages = [...messages].sort(compareChatMessagesAsc);
                        } else {
                            nextMessages = mergeChatMessages([], messages);
                        }

                        return {
                            messagesByChannel: {
                                ...state.messagesByChannel,
                                [channel]: nextMessages,
                            },
                            paginationByChannel: {
                                ...state.paginationByChannel,
                                [channel]: pagination,
                            },
                            loadedPageByChannel: {
                                ...state.loadedPageByChannel,
                                [channel]: page,
                            },
                            hasLoadedChannel: {
                                ...state.hasLoadedChannel,
                                [channel]: true,
                            },
                            pausedLiveCountByChannel:
                                !appendOlder && !isFiltered
                                    ? {
                                          ...state.pausedLiveCountByChannel,
                                          [channel]: 0,
                                      }
                                    : state.pausedLiveCountByChannel,
                        };
                    },
                    undefined,
                    'chat/setChannelHistory'
                ),

            upsertSentMessage: (entry) =>
                set(
                    (state) => {
                        if (!isSupportedChatType(entry.chatType)) {
                            return state;
                        }
                        if (state.filtersActiveByChannel[entry.chatType]) {
                            return state;
                        }
                        return {
                            messagesByChannel: {
                                ...state.messagesByChannel,
                                [entry.chatType]: mergeChatMessages(state.messagesByChannel[entry.chatType], [entry]),
                            },
                        };
                    },
                    undefined,
                    'chat/upsertSentMessage'
                ),

            receiveNotifications: (entries) =>
                set(
                    (state) => {
                        if (entries.length === 0) {
                            return state;
                        }

                        const grouped = createChannelRecord<ChatMessageEntry[]>(() => []);
                        for (const entry of entries) {
                            if (isSupportedChatType(entry.chatType)) {
                                grouped[entry.chatType].push(entry);
                            }
                        }

                        let changed = false;
                        const nextMessages = { ...state.messagesByChannel };
                        const nextUnread = { ...state.unreadByChannel };
                        const nextPaused = { ...state.pausedLiveCountByChannel };

                        for (const channel of SUPPORTED_CHAT_TYPES) {
                            const incoming = grouped[channel];
                            if (incoming.length === 0) continue;

                            changed = true;
                            const existing = state.messagesByChannel[channel];
                            const existingIds = new Set<number>();
                            for (const item of existing) {
                                if (item.id && item.id > 0) {
                                    existingIds.add(item.id);
                                }
                            }

                            const seenIncomingIds = new Set<number>();
                            let newCount = 0;
                            for (const item of incoming) {
                                if (item.id && item.id > 0) {
                                    if (!existingIds.has(item.id) && !seenIncomingIds.has(item.id)) {
                                        seenIncomingIds.add(item.id);
                                        newCount++;
                                    }
                                } else {
                                    newCount++;
                                }
                            }

                            if (state.activeChannel !== channel && newCount > 0) {
                                nextUnread[channel] = state.unreadByChannel[channel] + newCount;
                            }

                            if (state.filtersActiveByChannel[channel]) {
                                if (newCount > 0) {
                                    nextPaused[channel] = state.pausedLiveCountByChannel[channel] + newCount;
                                }
                            } else {
                                nextMessages[channel] = mergeChatMessages(existing, incoming);
                            }
                        }

                        if (!changed) {
                            return state;
                        }

                        return {
                            messagesByChannel: nextMessages,
                            unreadByChannel: nextUnread,
                            pausedLiveCountByChannel: nextPaused,
                        };
                    },
                    undefined,
                    'chat/receiveNotifications'
                ),

            markChannelRead: (channel) =>
                set(
                    (state) => ({
                        unreadByChannel: {
                            ...state.unreadByChannel,
                            [channel]: 0,
                        },
                    }),
                    undefined,
                    'chat/markChannelRead'
                ),

            reset: () => set(createInitialState(), undefined, 'chat/reset'),
        }),
        { name: 'ChatStore' }
    )
);
