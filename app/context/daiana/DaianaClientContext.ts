import type { PacketListenerApi } from '@/api/dispatcher';
import type { ServerApi } from '@/api/server';
import type { DisconnectReason } from '@/protocol/auth';
import type { DaianaClient } from 'daiana4ts';
import { createContext } from 'react';

export interface DaianaClientContextType {
    daianaClient?: DaianaClient;
    setDaianaClient: (client: DaianaClient) => void;

    serverApi?: ServerApi;
    setServerApi: (serverApi: ServerApi) => void;

    packetListener?: PacketListenerApi; // <-- Añadido el '?'
    setPacketListener: (packetListener: PacketListenerApi) => void;

    isConnected: boolean;
    close: (reason?: DisconnectReason) => void;

    isAuthenticated: boolean;
    setIsAuthenticated: (authenticated: boolean) => void;

    disconnectReason: DisconnectReason | null;
    setDisconnectReason: (reason: DisconnectReason | null) => void;
}

export const DaianaClientContext = createContext<DaianaClientContextType | undefined>(undefined);
