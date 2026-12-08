import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { CodeBlock } from '@/components/ui/code-block';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { useDaiana, useTrustedPacketListener } from '@/hooks/daiana';
import { useTranslation } from '@/i18n/i18n';
import { Disconnect, DisconnectReason } from '@/protocol/auth';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { useState } from 'react';

export const DisconnectListener = () => {
    const { t } = useTranslation();
    const { daianaClient } = useDaiana();
    const [reason, setReason] = useState<DisconnectReason | null>(null);

    useTrustedPacketListener(Disconnect, (packet) => {
        setReason(packet.reason);
        daianaClient?.disconnect();
    });

    if (reason === null) return null;

    const getReasonMessage = (disconnectReason: DisconnectReason): string => {
        switch (disconnectReason) {
            case DisconnectReason.PLAYER_DISCONNECTED:
                return t('disconnect.reasonPlayerDisconnected');
            case DisconnectReason.SERVER_SHUTDOWN:
                return t('disconnect.reasonServerShutdown');
            case DisconnectReason.AKKO_CLOSED:
                return t('disconnect.reasonAkkoClosed');
            case DisconnectReason.NO_PERMISSION:
                return t('disconnect.reasonNoPermission');
            default:
                return t('disconnect.reasonUnknown');
        }
    };

    return (
        <Dialog open={true} onOpenChange={() => true}>
            <DialogContent showCloseButton={false} className='sm:max-w-md'>
                <DialogHeader>
                    <div className='flex items-center justify-between gap-2'>
                        <div className='flex items-center gap-2'>
                            <div className='flex size-8 items-center justify-center rounded-lg bg-rose-500/10 text-rose-600 dark:text-rose-400'>
                                <AlertTriangle className='size-4' />
                            </div>
                            <DialogTitle>{t('disconnect.title')}</DialogTitle>
                        </div>
                        <Badge
                            variant='outline'
                            className='border-rose-500/30 bg-rose-500/10 text-[10px] text-rose-600 dark:text-rose-400'
                        >
                            {t('disconnect.badge')}
                        </Badge>
                    </div>
                    <DialogDescription className='pt-1 text-xs'>{getReasonMessage(reason)}</DialogDescription>
                </DialogHeader>

                <div className='space-y-2 py-2 text-xs'>
                    <p className='text-muted-foreground'>{t('disconnect.newSessionHint')}</p>
                    <CodeBlock code='/akko connect' />
                </div>

                <DialogFooter>
                    <Button
                        type='button'
                        size='sm'
                        onClick={() => window.location.reload()}
                        className='w-full gap-1.5 sm:w-auto'
                    >
                        <RefreshCw className='size-3.5' />
                        {t('disconnect.reconnectAction')}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};
