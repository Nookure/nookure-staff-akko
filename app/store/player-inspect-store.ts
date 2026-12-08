import type { PlayerInfo } from '@/protocol/server';
import { useServerStore } from '@/store/server-store';
import { create } from 'zustand';

interface PlayerInspectTarget {
    player: PlayerInfo;
    isOnline: boolean;
}

interface GlobalModalsStore {
    inspected: PlayerInspectTarget | null;
    createPunishmentOpen: boolean;
    createPunishmentTarget: string;
    createPunishmentActionIds: number[];

    inspectPlayer: (player: { username?: string | null; uuid?: string | null; ipAddress?: string | null }) => void;
    closePlayerInspect: () => void;
    openCreatePunishment: (options?: { target?: string; attachedActionIds?: number[] }) => void;
    setCreatePunishmentOpen: (open: boolean) => void;
}

export const useGlobalModalsStore = create<GlobalModalsStore>((set) => ({
    inspected: null,
    createPunishmentOpen: false,
    createPunishmentTarget: '',
    createPunishmentActionIds: [],

    inspectPlayer: (input) => {
        const onlinePlayers = useServerStore.getState().players;
        const matchedOnline = onlinePlayers.find(
            (p) =>
                (input.uuid && p.uuid.toLowerCase() === input.uuid.toLowerCase()) ||
                (input.username && p.username.toLowerCase() === input.username.toLowerCase())
        );

        if (matchedOnline) {
            set({ inspected: { player: matchedOnline, isOnline: true } });
            return;
        }

        const fallbackPlayer: PlayerInfo = {
            username: input.username?.trim() || 'Unknown',
            uuid: input.uuid?.trim() || '',
            ipAddress: input.ipAddress ?? undefined,
            isStaff: false,
            staffMode: false,
            vanished: false,
        };
        set({ inspected: { player: fallbackPlayer, isOnline: false } });
    },

    closePlayerInspect: () => set({ inspected: null }),

    openCreatePunishment: (options) =>
        set({
            createPunishmentOpen: true,
            createPunishmentTarget: options?.target ?? '',
            createPunishmentActionIds: options?.attachedActionIds ?? [],
        }),

    setCreatePunishmentOpen: (open) =>
        set((state) => ({
            createPunishmentOpen: open,
            ...(open ? {} : { createPunishmentTarget: '', createPunishmentActionIds: [] }),
        })),
}));
