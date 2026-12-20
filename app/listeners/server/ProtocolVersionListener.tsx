import { useTrustedPacketListener } from '@/hooks/daiana';
import { ServerAkkoProtocol } from '@/protocol/server';
import { useServerStore } from '@/store/server-store';

export const ProtocolVersionListener = () => {
    const setAkkoProtocolVersion = useServerStore((state) => state.setAkkoProtocolVersion);

    useTrustedPacketListener(ServerAkkoProtocol, (packet) => {
        setAkkoProtocolVersion(packet.protocolVersion);
    });
    return null;
};
