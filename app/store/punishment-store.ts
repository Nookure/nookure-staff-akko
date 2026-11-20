import { create } from 'zustand';
import type { PunishmentEntry, PunishmentPagination, PunishmentTemplate } from '@/protocol/punishment';

interface PunishmentStore {
    punishments: PunishmentEntry[];
    pagination: PunishmentPagination | null;
    isLoading: boolean;
    selectedPunishment: PunishmentEntry | null;
    punishmentTemplates: PunishmentTemplate[];

    setPunishments: (punishments: PunishmentEntry[], pagination?: PunishmentPagination | null) => void;
    upsertPunishment: (punishment: PunishmentEntry) => void;
    setIsLoading: (isLoading: boolean) => void;
    setSelectedPunishment: (punishment: PunishmentEntry | null) => void;
    setPunishmentTemplates: (templates: PunishmentTemplate[]) => void;
    clearPunishments: () => void;
}

const MAX_RECENT_PUNISHMENTS = 100;

export const usePunishmentStore = create<PunishmentStore>()((set) => ({
    punishments: [],
    pagination: null,
    isLoading: false,
    selectedPunishment: null,
    punishmentTemplates: [],

    setPunishments: (punishments, pagination = null) =>
        set({
            punishments,
            pagination,
        }),

    upsertPunishment: (punishment) =>
        set((state) => {
            const exists = state.punishments.some((p) => p.id === punishment.id);
            const updatedList = exists
                ? state.punishments.map((p) => (p.id === punishment.id ? punishment : p))
                : [punishment, ...state.punishments].slice(0, MAX_RECENT_PUNISHMENTS);

            return {
                punishments: updatedList,
                selectedPunishment:
                    state.selectedPunishment?.id === punishment.id ? punishment : state.selectedPunishment,
            };
        }),

    setIsLoading: (isLoading) => set({ isLoading }),

    setSelectedPunishment: (selectedPunishment) => set({ selectedPunishment }),

    clearPunishments: () =>
        set({
            punishments: [],
            pagination: null,
            selectedPunishment: null,
        }),
    setPunishmentTemplates: (templates) => set({ punishmentTemplates: templates }),
}));
