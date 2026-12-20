export const CURRENT_AKKO_PROTOCOL_VERSION = 1;
export const CHAT_MIN_PROTOCOL_VERSION = 1;

export function supportsChatProtocol(protocolVersion: number): boolean {
    return protocolVersion >= CHAT_MIN_PROTOCOL_VERSION;
}

export function isProtocolOutdated(protocolVersion: number): boolean {
    return protocolVersion < CURRENT_AKKO_PROTOCOL_VERSION;
}
