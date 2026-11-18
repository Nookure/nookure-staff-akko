import { useContext, useEffect, useRef } from 'react';
import { DaianaClientContext } from '@/context/daiana/DaianaClientContext';
import type { MessageFns } from '@/protocol/auth';
import type { PacketListener } from '@/api/dispatcher';

export const useDaiana = () => {
    const context = useContext(DaianaClientContext);
    if (context === undefined) {
        throw new Error('useDaiana must be used within a DaianaClientProvider');
    }
    return context;
};

export const useServerApi = () => {
    const { serverApi } = useDaiana();
    if (!serverApi) throw new Error('ServerApi is not initialized yet');
    return serverApi;
};

export function usePacketListener<T>(
    fns: MessageFns<T>,
    listener: PacketListener<T>
) {
    const { packetListener } = useDaiana();
    const savedListener = useRef<PacketListener<T>>(listener);

    useEffect(() => {
        savedListener.current = listener;
    }, [listener]);

    useEffect(() => {
        if (!packetListener) return;

        const callback: PacketListener<T> = (packet, serverId, requestId) => {
            return savedListener.current(packet, serverId, requestId);
        };

        packetListener.on(fns, callback);

        return () => {
            packetListener.off(fns, callback);
        };
    }, [packetListener, fns]);
}

export const useTrustedPacketListener = <T>(fns: MessageFns<T>, listener: PacketListener<T>) => {
    const { serverApi} = useDaiana();

    usePacketListener(fns, (packet, serverId, requestId) => {
        if (!serverApi) {
            console.warn('ServerApi is not initialized yet. Ignoring packet.');
            return;
        }

        if (serverId !== serverApi.getServerId()) {
            console.warn('Received packet from untrusted source. Ignoring packet.');
            return;
        }

        listener(packet, serverId, requestId);
    });
};