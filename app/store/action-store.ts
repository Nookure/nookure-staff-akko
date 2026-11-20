import { create } from 'zustand';
import { devtools } from 'zustand/middleware';
import type { ActionEntry, ActionTypeDefinition, Pagination } from '@/protocol/action';

interface ActionStore {
    liveActions: ActionEntry[];
    actionsById: Record<number, ActionEntry>;
    actionRegistry: Map<string, ActionTypeDefinition>;
    pagination: Pagination | null;
    isLoadingQuery: boolean;
    selectedAction: ActionEntry | null;

    addLiveAction: (action: ActionEntry) => void;
    addActionDefinition: (definition: ActionTypeDefinition) => void;
    cacheActions: (actions: ActionEntry[]) => void;
    setIsLoadingQuery: (loading: boolean) => void;
    setSelectedAction: (action: ActionEntry | null) => void;
    clearActions: () => void;
}

const MAX_LIVE_ACTIONS = 200;

export const useActionStore = create<ActionStore>()(
    devtools(
        (set) => ({
            liveActions: [],
            actionsById: {},
            actionRegistry: new Map<string, ActionTypeDefinition>(),
            pagination: null,
            isLoadingQuery: false,
            selectedAction: null,

            addLiveAction: (action) =>
                set(
                    (state) => {
                        const nextById =
                            action.id && action.id > 0
                                ? { ...state.actionsById, [action.id]: action }
                                : state.actionsById;

                        // Prevent duplicate IDs if the same action arrives multiple times
                        const exists = state.liveActions.some((a) => a.id === action.id && a.id !== 0);
                        if (exists) {
                            return { actionsById: nextById };
                        }

                        const updatedLive = [action, ...state.liveActions].slice(0, MAX_LIVE_ACTIONS);
                        return {
                            liveActions: updatedLive,
                            actionsById: nextById,
                        };
                    },
                    undefined,
                    'actions/addLiveAction'
                ),

            cacheActions: (actions) =>
                set(
                    (state) => {
                        const nextById = { ...state.actionsById };
                        for (const act of actions) {
                            if (act.id && act.id > 0) {
                                nextById[act.id] = act;
                            }
                        }
                        return { actionsById: nextById };
                    },
                    undefined,
                    'actions/cacheActions'
                ),

            addActionDefinition: (definition) =>
                set(
                    (state) => {
                        const nextRegistry = new Map(state.actionRegistry);
                        nextRegistry.set(definition.id, definition);
                        return { actionRegistry: nextRegistry };
                    },
                    undefined,
                    'actions/addActionDefinition'
                ),

            setIsLoadingQuery: (isLoadingQuery) => set({ isLoadingQuery }, undefined, 'actions/setIsLoadingQuery'),

            setSelectedAction: (selectedAction) => set({ selectedAction }, undefined, 'actions/setSelectedAction'),

            clearActions: () =>
                set(
                    {
                        liveActions: [],
                        pagination: null,
                        selectedAction: null,
                    },
                    undefined,
                    'actions/clearActions'
                ),
        }),
        {
            name: 'ActionStore',
            serialize: {
                options: {
                    map: true,
                },
            },
        }
    )
);
