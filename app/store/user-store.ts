import type { AuthComplete } from '@/protocol/auth';
import { create } from 'zustand';

interface AkkoUser {
    user: AuthComplete;
    setUser: (user: AuthComplete) => void;
    hasPermission: (permission: string) => boolean;
    updatePermission: (permission: string, value: boolean) => void;
    isConsole: () => boolean;
    reset: () => void;
}

const initialUser: AuthComplete = {
    senderUsername: '',
    senderUuid: '',
    permissions: [],
};

export const useUserStore = create<AkkoUser>((set, get) => ({
    user: initialUser,
    setUser: (user) => set({ user }),
    hasPermission: (permission) => {
        const { user, isConsole } = get();
        if (isConsole()) {
            return true;
        }
        return user.permissions.includes(permission);
    },
    updatePermission: (permission, value) => {
        const { user } = get();
        if (value && !user.permissions.includes(permission)) {
            set({ user: { ...user, permissions: [...user.permissions, permission] } });
        } else if (!value && user.permissions.includes(permission)) {
            set({ user: { ...user, permissions: user.permissions.filter((p) => p !== permission) } });
        }
    },
    isConsole: () => {
        const { user } = get();
        return user.senderUuid === '00000000-0000-0000-0000-000000000000';
    },
    reset: () => set({ user: initialUser }),
}));
