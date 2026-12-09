import type { PendingEscalationEntry } from '@/protocol/punishment';
import { create } from 'zustand';

interface EscalationStore {
    pendingEscalations: PendingEscalationEntry[];
    totalPending: number;
    loading: boolean;
    reviewingEscalationId: number | null;

    setPendingEscalations: (escalations: PendingEscalationEntry[], total?: number) => void;
    upsertPendingEscalation: (escalation: PendingEscalationEntry) => void;
    removePendingEscalation: (id: number) => void;
    openReview: (id: number) => void;
    closeReview: () => void;
    setLoading: (loading: boolean) => void;
    reset: () => void;
}

export const useEscalationStore = create<EscalationStore>((set) => ({
    pendingEscalations: [],
    totalPending: 0,
    loading: false,
    reviewingEscalationId: null,

    setPendingEscalations: (escalations, total) =>
        set({
            pendingEscalations: escalations,
            totalPending: total ?? escalations.length,
        }),

    upsertPendingEscalation: (escalation) =>
        set((state) => {
            const idx = state.pendingEscalations.findIndex((e) => e.id === escalation.id);
            if (idx >= 0) {
                const next = [...state.pendingEscalations];
                next[idx] = escalation;
                return { pendingEscalations: next };
            }
            return {
                pendingEscalations: [escalation, ...state.pendingEscalations],
                totalPending: Math.max(state.totalPending + 1, state.pendingEscalations.length + 1),
            };
        }),

    removePendingEscalation: (id) =>
        set((state) => {
            const hadItem = state.pendingEscalations.some((e) => e.id === id);
            const next = state.pendingEscalations.filter((e) => e.id !== id);
            return {
                pendingEscalations: next,
                totalPending: hadItem ? Math.max(0, state.totalPending - 1) : state.totalPending,
                reviewingEscalationId: state.reviewingEscalationId === id ? null : state.reviewingEscalationId,
            };
        }),

    openReview: (id) => set({ reviewingEscalationId: id }),
    closeReview: () => set({ reviewingEscalationId: null }),
    setLoading: (loading) => set({ loading }),
    reset: () =>
        set({
            pendingEscalations: [],
            totalPending: 0,
            loading: false,
            reviewingEscalationId: null,
        }),
}));
