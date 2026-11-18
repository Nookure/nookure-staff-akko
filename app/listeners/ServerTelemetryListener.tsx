import { useTrustedPacketListener } from "@/hooks/daiana";
import { ServerTelemetry } from "@/protocol/server";
import { useServerStore } from "@/store/server-store";

export const ServerTelemetryListener = () => {
    const setTelemetry = useServerStore((state) => state.setTelemetry);
    
    useTrustedPacketListener(ServerTelemetry, (packet) => {
        setTelemetry(packet);
    });

    return null;
}