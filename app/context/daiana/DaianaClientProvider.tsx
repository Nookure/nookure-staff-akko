import React, { useState, useEffect, useCallback, type ReactNode } from 'react';
import type { DaianaClient } from 'daiana4ts';
import { ServerApiImpl } from '@/api/server';
import { PacketDispatcher } from '@/api/dispatcher';
import type { ServerApi } from '@/api/server';
import type { PacketListenerApi } from '@/api/dispatcher';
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

    const close = useCallback(() => {
        if (daianaClient) {
            daianaClient.disconnect(); // O el método equivalente en daiana4ts
            setDaianaClient(undefined);
        }
    }, [daianaClient]);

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
                close,
            }}
        >
            {children}
        </DaianaClientContext.Provider>
    );
};
