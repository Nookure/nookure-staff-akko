import { useTrustedPacketListener } from '@/hooks/daiana';
import { ServerBranding } from '@/protocol/server';
import { useServerStore } from '@/store/server-store';

export const ServerBrandingListener = () => {
    const setServerBranding = useServerStore((state) => state.setServerBranding);

    useTrustedPacketListener(ServerBranding, (packet) => {
        setServerBranding(packet);
    });

    return null;
};
