import React, { useState, useEffect, useCallback, type ReactNode } from 'react';
import type { DaianaClient } from 'daiana4ts';
import { ServerApiImpl } from '@/api/server';
import { PacketDispatcher } from '@/api/dispatcher';
import type { ServerApi } from '@/api/server';
import type { PacketListenerApi } from '@/api/dispatcher';
import { DisconnectReason } from '@/protocol/auth';
import { DaianaClientContext } from './DaianaClientContext';

interface DaianaProviderProps {
    children: ReactNode;
}

export const DaianaClientProvider: React.FC<DaianaProviderProps> = ({ children }) => {
    const [daianaClient, setDaianaClient] = useState<DaianaClient>();

    const [serverApi, setServerApi] = useState<ServerApi>();
    const [packetListener, setPacketListener] = useState<PacketListenerApi>();
    const [isConnected, setIsConnected] = useState(false);
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [disconnectReason, setDisconnectReason] = useState<DisconnectReason | null>(null);

    useEffect(() => {
        if (!daianaClient) {
            setIsConnected(false);
            setServerApi(undefined);
            setPacketListener(undefined);
            return;
        }

        const newServerApi = new ServerApiImpl(daianaClient);
        const newDispatcher = new PacketDispatcher(newServerApi);

        setServerApi(newServerApi);
        setPacketListener(newDispatcher);

        if (daianaClient.isConnected()) {
            setIsConnected(true);
        }

        const handleMessage = async (senderId: string, payload: Uint8Array) => {
            await newDispatcher.handleIncomingMessage(payload, senderId);
        };

        const handleConnect = () => setIsConnected(true);
        const handleDisconnect = () => {
            setIsConnected(false);
            setIsAuthenticated(false);
            setDaianaClient(undefined);
            setDisconnectReason((prev) => prev ?? DisconnectReason.UNKNOWN);
        };
        const handlePeerDisconnect = (clientId: string) => {
            if (newServerApi.getServerId() === clientId) {
                setDisconnectReason((prev) => prev ?? DisconnectReason.UNKNOWN);
                daianaClient.disconnect();
                setDaianaClient(undefined);
                setIsConnected(false);
                setIsAuthenticated(false);
            }
        };

        daianaClient.on('message', handleMessage);
        daianaClient.on('connected', handleConnect);
        daianaClient.on('disconnected', handleDisconnect);
        daianaClient.on('peer_disconnected', handlePeerDisconnect);

        return () => {
            daianaClient.off('message', handleMessage);
            daianaClient.off('connected', handleConnect);
            daianaClient.off('disconnected', handleDisconnect);
            daianaClient.off('peer_disconnected', handlePeerDisconnect);
        };
    }, [daianaClient]);

    const close = useCallback(
        (reason?: DisconnectReason) => {
            if (reason !== undefined) {
                setDisconnectReason(reason);
            }
            if (daianaClient) {
                daianaClient.disconnect();
                setDaianaClient(undefined);
            }
            setIsConnected(false);
            setIsAuthenticated(false);
        },
        [daianaClient]
    );

    return (
        <DaianaClientContext.Provider
            value={{
                daianaClient,
                setDaianaClient,
                serverApi,
                setServerApi,
                packetListener,
                setPacketListener,
                isConnected,
                isAuthenticated,
                setIsAuthenticated,
                disconnectReason,
                setDisconnectReason,
                close,
            }}
        >
            {children}
        </DaianaClientContext.Provider>
    );
};
