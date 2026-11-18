import type { MessageFns } from '@/protocol/auth';

export const encodeWithHeader = <T>(message: T, fns: MessageFns<T>, packetId: number): Uint8Array => {
    const protoBytes = fns.encode(message).finish();
    const payload = new Uint8Array(protoBytes.length + 1);

    payload[0] = packetId;
    payload.set(protoBytes, 1);

    return payload;
};

export const encodeWithHeaderAndRequestId = <T>(
    message: T,
    fns: MessageFns<T>,
    packetId: number,
    requestIdBytes: Uint8Array
): Uint8Array => {
    const protoBytes = fns.encode(message).finish();
    const payload = new Uint8Array(1 + 16 + protoBytes.length);

    payload[0] = packetId;
    payload.set(requestIdBytes, 1);
    payload.set(protoBytes, 17);

    return payload;
};
