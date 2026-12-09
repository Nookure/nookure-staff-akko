import type { Pagination } from '@/protocol/action';
import {
    PlayerNoteNotificationType,
    type OfflinePlayerSummary,
    type PlayerNoteEntry,
    type PlayerNoteNotification,
    type PlayerProfile,
} from '@/protocol/player';
import { create } from 'zustand';

interface PlayerStore {
    players: OfflinePlayerSummary[];
    pagination: Pagination | null;
    profilesByUuid: Record<string, PlayerProfile>;

    setPlayers: (players: OfflinePlayerSummary[], pagination: Pagination | null) => void;
    setProfile: (profile: PlayerProfile) => void;
    upsertNoteInProfile: (playerUuid: string, note: PlayerNoteEntry) => void;
    removeNoteFromProfile: (playerUuid: string, noteId: number) => void;
    applyNoteNotification: (notification: PlayerNoteNotification) => void;
    reset: () => void;
}

const normalizeUuid = (uuid?: string | null) => (uuid ? uuid.trim().toLowerCase() : '');

export const usePlayerStore = create<PlayerStore>((set) => ({
    players: [],
    pagination: null,
    profilesByUuid: {},

    setPlayers: (players, pagination) => set({ players, pagination }),

    setProfile: (profile) => {
        const key = normalizeUuid(profile.summary?.uuid);
        if (!key) return;
        set((state) => ({
            profilesByUuid: {
                ...state.profilesByUuid,
                [key]: profile,
            },
        }));
    },

    upsertNoteInProfile: (playerUuid, note) => {
        const key = normalizeUuid(playerUuid);
        if (!key) return;
        set((state) => {
            const existing = state.profilesByUuid[key];
            let nextProfiles = state.profilesByUuid;
            let delta = 0;

            if (existing) {
                const idx = existing.notes.findIndex((n) => n.id === note.id);
                const nextNotes =
                    idx >= 0
                        ? existing.notes.map((n, i) => (i === idx ? note : n))
                        : [note, ...existing.notes];
                delta = idx >= 0 ? 0 : 1;
                const nextTotalNotes = Math.max(0, existing.totalNotes + delta);
                nextProfiles = {
                    ...state.profilesByUuid,
                    [key]: {
                        ...existing,
                        notes: nextNotes,
                        totalNotes: nextTotalNotes,
                        summary: existing.summary
                            ? { ...existing.summary, notesCount: nextTotalNotes }
                            : existing.summary,
                    },
                };
            }

            const nextPlayers =
                delta !== 0
                    ? state.players.map((p) =>
                          normalizeUuid(p.uuid) === key
                              ? { ...p, notesCount: Math.max(0, p.notesCount + delta) }
                              : p
                      )
                    : state.players;

            return { profilesByUuid: nextProfiles, players: nextPlayers };
        });
    },

    removeNoteFromProfile: (playerUuid, noteId) => {
        const key = normalizeUuid(playerUuid);
        if (!key) return;
        set((state) => {
            const existing = state.profilesByUuid[key];
            let nextProfiles = state.profilesByUuid;
            let removed = false;

            if (existing) {
                const hadNote = existing.notes.some((n) => n.id === noteId);
                if (hadNote) {
                    removed = true;
                    const nextNotes = existing.notes.filter((n) => n.id !== noteId);
                    const nextTotalNotes = Math.max(0, existing.totalNotes - 1);
                    nextProfiles = {
                        ...state.profilesByUuid,
                        [key]: {
                            ...existing,
                            notes: nextNotes,
                            totalNotes: nextTotalNotes,
                            summary: existing.summary
                                ? { ...existing.summary, notesCount: nextTotalNotes }
                                : existing.summary,
                        },
                    };
                }
            }

            const nextPlayers = state.players.map((p) =>
                normalizeUuid(p.uuid) === key
                    ? { ...p, notesCount: Math.max(0, p.notesCount - (removed ? 1 : 0)) }
                    : p
            );

            return { profilesByUuid: nextProfiles, players: nextPlayers };
        });
    },

    applyNoteNotification: (notification) => {
        const note = notification.note;
        if (!note) return;
        const key = normalizeUuid(note.player?.uuid);
        if (!key) return;

        set((state) => {
            const existing = state.profilesByUuid[key];
            let nextProfiles = state.profilesByUuid;
            let delta = 0;

            if (notification.type === PlayerNoteNotificationType.NOTE_CREATED) {
                if (existing) {
                    const alreadyExists = existing.notes.some((n) => n.id === note.id);
                    if (!alreadyExists) {
                        delta = 1;
                        const nextTotalNotes = existing.totalNotes + 1;
                        nextProfiles = {
                            ...state.profilesByUuid,
                            [key]: {
                                ...existing,
                                notes: [note, ...existing.notes],
                                totalNotes: nextTotalNotes,
                                summary: existing.summary
                                    ? { ...existing.summary, notesCount: nextTotalNotes }
                                    : existing.summary,
                            },
                        };
                    }
                } else {
                    delta = 1;
                }
            } else if (notification.type === PlayerNoteNotificationType.NOTE_UPDATED) {
                if (existing) {
                    const idx = existing.notes.findIndex((n) => n.id === note.id);
                    const nextNotes =
                        idx >= 0
                            ? existing.notes.map((n, i) => (i === idx ? note : n))
                            : [note, ...existing.notes];
                    nextProfiles = {
                        ...state.profilesByUuid,
                        [key]: {
                            ...existing,
                            notes: nextNotes,
                        },
                    };
                }
            } else if (notification.type === PlayerNoteNotificationType.NOTE_DELETED) {
                if (existing) {
                    const hadNote = existing.notes.some((n) => n.id === note.id);
                    if (hadNote) {
                        delta = -1;
                        const nextTotalNotes = Math.max(0, existing.totalNotes - 1);
                        nextProfiles = {
                            ...state.profilesByUuid,
                            [key]: {
                                ...existing,
                                notes: existing.notes.filter((n) => n.id !== note.id),
                                totalNotes: nextTotalNotes,
                                summary: existing.summary
                                    ? { ...existing.summary, notesCount: nextTotalNotes }
                                    : existing.summary,
                            },
                        };
                    }
                } else {
                    delta = -1;
                }
            }

            const nextPlayers =
                delta !== 0
                    ? state.players.map((p) =>
                          normalizeUuid(p.uuid) === key
                              ? { ...p, notesCount: Math.max(0, p.notesCount + delta) }
                              : p
                      )
                    : state.players;

            return { profilesByUuid: nextProfiles, players: nextPlayers };
        });
    },

    reset: () => set({ players: [], pagination: null, profilesByUuid: {} }),
}));
