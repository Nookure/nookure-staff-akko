import { ActionNotificationListener } from '@/listeners/action/ActionNotificationListener';
import { ActionRegistryListener } from '@/listeners/action/ActionRegistryListener';
import { ServerTelemetryListener } from '@/listeners/ServerTelemetryListener';

export const GlobalListeners = () => {
    return (
        <>
            <ServerTelemetryListener />
            <ActionRegistryListener />
            <ActionNotificationListener />
        </>
    );
};
