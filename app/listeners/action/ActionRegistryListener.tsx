import { useTrustedPacketListener } from '@/hooks/daiana';
import { ActionDefinitionsSync } from '@/protocol/action';
import { useActionStore } from '@/store/action-store';

export const ActionRegistryListener = () => {
    const addActionDefinition = useActionStore((state) => state.addActionDefinition);

    useTrustedPacketListener(ActionDefinitionsSync, (packet) => {
        for (const definition of packet.definitions) {
            addActionDefinition(definition);
        }

        console.log(
            `✅ Received ${packet.definitions.length} action definitions. Total definitions in registry: ${packet.definitions.length}`
        );
    });

    return null;
};
