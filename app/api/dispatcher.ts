import type { MessageFns } from '@/protocol/auth';
import type { ServerApi } from './server';
import { getRegistryFromClientbound, getRegistryFromMessageFns } from './registry';
import { bytesToUuidString } from '@/lib/uuid';

export type PacketListener<T> = (packet: T, serverId: string, requestId?: string) => void | Promise<void>;

export interface PacketListenerApi {
    on<T>(fns: MessageFns<T>, listener: PacketListener<T>): void;
    off<T>(fns: MessageFns<T>, listener: PacketListener<T>): void;
    handleIncomingMessage(payload: Uint8Array, serverId: string): Promise<void>;
}

export class PacketDispatcher implements PacketListenerApi {
    private listeners = new Map<number, Set<PacketListener<any>>>();
    private serverApi: ServerApi;

    constructor(serverApi: ServerApi) {
        this.serverApi = serverApi;
    }

    public on<T>(fns: MessageFns<T>, listener: PacketListener<T>): void {
        const registryEntry = getRegistryFromMessageFns(fns);

        if (!registryEntry) {
            throw new Error('Regitry entry not found for the provided MessageFns');
        }

        if (!this.listeners.has(registryEntry.id)) {
            this.listeners.set(registryEntry.id, new Set());
        }

        this.listeners.get(registryEntry.id)!.add(listener);
    }

    public off<T>(fns: MessageFns<T>, listener: PacketListener<T>): void {
        const registryEntry = getRegistryFromMessageFns(fns);
        if (!registryEntry) return;

        const packetListeners = this.listeners.get(registryEntry.id);
        if (packetListeners) {
            packetListeners.delete(listener);
        }
    }

    public async handleIncomingMessage(payload: Uint8Array, serverId: string): Promise<void> {
        if (payload.length < 1) {
            console.warn('Received empty packet');
        }

        const packetId = payload[0];
        const registryEntry = getRegistryFromClientbound(packetId);

        if (!registryEntry) {
            console.warn(`Received unregistered packet ID ${packetId}`);
            return Promise.reject(`Received unregistered packet ID ${packetId}`);
        }

        let parsedPacket: any;
        let requestIdStr: string | undefined;

        try {
            if (registryEntry.isRequestOrResponse) {
                if (payload.length < 17) {
                    console.warn(`Malformed request/response packet ${registryEntry.name}`);
                    return Promise.reject(`Malformed request/response packet ${registryEntry.name}`);
                }

                const requestIdBytes = payload.slice(1, 17);
                requestIdStr = bytesToUuidString(requestIdBytes);

                const protoBytes = payload.slice(17);
                parsedPacket = registryEntry.parse(protoBytes);

                if (parsedPacket !== null) {
                    this.serverApi.completeRequest(requestIdStr, parsedPacket);
                }
            } else {
                const protoBytes = payload.slice(1);
                parsedPacket = registryEntry.parse(protoBytes);
            }
        } catch (error) {
            console.error(`Failed to parse packet ${registryEntry.name}:`, error);
            return Promise.reject(`Failed to parse packet ${registryEntry.name}:`);
        }

        const packetListeners = this.listeners.get(registryEntry.id);

        if (packetListeners && packetListeners.size > 0 && parsedPacket !== null) {
            const futures: Promise<void>[] = [];

            for (const listener of packetListeners) {
                try {
                    const result = listener(parsedPacket, serverId, requestIdStr);

                    if (result instanceof Promise) {
                        futures.push(
                            result.catch((err) => {
                                console.error(`Async error in listener for ${registryEntry.name}`, err);
                            })
                        );
                    }
                } catch (error) {
                    console.error(`Sync error invoking listener for ${registryEntry.name}`, error);
                }
            }

            if (futures.length > 0) {
                await Promise.all(futures);
            }
        }
    }
}
