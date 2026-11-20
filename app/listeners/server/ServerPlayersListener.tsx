import { useTrustedPacketListener } from '@/hooks/daiana';
import { BulkPlayerInfo, PlayerJoin, PlayerLeave, StaffStateUpdate } from '@/protocol/server';
import { useServerStore } from '@/store/server-store';

export const ServerPlayersListener = () => {
    const setPlayers = useServerStore((state) => state.setPlayers);
    const addPlayer = useServerStore((state) => state.addPlayer);
    const removePlayer = useServerStore((state) => state.removePlayer);
    const updateStaffState = useServerStore((state) => state.updateStaffState);

    useTrustedPacketListener(BulkPlayerInfo, (packet) => {
        setPlayers(packet.players);
    });

    useTrustedPacketListener(PlayerJoin, (packet) => {
        if (packet.player) {
            addPlayer(packet.player);
        }
    });

    useTrustedPacketListener(PlayerLeave, (packet) => {
        removePlayer(packet.uuid);
    });

    useTrustedPacketListener(StaffStateUpdate, (packet) => {
        updateStaffState(packet.uuid, packet.updateType, packet.newValue);
    });

    return null;
};
