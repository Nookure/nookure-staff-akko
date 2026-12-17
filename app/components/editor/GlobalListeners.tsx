import { ActionNotificationListener } from '@/listeners/action/ActionNotificationListener';
import { ActionRegistryListener } from '@/listeners/action/ActionRegistryListener';
import { DisconnectListener } from '@/listeners/auth/DisconnectListener';
import { PermissionsUpdateListener } from '@/listeners/auth/PermissionsUpdateListener';
import { ChatNotificationListener } from '@/listeners/chat/ChatNotificationListener';
import { PlayerNoteNotificationListener } from '@/listeners/player/PlayerNoteNotificationListener';
import { EscalationNotificationListener } from '@/listeners/punishment/EscalationNotificationListener';
import { PunishmentNotificationListener } from '@/listeners/punishment/PunishmentNotificationListener';
import { PunishmentTemplatesSyncListener } from '@/listeners/punishment/PunishmentTemplatesSyncListener';
import { ServerBrandingListener } from '@/listeners/server/ServerBrandingListener';
import { ServerPlayersListener } from '@/listeners/server/ServerPlayersListener';
import { ServerTelemetryListener } from '@/listeners/server/ServerTelemetryListener';

export const GlobalListeners = () => {
    return (
        <>
            <DisconnectListener />
            <PermissionsUpdateListener />
            <ServerTelemetryListener />
            <ServerBrandingListener />
            <ServerPlayersListener />
            <ActionRegistryListener />
            <ActionNotificationListener />
            <ChatNotificationListener />
            <PunishmentNotificationListener />
            <PunishmentTemplatesSyncListener />
            <EscalationNotificationListener />
            <PlayerNoteNotificationListener />
        </>
    );
};
