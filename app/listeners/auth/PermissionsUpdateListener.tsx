import { useTrustedPacketListener } from '@/hooks/daiana';
import { PermissionsUpdate } from '@/protocol/auth';
import { useUserStore } from '@/store/user-store';

export const PermissionsUpdateListener = () => {
    const user = useUserStore((state) => state.user);
    const setUser = useUserStore((state) => state.setUser);

    useTrustedPacketListener(PermissionsUpdate, (packet) => {
        setUser({
            ...user,
            permissions: packet.permissions,
        });
    });

    return null;
};
