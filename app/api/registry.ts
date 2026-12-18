import { ActionDefinitionsSync, ActionNotification, ActionQueryRequest, ActionQueryResponse } from '@/protocol/action';
import { AuthComplete, AuthKey, Disconnect, PermissionsUpdate, type MessageFns } from '@/protocol/auth';
import {
    ChatHistoryQueryRequest,
    ChatHistoryQueryResponse,
    ChatMessageNotification,
    SendChatMessageRequest,
    SendChatMessageResponse,
} from '@/protocol/chat';
import {
    InventoryQueryRequest,
    InventoryQueryResponse,
    InventoryRollbackRequest,
    InventoryRollbackResponse,
} from '@/protocol/inventory';
import {
    CreatePlayerNoteRequest,
    CreatePlayerNoteResponse,
    DeletePlayerNoteRequest,
    DeletePlayerNoteResponse,
    PlayerNoteNotification,
    PlayerNotesQueryRequest,
    PlayerNotesQueryResponse,
    PlayerProfileRequest,
    PlayerProfileResponse,
    PlayerQueryRequest,
    PlayerQueryResponse,
    UpdatePlayerNoteRequest,
    UpdatePlayerNoteResponse,
} from '@/protocol/player';
import {
    ApproveEscalationRequest,
    ApproveEscalationResponse,
    CreatePunishmentRequest,
    CreatePunishmentResponse,
    EscalationNotification,
    EvidenceConfirmUploadRequest,
    EvidenceConfirmUploadResponse,
    EvidencePresignedUploadRequest,
    EvidencePresignedUploadResponse,
    PardonPunishmentRequest,
    PardonPunishmentResponse,
    PendingEscalationQueryRequest,
    PendingEscalationQueryResponse,
    PunishmentNotification,
    PunishmentQueryRequest,
    PunishmentQueryResponse,
    RejectEscalationRequest,
    RejectEscalationResponse,
    RemoveEvidenceRequest,
    RemoveEvidenceResponse,
    SyncPunishmentTemplates,
} from '@/protocol/punishment';
import {
    BulkPlayerInfo,
    PlayerJoin,
    PlayerLeave,
    ServerAkkoProtocol,
    ServerBranding,
    ServerTelemetry,
    StaffStateUpdate,
} from '@/protocol/server';
import {
    ActivityInsightsQueryRequest,
    ActivityInsightsQueryResponse,
    DailyStatisticsQueryRequest,
    DailyStatisticsQueryResponse,
    ModerationStatisticsQueryRequest,
    ModerationStatisticsQueryResponse,
    OnlineSnapshotQueryRequest,
    OnlineSnapshotQueryResponse,
    PlayerSessionQueryRequest,
    PlayerSessionQueryResponse,
    TopPlayersQueryRequest,
    TopPlayersQueryResponse,
} from '@/protocol/statistics';

const Permissions = {
    STAFF_PERMISSION: 'nookure.staff',
    STAFF_ADMIN_PERMISSION: 'nookure.staff.admin',
    PLAYER_LIST_PERMISSION: 'nookure.staff.player-list',
    ACTION_VIEW_PERMISSION: 'nookure.staff.actions.view',
    STATISTICS_VIEW_PERMISSION: 'nookure.staff.statistics.view',
    STAFF_ROLLBACK_VIEW: 'nookure.staff.rollback.view',
    STAFF_ROLLBACK: 'nookure.staff.rollback',
    STAFF_ROLLBACK_RESTORE: 'nookure.staff.rollback.restore',
    PUNISHMENT_HISTORY: 'nookure.staff.history',
    PUNISHMENT_EVIDENCE: 'nookure.staff.evidence',
    PUNISHMENT_EVIDENCE_ADMIN: 'nookure.staff.evidence.admin',
    PUNISHMENT_EVIDENCE_REMOVE_OTHERS: 'nookure.staff.evidence.remove.others',
    PUNISHMENT_ESCALATION_VIEW: 'nookure.staff.warn.escalation.view',
    PUNISHMENT_ESCALATION_APPROVE: 'nookure.staff.warn.escalation.approve',
    PUNISHMENT_ESCALATION_APPROVE_FORCE: 'nookure.staff.warn.escalation.approve.force',
    STAFF_NOTES: 'nookure.staff.notes',
    STAFF_NOTES_ADMIN: 'nookure.staff.notes.admin',
    STAFF_NOTES_LIST: 'nookure.staff.notes.list',
    STAFF_NOTES_ADD: 'nookure.staff.notes.add',
    STAFF_NOTES_EDIT: 'nookure.staff.notes.edit',
    STAFF_NOTES_EDIT_OTHERS: 'nookure.staff.notes.edit.others',
    STAFF_NOTES_REMOVE: 'nookure.staff.notes.remove',
    STAFF_NOTES_REMOVE_OTHERS: 'nookure.staff.notes.remove.others',
    CHAT_VIEW: 'nookure.staff.chat.view',
    CHAT_SEND: 'nookure.staff.chat.send',
    STAFF_CHAT: 'nookure.staff.staffchat',
    STAFF_FREEZE: 'nookure.staff.freeze',
    HELPOP_RECEIVE: 'nookure.staff.helpop.receive',
    HELPOP_REPLY: 'nookure.staff.helpop.reply',
};

export enum PacketDirection {
    CLIENTBOUND = 'CLIENTBOUND',
    SERVERBOUND = 'SERVERBOUND',
}

export class AkkoPacketRegistryEntry<T = any> {
    constructor(
        public readonly name: string,
        public readonly id: number,
        public readonly fns: MessageFns<T> | null,
        public readonly direction: PacketDirection,
        public readonly isRequestOrResponse: boolean = false,
        public readonly permissions: string[] = []
    ) {}

    public getCode(): number {
        return this.id;
    }

    public isClientbound(): boolean {
        return this.direction === PacketDirection.CLIENTBOUND;
    }

    public isServerbound(): boolean {
        return this.direction === PacketDirection.SERVERBOUND;
    }

    public hasProtoClass(): boolean {
        return this.fns !== null;
    }

    public requiresPermission(): boolean {
        return this.permissions.length > 0;
    }

    public hasPermission(sessionPermissions: string[]): boolean {
        if (!this.requiresPermission()) {
            return true;
        }
        return this.permissions.some((perm) => sessionPermissions.includes(perm));
    }

    public parse(data: Uint8Array): T | null {
        if (!this.fns) {
            return null;
        }
        return this.fns.decode(data);
    }
}

export const AkkoPacketRegistry = {
    // Serverbound packets
    AUTH_KEY_REQUEST: new AkkoPacketRegistryEntry('AUTH_KEY_REQUEST', 0x01, null, PacketDirection.SERVERBOUND, false),
    ACTION_QUERY_REQUEST: new AkkoPacketRegistryEntry(
        'ACTION_QUERY_REQUEST',
        0x0b,
        ActionQueryRequest,
        PacketDirection.SERVERBOUND,
        true,
        [Permissions.ACTION_VIEW_PERMISSION]
    ),
    INVENTORY_QUERY_REQUEST: new AkkoPacketRegistryEntry(
        'INVENTORY_QUERY_REQUEST',
        0x0d,
        InventoryQueryRequest,
        PacketDirection.SERVERBOUND,
        true,
        [Permissions.STAFF_ROLLBACK_VIEW, Permissions.STAFF_ROLLBACK]
    ),
    INVENTORY_ROLLBACK_REQUEST: new AkkoPacketRegistryEntry(
        'INVENTORY_ROLLBACK_REQUEST',
        0x0f,
        InventoryRollbackRequest,
        PacketDirection.SERVERBOUND,
        true,
        [Permissions.STAFF_ROLLBACK_RESTORE, Permissions.STAFF_ROLLBACK]
    ),
    PUNISHMENT_QUERY_REQUEST: new AkkoPacketRegistryEntry(
        'PUNISHMENT_QUERY_REQUEST',
        0x12,
        PunishmentQueryRequest,
        PacketDirection.SERVERBOUND,
        true,
        [Permissions.PUNISHMENT_HISTORY]
    ),
    CREATE_PUNISHMENT_REQUEST: new AkkoPacketRegistryEntry(
        'CREATE_PUNISHMENT_REQUEST',
        0x13,
        CreatePunishmentRequest,
        PacketDirection.SERVERBOUND,
        true
    ),
    PARDON_PUNISHMENT_REQUEST: new AkkoPacketRegistryEntry(
        'PARDON_PUNISHMENT_REQUEST',
        0x14,
        PardonPunishmentRequest,
        PacketDirection.SERVERBOUND,
        true
    ),
    EVIDENCE_PRESIGNED_UPLOAD_REQUEST: new AkkoPacketRegistryEntry(
        'EVIDENCE_PRESIGNED_UPLOAD_REQUEST',
        0x15,
        EvidencePresignedUploadRequest,
        PacketDirection.SERVERBOUND,
        true,
        [Permissions.PUNISHMENT_EVIDENCE]
    ),
    EVIDENCE_CONFIRM_UPLOAD_REQUEST: new AkkoPacketRegistryEntry(
        'EVIDENCE_CONFIRM_UPLOAD_REQUEST',
        0x16,
        EvidenceConfirmUploadRequest,
        PacketDirection.SERVERBOUND,
        true,
        [Permissions.PUNISHMENT_EVIDENCE]
    ),
    REMOVE_EVIDENCE_REQUEST: new AkkoPacketRegistryEntry(
        'REMOVE_EVIDENCE_REQUEST',
        0x17,
        RemoveEvidenceRequest,
        PacketDirection.SERVERBOUND,
        true,
        [
            Permissions.PUNISHMENT_EVIDENCE,
            Permissions.PUNISHMENT_EVIDENCE_ADMIN,
            Permissions.PUNISHMENT_EVIDENCE_REMOVE_OTHERS,
        ]
    ),

    PLAYER_SESSION_QUERY_REQUEST: new AkkoPacketRegistryEntry(
        'PLAYER_SESSION_QUERY_REQUEST',
        0x1a,
        PlayerSessionQueryRequest,
        PacketDirection.SERVERBOUND,
        true,
        []
    ),
    ONLINE_SNAPSHOT_QUERY_REQUEST: new AkkoPacketRegistryEntry(
        'ONLINE_SNAPSHOT_QUERY_REQUEST',
        0x1b,
        OnlineSnapshotQueryRequest,
        PacketDirection.SERVERBOUND,
        true,
        []
    ),
    DAILY_STATISTICS_QUERY_REQUEST: new AkkoPacketRegistryEntry(
        'DAILY_STATISTICS_QUERY_REQUEST',
        0x1c,
        DailyStatisticsQueryRequest,
        PacketDirection.SERVERBOUND,
        true,
        []
    ),
    PLAYER_QUERY_REQUEST: new AkkoPacketRegistryEntry(
        'PLAYER_QUERY_REQUEST',
        0x1f,
        PlayerQueryRequest,
        PacketDirection.SERVERBOUND,
        true,
        [Permissions.PLAYER_LIST_PERMISSION, Permissions.STAFF_PERMISSION]
    ),
    PLAYER_PROFILE_REQUEST: new AkkoPacketRegistryEntry(
        'PLAYER_PROFILE_REQUEST',
        0x20,
        PlayerProfileRequest,
        PacketDirection.SERVERBOUND,
        true,
        [Permissions.PLAYER_LIST_PERMISSION, Permissions.STAFF_PERMISSION]
    ),
    PLAYER_NOTES_QUERY_REQUEST: new AkkoPacketRegistryEntry(
        'PLAYER_NOTES_QUERY_REQUEST',
        0x21,
        PlayerNotesQueryRequest,
        PacketDirection.SERVERBOUND,
        true,
        [Permissions.STAFF_NOTES_LIST, Permissions.STAFF_NOTES, Permissions.STAFF_NOTES_ADMIN]
    ),
    CREATE_PLAYER_NOTE_REQUEST: new AkkoPacketRegistryEntry(
        'CREATE_PLAYER_NOTE_REQUEST',
        0x22,
        CreatePlayerNoteRequest,
        PacketDirection.SERVERBOUND,
        true,
        [Permissions.STAFF_NOTES_ADD, Permissions.STAFF_NOTES_ADMIN]
    ),
    UPDATE_PLAYER_NOTE_REQUEST: new AkkoPacketRegistryEntry(
        'UPDATE_PLAYER_NOTE_REQUEST',
        0x23,
        UpdatePlayerNoteRequest,
        PacketDirection.SERVERBOUND,
        true,
        [Permissions.STAFF_NOTES_EDIT, Permissions.STAFF_NOTES_EDIT_OTHERS, Permissions.STAFF_NOTES_ADMIN]
    ),
    DELETE_PLAYER_NOTE_REQUEST: new AkkoPacketRegistryEntry(
        'DELETE_PLAYER_NOTE_REQUEST',
        0x24,
        DeletePlayerNoteRequest,
        PacketDirection.SERVERBOUND,
        true,
        [Permissions.STAFF_NOTES_REMOVE, Permissions.STAFF_NOTES_REMOVE_OTHERS, Permissions.STAFF_NOTES_ADMIN]
    ),
    PENDING_ESCALATION_QUERY_REQUEST: new AkkoPacketRegistryEntry(
        'PENDING_ESCALATION_QUERY_REQUEST',
        0x26,
        PendingEscalationQueryRequest,
        PacketDirection.SERVERBOUND,
        true,
        [
            Permissions.PUNISHMENT_ESCALATION_VIEW,
            Permissions.PUNISHMENT_ESCALATION_APPROVE,
            Permissions.STAFF_ADMIN_PERMISSION,
        ]
    ),
    APPROVE_ESCALATION_REQUEST: new AkkoPacketRegistryEntry(
        'APPROVE_ESCALATION_REQUEST',
        0x27,
        ApproveEscalationRequest,
        PacketDirection.SERVERBOUND,
        true,
        [Permissions.PUNISHMENT_ESCALATION_APPROVE, Permissions.STAFF_ADMIN_PERMISSION]
    ),
    REJECT_ESCALATION_REQUEST: new AkkoPacketRegistryEntry(
        'REJECT_ESCALATION_REQUEST',
        0x28,
        RejectEscalationRequest,
        PacketDirection.SERVERBOUND,
        true,
        [Permissions.PUNISHMENT_ESCALATION_APPROVE, Permissions.STAFF_ADMIN_PERMISSION]
    ),
    TOP_PLAYERS_QUERY_REQUEST: new AkkoPacketRegistryEntry(
        'TOP_PLAYERS_QUERY_REQUEST',
        0x2a,
        TopPlayersQueryRequest,
        PacketDirection.SERVERBOUND,
        true,
        [Permissions.STATISTICS_VIEW_PERMISSION, Permissions.STAFF_ADMIN_PERMISSION]
    ),
    ACTIVITY_INSIGHTS_QUERY_REQUEST: new AkkoPacketRegistryEntry(
        'ACTIVITY_INSIGHTS_QUERY_REQUEST',
        0x2b,
        ActivityInsightsQueryRequest,
        PacketDirection.SERVERBOUND,
        true,
        [Permissions.STATISTICS_VIEW_PERMISSION, Permissions.STAFF_ADMIN_PERMISSION]
    ),
    MODERATION_STATISTICS_QUERY_REQUEST: new AkkoPacketRegistryEntry(
        'MODERATION_STATISTICS_QUERY_REQUEST',
        0x2c,
        ModerationStatisticsQueryRequest,
        PacketDirection.SERVERBOUND,
        true,
        [Permissions.STATISTICS_VIEW_PERMISSION, Permissions.STAFF_ADMIN_PERMISSION]
    ),
    CHAT_HISTORY_QUERY_REQUEST: new AkkoPacketRegistryEntry(
        'CHAT_HISTORY_QUERY_REQUEST',
        0x2d,
        ChatHistoryQueryRequest,
        PacketDirection.SERVERBOUND,
        true,
        [
            Permissions.CHAT_VIEW,
            Permissions.STAFF_CHAT,
            Permissions.STAFF_FREEZE,
            Permissions.HELPOP_RECEIVE,
            Permissions.STAFF_ADMIN_PERMISSION,
        ]
    ),
    SEND_CHAT_MESSAGE_REQUEST: new AkkoPacketRegistryEntry(
        'SEND_CHAT_MESSAGE_REQUEST',
        0x2e,
        SendChatMessageRequest,
        PacketDirection.SERVERBOUND,
        true,
        [Permissions.CHAT_SEND, Permissions.STAFF_CHAT, Permissions.HELPOP_REPLY, Permissions.STAFF_ADMIN_PERMISSION]
    ),
    AUTH_KEY_RESPONSE: new AkkoPacketRegistryEntry(
        'AUTH_KEY_RESPONSE',
        0x02,
        AuthKey,
        PacketDirection.CLIENTBOUND,
        false
    ),
    AUTH_COMPLETE: new AkkoPacketRegistryEntry('AUTH_COMPLETE', 0x03, AuthComplete, PacketDirection.CLIENTBOUND),
    SERVER_TELEMETRY: new AkkoPacketRegistryEntry(
        'SERVER_TELEMETRY',
        0x04,
        ServerTelemetry,
        PacketDirection.CLIENTBOUND
    ),
    BULK_PLAYER_INFO: new AkkoPacketRegistryEntry(
        'BULK_PLAYER_INFO',
        0x05,
        BulkPlayerInfo,
        PacketDirection.CLIENTBOUND
    ),
    PLAYER_JOIN: new AkkoPacketRegistryEntry('PLAYER_JOIN', 0x06, PlayerJoin, PacketDirection.CLIENTBOUND),
    PLAYER_LEAVE: new AkkoPacketRegistryEntry('PLAYER_LEAVE', 0x07, PlayerLeave, PacketDirection.CLIENTBOUND),
    STAFF_STATE_UPDATE: new AkkoPacketRegistryEntry(
        'STAFF_STATE_UPDATE',
        0x08,
        StaffStateUpdate,
        PacketDirection.CLIENTBOUND
    ),
    DISCONNECT: new AkkoPacketRegistryEntry('DISCONNECT', 0x09, Disconnect, PacketDirection.CLIENTBOUND),
    ACTION_NOTIFICATION: new AkkoPacketRegistryEntry(
        'ACTION_NOTIFICATION',
        0x0a,
        ActionNotification,
        PacketDirection.CLIENTBOUND
    ),
    ACTION_QUERY_RESPONSE: new AkkoPacketRegistryEntry(
        'ACTION_QUERY_RESPONSE',
        0x0c,
        ActionQueryResponse,
        PacketDirection.CLIENTBOUND,
        true
    ),
    INVENTORY_QUERY_RESPONSE: new AkkoPacketRegistryEntry(
        'INVENTORY_QUERY_RESPONSE',
        0x0e,
        InventoryQueryResponse,
        PacketDirection.CLIENTBOUND,
        true
    ),
    INVENTORY_ROLLBACK_RESPONSE: new AkkoPacketRegistryEntry(
        'INVENTORY_ROLLBACK_RESPONSE',
        0x10,
        InventoryRollbackResponse,
        PacketDirection.CLIENTBOUND,
        true
    ),
    PERMISSIONS_UPDATE: new AkkoPacketRegistryEntry(
        'PERMISSIONS_UPDATE',
        0x11,
        PermissionsUpdate,
        PacketDirection.CLIENTBOUND
    ),
    PUNISHMENT_QUERY_RESPONSE: new AkkoPacketRegistryEntry(
        'PUNISHMENT_QUERY_RESPONSE',
        0x12,
        PunishmentQueryResponse,
        PacketDirection.CLIENTBOUND,
        true
    ),
    CREATE_PUNISHMENT_RESPONSE: new AkkoPacketRegistryEntry(
        'CREATE_PUNISHMENT_RESPONSE',
        0x13,
        CreatePunishmentResponse,
        PacketDirection.CLIENTBOUND,
        true
    ),
    PARDON_PUNISHMENT_RESPONSE: new AkkoPacketRegistryEntry(
        'PARDON_PUNISHMENT_RESPONSE',
        0x14,
        PardonPunishmentResponse,
        PacketDirection.CLIENTBOUND,
        true
    ),
    EVIDENCE_PRESIGNED_UPLOAD_RESPONSE: new AkkoPacketRegistryEntry(
        'EVIDENCE_PRESIGNED_UPLOAD_RESPONSE',
        0x15,
        EvidencePresignedUploadResponse,
        PacketDirection.CLIENTBOUND,
        true
    ),
    EVIDENCE_CONFIRM_UPLOAD_RESPONSE: new AkkoPacketRegistryEntry(
        'EVIDENCE_CONFIRM_UPLOAD_RESPONSE',
        0x16,
        EvidenceConfirmUploadResponse,
        PacketDirection.CLIENTBOUND,
        true
    ),
    REMOVE_EVIDENCE_RESPONSE: new AkkoPacketRegistryEntry(
        'REMOVE_EVIDENCE_RESPONSE',
        0x17,
        RemoveEvidenceResponse,
        PacketDirection.CLIENTBOUND,
        true
    ),
    PUNISHMENT_NOTIFICATION: new AkkoPacketRegistryEntry(
        'PUNISHMENT_NOTIFICATION',
        0x18,
        PunishmentNotification,
        PacketDirection.CLIENTBOUND
    ),
    ACTION_DEFINITIONS_SYNC: new AkkoPacketRegistryEntry(
        'ACTION_DEFINITIONS_SYNC',
        0x19,
        ActionDefinitionsSync,
        PacketDirection.CLIENTBOUND
    ),
    PLAYER_SESSION_QUERY_RESPONSE: new AkkoPacketRegistryEntry(
        'PLAYER_SESSION_QUERY_RESPONSE',
        0x1a,
        PlayerSessionQueryResponse,
        PacketDirection.CLIENTBOUND,
        true
    ),
    ONLINE_SNAPSHOT_QUERY_RESPONSE: new AkkoPacketRegistryEntry(
        'ONLINE_SNAPSHOT_QUERY_RESPONSE',
        0x1b,
        OnlineSnapshotQueryResponse,
        PacketDirection.CLIENTBOUND,
        true
    ),
    DAILY_STATISTICS_QUERY_RESPONSE: new AkkoPacketRegistryEntry(
        'DAILY_STATISTICS_QUERY_RESPONSE',
        0x1c,
        DailyStatisticsQueryResponse,
        PacketDirection.CLIENTBOUND,
        true
    ),
    SERVER_BRANDING: new AkkoPacketRegistryEntry(
        'SERVER_BRANDING',
        0x1d,
        ServerBranding,
        PacketDirection.CLIENTBOUND,
        false
    ),
    SYNC_PUNISHMENT_TEMPLATES: new AkkoPacketRegistryEntry(
        'SYNC_PUNISHMENT_TEMPLATES',
        0x1e,
        SyncPunishmentTemplates,
        PacketDirection.CLIENTBOUND,
        false
    ),
    PLAYER_QUERY_RESPONSE: new AkkoPacketRegistryEntry(
        'PLAYER_QUERY_RESPONSE',
        0x1f,
        PlayerQueryResponse,
        PacketDirection.CLIENTBOUND,
        true
    ),
    PLAYER_PROFILE_RESPONSE: new AkkoPacketRegistryEntry(
        'PLAYER_PROFILE_RESPONSE',
        0x20,
        PlayerProfileResponse,
        PacketDirection.CLIENTBOUND,
        true
    ),
    PLAYER_NOTES_QUERY_RESPONSE: new AkkoPacketRegistryEntry(
        'PLAYER_NOTES_QUERY_RESPONSE',
        0x21,
        PlayerNotesQueryResponse,
        PacketDirection.CLIENTBOUND,
        true
    ),
    CREATE_PLAYER_NOTE_RESPONSE: new AkkoPacketRegistryEntry(
        'CREATE_PLAYER_NOTE_RESPONSE',
        0x22,
        CreatePlayerNoteResponse,
        PacketDirection.CLIENTBOUND,
        true
    ),
    UPDATE_PLAYER_NOTE_RESPONSE: new AkkoPacketRegistryEntry(
        'UPDATE_PLAYER_NOTE_RESPONSE',
        0x23,
        UpdatePlayerNoteResponse,
        PacketDirection.CLIENTBOUND,
        true
    ),
    DELETE_PLAYER_NOTE_RESPONSE: new AkkoPacketRegistryEntry(
        'DELETE_PLAYER_NOTE_RESPONSE',
        0x24,
        DeletePlayerNoteResponse,
        PacketDirection.CLIENTBOUND,
        true
    ),
    PLAYER_NOTE_NOTIFICATION: new AkkoPacketRegistryEntry(
        'PLAYER_NOTE_NOTIFICATION',
        0x25,
        PlayerNoteNotification,
        PacketDirection.CLIENTBOUND,
        false
    ),
    PENDING_ESCALATION_QUERY_RESPONSE: new AkkoPacketRegistryEntry(
        'PENDING_ESCALATION_QUERY_RESPONSE',
        0x26,
        PendingEscalationQueryResponse,
        PacketDirection.CLIENTBOUND,
        true
    ),
    APPROVE_ESCALATION_RESPONSE: new AkkoPacketRegistryEntry(
        'APPROVE_ESCALATION_RESPONSE',
        0x27,
        ApproveEscalationResponse,
        PacketDirection.CLIENTBOUND,
        true
    ),
    REJECT_ESCALATION_RESPONSE: new AkkoPacketRegistryEntry(
        'REJECT_ESCALATION_RESPONSE',
        0x28,
        RejectEscalationResponse,
        PacketDirection.CLIENTBOUND,
        true
    ),
    ESCALATION_NOTIFICATION: new AkkoPacketRegistryEntry(
        'ESCALATION_NOTIFICATION',
        0x29,
        EscalationNotification,
        PacketDirection.CLIENTBOUND,
        false
    ),
    TOP_PLAYERS_QUERY_RESPONSE: new AkkoPacketRegistryEntry(
        'TOP_PLAYERS_QUERY_RESPONSE',
        0x2a,
        TopPlayersQueryResponse,
        PacketDirection.CLIENTBOUND,
        true
    ),
    ACTIVITY_INSIGHTS_QUERY_RESPONSE: new AkkoPacketRegistryEntry(
        'ACTIVITY_INSIGHTS_QUERY_RESPONSE',
        0x2b,
        ActivityInsightsQueryResponse,
        PacketDirection.CLIENTBOUND,
        true
    ),
    MODERATION_STATISTICS_QUERY_RESPONSE: new AkkoPacketRegistryEntry(
        'MODERATION_STATISTICS_QUERY_RESPONSE',
        0x2c,
        ModerationStatisticsQueryResponse,
        PacketDirection.CLIENTBOUND,
        true
    ),
    CHAT_HISTORY_QUERY_RESPONSE: new AkkoPacketRegistryEntry(
        'CHAT_HISTORY_QUERY_RESPONSE',
        0x2d,
        ChatHistoryQueryResponse,
        PacketDirection.CLIENTBOUND,
        true
    ),
    SEND_CHAT_MESSAGE_RESPONSE: new AkkoPacketRegistryEntry(
        'SEND_CHAT_MESSAGE_RESPONSE',
        0x2e,
        SendChatMessageResponse,
        PacketDirection.CLIENTBOUND,
        true
    ),
    CHAT_MESSAGE_NOTIFICATION: new AkkoPacketRegistryEntry(
        'CHAT_MESSAGE_NOTIFICATION',
        0x2f,
        ChatMessageNotification,
        PacketDirection.CLIENTBOUND,
        false
    ),
    SERVER_AKKO_PROTOCOL: new AkkoPacketRegistryEntry(
        'SERVER_AKKO_PROTOCOL',
        0x30,
        ServerAkkoProtocol,
        PacketDirection.CLIENTBOUND,
        false
    ),
} as const;

const CLIENTBOUND_BY_ID = new Map<number, AkkoPacketRegistryEntry>();
const SERVERBOUND_BY_ID = new Map<number, AkkoPacketRegistryEntry>();
const BY_FNS = new Map<MessageFns<any>, AkkoPacketRegistryEntry>();

for (const key of Object.values(AkkoPacketRegistry)) {
    const entry = key as AkkoPacketRegistryEntry;
    if (entry.direction === PacketDirection.CLIENTBOUND) {
        CLIENTBOUND_BY_ID.set(entry.id, entry);
    } else {
        SERVERBOUND_BY_ID.set(entry.id, entry);
    }

    if (entry.fns) {
        BY_FNS.set(entry.fns, entry);
    }
}

export function getRegistryFromId(id: number, direction: PacketDirection): AkkoPacketRegistryEntry | undefined {
    return direction === PacketDirection.CLIENTBOUND ? CLIENTBOUND_BY_ID.get(id) : SERVERBOUND_BY_ID.get(id);
}

export function getRegistryFromClientbound(id: number): AkkoPacketRegistryEntry | undefined {
    return CLIENTBOUND_BY_ID.get(id);
}

export function getRegistryFromServerbound(id: number): AkkoPacketRegistryEntry | undefined {
    return SERVERBOUND_BY_ID.get(id);
}

export function getRegistryFromMessageFns<T>(fns: MessageFns<T>): AkkoPacketRegistryEntry<T> | undefined {
    return BY_FNS.get(fns) as AkkoPacketRegistryEntry<T> | undefined;
}
