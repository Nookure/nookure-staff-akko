import { useTrustedPacketListener } from '@/hooks/daiana';
import { ActionNotification } from '@/protocol/action';
import { useActionStore } from '@/store/action-store';

export const ActionNotificationListener = () => {
    const addLiveAction = useActionStore((state) => state.addLiveAction);

    useTrustedPacketListener(ActionNotification, (packet) => {
        if (!packet.action) {
            console.warn('Received ActionNotification packet with no action data.');
            return;
        }

        addLiveAction(packet.action);
    });

    return null;
};
