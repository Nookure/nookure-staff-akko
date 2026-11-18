import { ServerTelemetryListener } from "@/listeners/ServerTelemetryListener";

export const GlobalListeners = () => {
    return (
        <>
            <ServerTelemetryListener />
        </>
    )
};