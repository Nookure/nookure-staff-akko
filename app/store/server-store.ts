import { ServerBranding, StaffStateUpdateType, type PlayerInfo, type ServerTelemetry } from '@/protocol/server';
import { create } from 'zustand';

interface ServerStore {
    players: PlayerInfo[];
    telemetry: ServerTelemetry;
    serverBranding: ServerBranding;
    akkoProtocolVersion: number;
    protocolVersionReceived: boolean;

    setPlayers: (players: PlayerInfo[]) => void;
    addPlayer: (player: PlayerInfo) => void;
    removePlayer: (uuid: string) => void;
    updatePlayer: (player: PlayerInfo) => void;
    updateStaffState: (uuid: string, updatedType: StaffStateUpdateType, newValue: boolean) => void;
    setTelemetry: (telemetry: ServerTelemetry) => void;
    setServerBranding: (branding: ServerBranding) => void;
    setAkkoProtocolVersion: (version: number) => void;
}

export const useServerStore = create<ServerStore>()((set) => ({
    players: [],
    telemetry: {
        serverName: '',
        mspt: [0, 0, 0],
        tps: [0, 0, 0],
        memoryUsage: [0, 0, 0],
    },
    serverBranding: {
        serverName: 'Nookure Network',
        serverLogoUrl: undefined,
    },
    akkoProtocolVersion: 0,
    protocolVersionReceived: false,
    setPlayers: (players) => set({ players }),
    addPlayer: (player) =>
        set((state) => {
            const exists = state.players.some((p) => p.uuid === player.uuid);
            if (exists) {
                return {
                    players: state.players.map((p) => (p.uuid === player.uuid ? player : p)),
                };
            }
            return { players: [...state.players, player] };
        }),
    removePlayer: (uuid) =>
        set((state) => ({
            players: state.players.filter((p) => p.uuid !== uuid),
        })),
    updatePlayer: (player) =>
        set((state) => ({
            players: state.players.map((p) => (p.uuid === player.uuid ? player : p)),
        })),
    updateStaffState: (uuid, updateType, newValue) =>
        set((state) => ({
            players: state.players.map((player) => {
                if (player.uuid !== uuid) return player;
                if (updateType === StaffStateUpdateType.STAFF_MODE) {
                    return { ...player, staffMode: newValue };
                }
                if (updateType === StaffStateUpdateType.VANISH) {
                    return { ...player, vanished: newValue };
                }
                return player;
            }),
        })),
    setTelemetry: (telemetry) => set({ telemetry }),
    setServerBranding: (branding) => set({ serverBranding: branding }),
    setAkkoProtocolVersion: (version) => set({ akkoProtocolVersion: version, protocolVersionReceived: true }),
}));
