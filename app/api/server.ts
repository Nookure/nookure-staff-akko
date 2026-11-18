import type { MessageFns } from '@/protocol/auth';
import { DaianaClient } from 'daiana4ts';
import { getRegistryFromMessageFns } from './registry';
import { encodeWithHeader, encodeWithHeaderAndRequestId } from '@/lib/message';
import { uuidStringToBytes } from '@/lib/uuid';

export interface ServerApi {
    /**
     * Send a unicast message to a specific target.
     * @param targetId The ID of the target to send the message to.
     * @param message The message to be sent.
     * @param fns The MessageFns object containing encode/decode functions for the message type.
     */
    sendUnicastTo<T>(targetId: string, message: T, fns: MessageFns<T>): void;
    /**
     * Send a unicast message to the connected server.
     * be aware if the client is not related to a server, this will throw an error.
     * @param message The message to be sent.
     * @param fns The MessageFns object containing encode/decode functions for the message type.
     */
    sendUnicast<T>(message: T, fns: MessageFns<T>): void;
    sendMulticast<T>(targetIds: string[], message: T, fns: MessageFns<T>): void;
    sendBroadcast<T>(message: T, fns: MessageFns<T>): void;

    sendRequest<T, R>(message: T, fns: MessageFns<T>, responseFns: MessageFns<R>): Promise<R>;

    completeRequest<R>(requestId: string, response: R): boolean;

    getServerId(): string | undefined;
    setServerId(serverId: string): void;
}

type PendingRequest = {
    resolve: (value: any) => void;
    reject: (reason?: any) => void;
    timeout: ReturnType<typeof setTimeout>;
};

export class ServerApiImpl implements ServerApi {
    private client: DaianaClient;
    private serverId: string | undefined;

    private pendingRequests = new Map<string, PendingRequest>();

    constructor(client: DaianaClient) {
        this.client = client;
    }

    public sendUnicastTo<T>(targetId: string, message: T, fns: MessageFns<T>): void {
        const registryEntry = getRegistryFromMessageFns(fns);

        if (!registryEntry) {
            throw new Error('Registry entry not found for the provided MessageFns.');
        }

        const payload = encodeWithHeader(message, fns, registryEntry.id);
        this.client.sendUnicast(targetId, payload);
    }

    public sendUnicast<T>(message: T, fns: MessageFns<T>): void {
        if (!this.serverId) {
            throw new Error('Server ID is not set. Cannot send unicast message.');
        }

        this.sendUnicastTo(this.serverId, message, fns);
    }

    public sendMulticast<T>(targetIds: string[], message: T, fns: MessageFns<T>): void {
        const registryEntry = getRegistryFromMessageFns(fns);

        if (!registryEntry) {
            throw new Error('Registry entry not found for the provided MessageFns.');
        }

        const payload = encodeWithHeader(message, fns, registryEntry.id);
        this.client.sendMulticast(targetIds, payload);
    }

    public sendBroadcast<T>(message: T, fns: MessageFns<T>): void {
        const registryEntry = getRegistryFromMessageFns(fns);

        if (!registryEntry) {
            throw new Error('Registry entry not found for the provided MessageFns.');
        }

        const payload = encodeWithHeader(message, fns, registryEntry.id);
        this.client.broadcast(payload);
    }

    public sendRequest<T, R>(message: T, fns: MessageFns<T>, responseFns: MessageFns<R>): Promise<R> {
        if (!this.serverId) {
            return Promise.reject(new Error('Server ID is not set. Cannot send request.'));
        }

        const registryEntry = getRegistryFromMessageFns(fns);

        if (!registryEntry) {
            return Promise.reject(new Error('Registry entry not found for the provided MessageFns'));
        }

        if (!registryEntry.isRequestOrResponse) {
            return Promise.reject(new Error(`Packet ${registryEntry.name} is not marked as Request/Response`));
        }

        const requestIdStr = crypto.randomUUID();
        const requestIdBytes = uuidStringToBytes(requestIdStr);

        return new Promise<R>((resolve, reject) => {
            const timeout = setTimeout(() => {
                this.pendingRequests.delete(requestIdStr);
                reject(new Error('Request timed out after 15 seconds'));
            }, 15000);

            this.pendingRequests.set(requestIdStr, {
                resolve,
                reject,
                timeout,
            });

            try {
                const payload = encodeWithHeaderAndRequestId(message, fns, registryEntry.id, requestIdBytes);
                this.client.sendUnicast(this.serverId!, payload);
            } catch (error) {
                clearTimeout(timeout);
                this.pendingRequests.delete(requestIdStr);
                reject(error);
            }
        });
    }

    public completeRequest<R>(requestId: string, response: R): boolean {
        const pending = this.pendingRequests.get(requestId);
        if (pending) {
            clearTimeout(pending.timeout);
            this.pendingRequests.delete(requestId);
            pending.resolve(response);
            return true;
        }
        return false;
    }

    public setServerId(serverId: string) {
        this.serverId = serverId;
    }

    public getServerId(): string | undefined {
        return this.serverId;
    }
}
