import { Badge } from '@/components/ui/badge';
import { CodeBlock } from '@/components/ui/code-block';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { Spinner } from '@/components/ui/spinner';
import { useDaiana, usePacketListener, useTrustedPacketListener } from '@/hooks/daiana';
import { AuthComplete, AuthKey } from '@/protocol/auth';
import { useUserStore } from '@/store/user-store';
import { DaianaClient, deriveWebSocketUrl, isValidUuid } from 'daiana4ts';
import { useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router';

export const AuthRequest = () => {
    const params = useParams();
    const roomId = params.roomId;

    const [key, setKey] = useState<string | undefined>(undefined);
    const { isAuthenticated, setIsAuthenticated } = useDaiana();
    const { daianaClient, setDaianaClient, isConnected, packetListener } = useDaiana();
    const { serverApi } = useDaiana();

    const setUser = useUserStore((state) => state.setUser);

    const SERVER_URL = import.meta.env.VITE_DAIANA_HOST || 'https://daiana.nookure.com';

    const isConnecting = useRef(false);
    const timeout = useRef(false);

    const hasRequestedKey = useRef(false);

    usePacketListener(AuthKey, (packet, serverId) => {
        if (isAuthenticated) {
            console.warn('Already authenticated. Ignoring AuthKey packet.');
            return;
        }

        setKey(packet.key);
        serverApi?.setServerId(serverId);
    });

    useTrustedPacketListener(AuthComplete, (packet) => {
        setUser(packet);
        console.log('Authenticated successfully. User info:', packet);
        setIsAuthenticated(true);
    });

    useEffect(() => {
        if (daianaClient || isConnecting.current || !roomId || !isValidUuid(roomId)) {
            return;
        }

        isConnecting.current = true;

        const wsUrl = deriveWebSocketUrl(SERVER_URL, roomId);
        const daiana = new DaianaClient(wsUrl, {});

        daiana
            .connect()
            .then(() => {
                console.log('Successfully connected to Daiana');
                setDaianaClient(daiana);
            })
            .catch((error) => {
                console.error('Error connecting to Daiana:', error);
            })
            .finally(() => {
                isConnecting.current = false;
            });
    }, [roomId, SERVER_URL, daianaClient, setDaianaClient]);

    useEffect(() => {
        if (daianaClient && isConnected && packetListener && !hasRequestedKey.current) {
            hasRequestedKey.current = true;

            console.log('Provider wired up. Requesting Auth Key...');
            let buffer = new Uint8Array(1);
            buffer[0] = 0x01;
            daianaClient.broadcast(buffer);

            setTimeout(() => {
                if (!key) {
                    console.warn('No key received after 5 seconds.');
                    timeout.current = true;
                }
            }, 5000);
        }
    }, [daianaClient, isConnected, packetListener]);

    return (
        <Dialog defaultOpen={true} open={!isAuthenticated} onOpenChange={(o) => true}>
            <DialogContent showCloseButton={false}>
                <Badge className='absolute top-2 right-2 bg-amber-200 text-amber-800 dark:bg-amber-950 dark:text-amber-300'>
                    <Spinner /> Waiting for approval
                </Badge>
                <DialogHeader>
                    <DialogTitle>title</DialogTitle>
                    <DialogDescription>description</DialogDescription>
                </DialogHeader>
                {key ? (
                    <CodeBlock
                        tabs={[
                            {
                                label: 'chat',
                                code: `/akko auth ${key}`,
                            },
                            {
                                label: 'terminal',
                                code: `akko auth ${key}`,
                            },
                        ]}
                    />
                ) : timeout.current ? (
                    <CodeBlock code='No key received. Please try reconnecting.' />
                ) : (
                    <LoadingKey />
                )}
            </DialogContent>
        </Dialog>
    );
};

const LoadingKey = () => {
    return <Skeleton className={'h-22 w-full'} />;
};
