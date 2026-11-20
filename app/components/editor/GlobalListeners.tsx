import { ActionNotificationListener } from '@/listeners/action/ActionNotificationListener';
import { ActionRegistryListener } from '@/listeners/action/ActionRegistryListener';
import { PunishmentNotificationListener } from '@/listeners/punishment/PunishmentNotificationListener';
import { PunishmentTemplatesSyncListener } from '@/listeners/punishment/PunishmentTemplatesSyncListener';
import { ServerBrandingListener } from '@/listeners/server/ServerBrandingListener';
import { ServerPlayersListener } from '@/listeners/server/ServerPlayersListener';
import { ServerTelemetryListener } from '@/listeners/server/ServerTelemetryListener';

export const GlobalListeners = () => {
    return (
        <>
            <ServerTelemetryListener />
            <ServerBrandingListener />
            <ServerPlayersListener />
            <ActionRegistryListener />
            <ActionNotificationListener />
            <PunishmentNotificationListener />
            <PunishmentTemplatesSyncListener />
        </>
    );
};
