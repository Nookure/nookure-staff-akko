import { ActionNotificationListener } from '@/listeners/action/ActionNotificationListener';
import { ActionRegistryListener } from '@/listeners/action/ActionRegistryListener';
import { ServerBrandingListener } from '@/listeners/server/ServerBrandingListener';
import { ServerTelemetryListener } from '@/listeners/server/ServerTelemetryListener';

export const GlobalListeners = () => {
    return (
        <>
            <ServerTelemetryListener />
            <ServerBrandingListener />
            <ActionRegistryListener />
            <ActionNotificationListener />
        </>
    );
};
