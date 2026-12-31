import { useTrustedPacketListener } from '@/hooks/daiana';
import { ChatMessageNotification } from '@/protocol/chat';
import { useChatStore } from '@/store/chat-store';

export const ChatNotificationListener = () => {
    const receiveNotifications = useChatStore((state) => state.receiveNotifications);

    useTrustedPacketListener(ChatMessageNotification, (packet) => {
        if (!packet.messages || packet.messages.length === 0) {
            return;
        }
        receiveNotifications(packet.messages);
    });

    return null;
};
