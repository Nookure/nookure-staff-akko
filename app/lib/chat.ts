import type { DateTimeRange } from '@/components/editor/shared/DateRangePicker';
import { normalizeTimestampMs } from '@/lib/utils';
import { ChatHistoryQueryRequest, ChatType, type ChatMessageEntry } from '@/protocol/chat';
import { MiniMessage, Translations } from 'minimessage-js';

const MINECRAFT_CHAT_TRANSLATIONS = {
    'chat.type.text': '<%s> %s',
    'chat.type.text.narrate': '%s says %s',
    'chat.type.emote': '* %s %s',
    'chat.type.announcement': '[%s] %s',
    'chat.type.admin': '[%s: %s]',
    'chat.type.team.text': '%s <%s> %s',
    'chat.type.team.sent': '-> %s <%s> %s',
    'commands.message.display.incoming': '%s whispers to you: %s',
    'commands.message.display.outgoing': 'You whisper to %s: %s',
    'multiplayer.player.joined': '%s joined the game',
    'multiplayer.player.left': '%s left the game',
} as const;

export const chatMiniMessage = MiniMessage.builder().translations(Translations.of(MINECRAFT_CHAT_TRANSLATIONS)).build();

export type SupportedChatType =
    ChatType.CHAT_PUBLIC | ChatType.CHAT_STAFF | ChatType.CHAT_FREEZE | ChatType.CHAT_HELPOP;

export const SUPPORTED_CHAT_TYPES: readonly SupportedChatType[] = [
    ChatType.CHAT_PUBLIC,
    ChatType.CHAT_STAFF,
    ChatType.CHAT_FREEZE,
    ChatType.CHAT_HELPOP,
];

export const MAX_CHAT_MESSAGE_LENGTH = 512;
export const DEFAULT_CHAT_PAGE_SIZE = 50;

export type ChatPermissionCheck = (permission: string) => boolean;

export const CHAT_PERMISSIONS = {
    ADMIN: 'nookure.staff.admin',
    PUBLIC_VIEW: 'nookure.staff.chat.view',
    PUBLIC_SEND: 'nookure.staff.chat.send',
    STAFF_CHAT: 'nookure.staff.staffchat',
    FREEZE_VIEW: 'nookure.staff.freeze',
    HELPOP_RECEIVE: 'nookure.staff.helpop.receive',
    HELPOP_REPLY: 'nookure.staff.helpop.reply',
} as const;

export interface ChatChannelConfig {
    type: SupportedChatType;
    viewPermission: string;
    sendPermission: string | null;
    requiresTarget?: boolean;
}

export const CHAT_CHANNEL_CONFIG: Record<SupportedChatType, ChatChannelConfig> = {
    [ChatType.CHAT_PUBLIC]: {
        type: ChatType.CHAT_PUBLIC,
        viewPermission: CHAT_PERMISSIONS.PUBLIC_VIEW,
        sendPermission: CHAT_PERMISSIONS.PUBLIC_SEND,
    },
    [ChatType.CHAT_STAFF]: {
        type: ChatType.CHAT_STAFF,
        viewPermission: CHAT_PERMISSIONS.STAFF_CHAT,
        sendPermission: CHAT_PERMISSIONS.STAFF_CHAT,
    },
    [ChatType.CHAT_FREEZE]: {
        type: ChatType.CHAT_FREEZE,
        viewPermission: CHAT_PERMISSIONS.FREEZE_VIEW,
        sendPermission: null,
    },
    [ChatType.CHAT_HELPOP]: {
        type: ChatType.CHAT_HELPOP,
        viewPermission: CHAT_PERMISSIONS.HELPOP_RECEIVE,
        sendPermission: CHAT_PERMISSIONS.HELPOP_REPLY,
        requiresTarget: true,
    },
};

export interface ChatFilterState {
    searchQuery: string;
    sender: string;
    serverName: string;
    fromAkkoOnly: boolean;
    dateRange: DateTimeRange;
}

export const DEFAULT_CHAT_FILTERS: ChatFilterState = {
    searchQuery: '',
    sender: '',
    serverName: '',
    fromAkkoOnly: false,
    dateRange: {},
};

export interface HelpOpReplyTarget {
    uuid?: string;
    username: string;
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isSupportedChatType(chatType: ChatType): chatType is SupportedChatType {
    return (
        chatType === ChatType.CHAT_PUBLIC ||
        chatType === ChatType.CHAT_STAFF ||
        chatType === ChatType.CHAT_FREEZE ||
        chatType === ChatType.CHAT_HELPOP
    );
}

export function canViewChatChannel(chatType: SupportedChatType, hasPermission: ChatPermissionCheck): boolean {
    if (hasPermission(CHAT_PERMISSIONS.ADMIN)) {
        return true;
    }
    const config = CHAT_CHANNEL_CONFIG[chatType];
    return hasPermission(config.viewPermission);
}

export function canSendChatChannel(chatType: SupportedChatType, hasPermission: ChatPermissionCheck): boolean {
    if (chatType === ChatType.CHAT_FREEZE) {
        return false;
    }
    const config = CHAT_CHANNEL_CONFIG[chatType];
    if (!config.sendPermission) {
        return false;
    }
    if (hasPermission(CHAT_PERMISSIONS.ADMIN)) {
        return true;
    }
    return hasPermission(config.sendPermission);
}

export function getAvailableChatChannels(hasPermission: ChatPermissionCheck): SupportedChatType[] {
    return SUPPORTED_CHAT_TYPES.filter((type) => canViewChatChannel(type, hasPermission));
}

export function canViewAnyChat(hasPermission: ChatPermissionCheck): boolean {
    return getAvailableChatChannels(hasPermission).length > 0;
}

export function countAdvancedChatFilters(filters: ChatFilterState): number {
    let count = 0;
    if (filters.sender.trim()) count++;
    if (filters.serverName.trim()) count++;
    if (filters.dateRange.from || filters.dateRange.to) count++;
    return count;
}

export function countActiveChatFilters(filters: ChatFilterState): number {
    let count = countAdvancedChatFilters(filters);
    if (filters.searchQuery.trim()) count++;
    if (filters.fromAkkoOnly) count++;
    return count;
}

export function hasActiveChatFilters(filters: ChatFilterState): boolean {
    return countActiveChatFilters(filters) > 0;
}

export function buildChatHistoryQueryRequest(
    chatType: SupportedChatType,
    filters: ChatFilterState,
    page: number,
    pageSize = DEFAULT_CHAT_PAGE_SIZE
): ChatHistoryQueryRequest {
    const searchQuery = filters.searchQuery.trim();
    const sender = filters.sender.trim();
    const serverName = filters.serverName.trim();
    const fromMs = filters.dateRange.from ? filters.dateRange.from.getTime() : undefined;
    const toMs = filters.dateRange.to ? filters.dateRange.to.getTime() : undefined;

    return ChatHistoryQueryRequest.create({
        chatType,
        searchQuery: searchQuery || undefined,
        senderUuid: sender && UUID_REGEX.test(sender) ? sender : undefined,
        senderName: sender && !UUID_REGEX.test(sender) ? sender : undefined,
        serverName: serverName || undefined,
        fromAkko: filters.fromAkkoOnly ? true : undefined,
        fromTimestamp: fromMs && !Number.isNaN(fromMs) ? fromMs : undefined,
        toTimestamp: toMs && !Number.isNaN(toMs) ? toMs : undefined,
        page: Math.max(1, page),
        pageSize: Math.min(100, Math.max(1, pageSize)),
    });
}

export function compareChatMessagesAsc(a: ChatMessageEntry, b: ChatMessageEntry): number {
    const timeDiff = normalizeTimestampMs(a.createdAt) - normalizeTimestampMs(b.createdAt);
    if (timeDiff !== 0) {
        return timeDiff;
    }
    return (a.id || 0) - (b.id || 0);
}

function getUnsavedFingerprint(entry: ChatMessageEntry): string {
    return `${entry.chatType}:${entry.createdAt}:${entry.senderName}:${entry.message}:${entry.target?.uuid ?? entry.target?.username ?? ''}`;
}

/**
 * Merges incoming chat messages into an existing list, deduplicating persisted entries
 * by id (> 0) and sorting chronologically (oldest first, newest last).
 */
export function mergeChatMessages(existing: ChatMessageEntry[], incoming: ChatMessageEntry[]): ChatMessageEntry[] {
    const byId = new Map<number, ChatMessageEntry>();
    const unsavedByFingerprint = new Map<string, ChatMessageEntry>();

    const insert = (entry: ChatMessageEntry) => {
        if (entry.id && entry.id > 0) {
            byId.set(entry.id, entry);
        } else {
            unsavedByFingerprint.set(getUnsavedFingerprint(entry), entry);
        }
    };

    for (const entry of existing) {
        insert(entry);
    }
    for (const entry of incoming) {
        insert(entry);
    }

    return [...byId.values(), ...unsavedByFingerprint.values()].sort(compareChatMessagesAsc);
}

export function getChatMessageKey(entry: ChatMessageEntry, index: number): string {
    if (entry.id && entry.id > 0) {
        return `chat-${entry.id}`;
    }
    return `chat-unsaved-${entry.chatType}-${entry.createdAt}-${entry.senderName}-${index}`;
}
