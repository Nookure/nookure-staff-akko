import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { useDaiana } from '@/hooks/daiana';
import { useTranslation } from '@/i18n/i18n';
import { CURRENT_AKKO_PROTOCOL_VERSION, isProtocolOutdated } from '@/lib/protocol-version';
import { useServerStore } from '@/store/server-store';
import { useUserStore } from '@/store/user-store';
import { ArrowUpCircle, ExternalLink, MessageSquare } from 'lucide-react';
import { useEffect, useState } from 'react';

const BUILTBYBIT_URL = 'https://builtbybit.com/resources/nookure-staff-staffmode-staff-utils.25460/';
const PROTOCOL_HANDSHAKE_GRACE_MS = 1500;

export const ProtocolOutdatedDialog = () => {
    const { t } = useTranslation();
    const { isAuthenticated, disconnectReason } = useDaiana();
    const akkoProtocolVersion = useServerStore((state) => state.akkoProtocolVersion);
    const protocolVersionReceived = useServerStore((state) => state.protocolVersionReceived);
    const user = useUserStore((state) => state.user);
    const hasPermission = useUserStore((state) => state.hasPermission);

    const [open, setOpen] = useState(false);
    const [dismissed, setDismissed] = useState(false);

    const isAdmin = (() => {
        void user.permissions;
        void user.senderUuid;
        return hasPermission('nookure.staff.admin');
    })();

    const outdated = isProtocolOutdated(akkoProtocolVersion);

    useEffect(() => {
        if (!isAuthenticated || disconnectReason !== null || !isAdmin || !outdated || dismissed) {
            setOpen(false);
            return;
        }

        if (protocolVersionReceived) {
            setOpen(true);
            return;
        }

        const timer = setTimeout(() => {
            setOpen(true);
        }, PROTOCOL_HANDSHAKE_GRACE_MS);

        return () => clearTimeout(timer);
    }, [isAuthenticated, disconnectReason, isAdmin, outdated, dismissed, protocolVersionReceived]);

    if (!open) {
        return null;
    }

    return (
        <Dialog
            open={open}
            onOpenChange={(next) => {
                if (!next) {
                    setDismissed(true);
                    setOpen(false);
                }
            }}
        >
            <DialogContent className='sm:max-w-md'>
                <DialogHeader>
                    <div className='flex items-center justify-between gap-2 pr-6'>
                        <div className='flex items-center gap-2'>
                            <div className='flex size-8 shrink-0 items-center justify-center rounded-lg bg-amber-500/15 text-amber-600 dark:text-amber-400'>
                                <ArrowUpCircle className='size-4' />
                            </div>
                            <DialogTitle>{t('protocolUpdate.title')}</DialogTitle>
                        </div>
                        <Badge
                            variant='outline'
                            className='shrink-0 border-amber-500/35 bg-amber-500/10 text-[10px] text-amber-700 tabular-nums dark:text-amber-300'
                        >
                            {t('protocolUpdate.badge', {
                                current: akkoProtocolVersion,
                                latest: CURRENT_AKKO_PROTOCOL_VERSION,
                            })}
                        </Badge>
                    </div>
                    <DialogDescription className='pt-1 text-xs'>
                        {t('protocolUpdate.description', {
                            current: akkoProtocolVersion,
                            latest: CURRENT_AKKO_PROTOCOL_VERSION,
                        })}
                    </DialogDescription>
                </DialogHeader>

                <div className='space-y-2 rounded-lg border border-border/70 bg-muted/30 p-3 text-xs'>
                    <p className='font-medium text-foreground'>{t('protocolUpdate.featuresTitle')}</p>
                    <div className='flex items-start gap-2 text-muted-foreground'>
                        <MessageSquare className='mt-0.5 size-3.5 shrink-0 text-primary' />
                        <span>{t('protocolUpdate.featureChat')}</span>
                    </div>
                </div>

                <DialogFooter className='gap-2 sm:gap-2'>
                    <Button
                        type='button'
                        variant='ghost'
                        size='sm'
                        onClick={() => {
                            setDismissed(true);
                            setOpen(false);
                        }}
                    >
                        {t('protocolUpdate.dismiss')}
                    </Button>
                    <Button
                        size='sm'
                        render={
                            <a href={BUILTBYBIT_URL} target='_blank' rel='noreferrer'>
                                <ExternalLink className='size-3.5' />
                                {t('protocolUpdate.updateButton')}
                            </a>
                        }
                    />
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};
