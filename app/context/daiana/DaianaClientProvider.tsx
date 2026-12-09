import React, { useState, useEffect, useCallback, type ReactNode } from 'react';
import type { DaianaClient } from 'daiana4ts';
import { ServerApiImpl } from '@/api/server';
import { PacketDispatcher } from '@/api/dispatcher';
import type { ServerApi } from '@/api/server';
import type { PacketListenerApi } from '@/api/dispatcher';
import type { DisconnectReason } from '@/protocol/auth';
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
        const handleDisconnect = () => setIsConnected(false);

        daianaClient.on('message', handleMessage);
        daianaClient.on('connected', handleConnect);
        daianaClient.on('disconnected', handleDisconnect);

        return () => {
            daianaClient.off('message', handleMessage);
            daianaClient.off('connected', handleConnect);
            daianaClient.off('disconnected', handleDisconnect);
        };
    }, [daianaClient]);

    const close = useCallback(
        (reason?: DisconnectReason) => {
            if (daianaClient) {
                daianaClient.disconnect();
                setDaianaClient(undefined);
            }
            setIsConnected(false);
            setIsAuthenticated(false);
            if (reason !== undefined) {
                setDisconnectReason(reason);
            }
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
