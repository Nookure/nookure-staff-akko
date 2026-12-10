import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { CodeBlock } from '@/components/ui/code-block';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { Spinner } from '@/components/ui/spinner';
import { useDaiana, usePacketListener, useTrustedPacketListener } from '@/hooks/daiana';
import { useTranslation } from '@/i18n/i18n';
import { AuthComplete, AuthKey } from '@/protocol/auth';
import { useUserStore } from '@/store/user-store';
import { DaianaClient, deriveWebSocketUrl, isValidUuid } from 'daiana4ts';
import { RefreshCw } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router';

export const AuthRequest = () => {
    const { t } = useTranslation();
    const params = useParams();
    const roomId = params.roomId;

    const [key, setKey] = useState<string | undefined>(undefined);
    const [timedOut, setTimedOut] = useState(false);
    const { isAuthenticated, setIsAuthenticated, disconnectReason } = useDaiana();
    const { daianaClient, setDaianaClient, isConnected, packetListener } = useDaiana();
    const { serverApi } = useDaiana();

    const setUser = useUserStore((state) => state.setUser);

    const SERVER_URL = import.meta.env.VITE_DAIANA_HOST || 'https://daiana.nookure.com';

    const isConnecting = useRef(false);
    const hasRequestedKey = useRef(false);
    const keyReceivedRef = useRef(false);

    usePacketListener(AuthKey, (packet, serverId) => {
        if (isAuthenticated) {
            console.warn('Already authenticated. Ignoring AuthKey packet.');
            return;
        }

        keyReceivedRef.current = true;
        setTimedOut(false);
        setKey(packet.key);
        serverApi?.setServerId(serverId);
    });

    useTrustedPacketListener(AuthComplete, (packet) => {
        setUser(packet);
        console.log('Authenticated successfully. User info:', packet);
        setIsAuthenticated(true);
    });

    // Auto-authenticate when opened inside the Minecraft modded client (JCEF)
    useEffect(() => {
        if (!key || isAuthenticated || typeof window === 'undefined' || !window.cefQuery) {
            return;
        }

        window.cefQuery({
            request: `akko://key/${key}`,
            onSuccess: () => {
                console.log('JCEF auto-auth sent successfully');
            },
            onFailure: (errorCode, errorMessage) => {
                console.error(`JCEF Error [${errorCode}]: ${errorMessage}`);
            },
        });
    }, [key, isAuthenticated]);

    useEffect(() => {
        if (daianaClient || isConnecting.current || disconnectReason !== null || !roomId || !isValidUuid(roomId)) {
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
                setTimedOut(true);
            })
            .finally(() => {
                isConnecting.current = false;
            });
    }, [roomId, SERVER_URL, daianaClient, setDaianaClient, disconnectReason]);

    const requestAuthKey = () => {
        if (!daianaClient || !isConnected) return;
        keyReceivedRef.current = false;
        setTimedOut(false);
        const buffer = new Uint8Array(1);
        buffer[0] = 0x01;
        daianaClient.broadcast(buffer);

        setTimeout(() => {
            if (!keyReceivedRef.current) {
                console.warn('No key received after 5 seconds.');
                setTimedOut(true);
            }
        }, 5000);
    };

    useEffect(() => {
        if (daianaClient && isConnected && packetListener && !hasRequestedKey.current) {
            hasRequestedKey.current = true;
            console.log('Provider wired up. Requesting Auth Key...');
            requestAuthKey();
        }
    }, [daianaClient, isConnected, packetListener]);

    if (disconnectReason !== null) {
        return null;
    }

    return (
        <Dialog defaultOpen={true} open={!isAuthenticated} onOpenChange={() => true}>
            <DialogContent showCloseButton={false} className='sm:max-w-md'>
                <DialogHeader>
                    <div className='flex items-center justify-between gap-2'>
                        <DialogTitle>{t('auth.authRequiredTitle')}</DialogTitle>
                        <Badge className='shrink-0 gap-1.5 bg-amber-200 text-amber-800 dark:bg-amber-950 dark:text-amber-300'>
                            <Spinner />
                            {key ? t('auth.waitingApproval') : t('auth.connectingBadge')}
                        </Badge>
                    </div>
                    <DialogDescription>{t('auth.authRequiredDesc')}</DialogDescription>
                </DialogHeader>
                {key ? (
                    <CodeBlock
                        tabs={[
                            {
                                label: t('auth.chatTab'),
                                code: `/staff editor auth ${key}`,
                            },
                            {
                                label: t('auth.consoleTab'),
                                code: `staff editor auth ${key}`,
                            },
                        ]}
                    />
                ) : timedOut ? (
                    <div className='flex flex-col gap-3'>
                        <p className='text-xs text-muted-foreground'>{t('auth.reconnectPrompt')}</p>
                        <Button
                            type='button'
                            variant='outline'
                            size='sm'
                            onClick={() => {
                                if (daianaClient && isConnected) {
                                    requestAuthKey();
                                } else {
                                    window.location.reload();
                                }
                            }}
                            className='w-full gap-1.5'
                        >
                            <RefreshCw className='size-3.5' />
                            {t('common.reconnect')}
                        </Button>
                    </div>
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
