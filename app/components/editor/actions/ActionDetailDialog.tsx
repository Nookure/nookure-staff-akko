import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ActionCategory, ActionEntry } from '@/protocol/action';
import { useTranslation } from '@/i18n/i18n';
import { useState } from 'react';
import {
    IconCheck,
    IconClock,
    IconCopy,
    IconFileCode,
    IconLock,
    IconMapPin,
    IconServer,
    IconShield,
    IconUser,
} from '@tabler/icons-react';
import { ActionBadge } from './ActionBadge';
import { formatActionFullDate, formatLocation, formatTimeAgo } from '@/lib/utils';
import PlayerAvatar from '@/components/user/PlayerAvatar';

export const ActionDetailDialog = ({
    selectedAction,
    onClose: onClose,
}: {
    selectedAction: ActionEntry | undefined;
    onClose: () => void;
}) => {
    const { t } = useTranslation();
    const [copiedField, setCopiedField] = useState<string | null>(null);

    if (!selectedAction) return null;

    const handleCopy = (text: string, field: string) => {
        navigator.clipboard.writeText(text);
        setCopiedField(field);
        setTimeout(() => setCopiedField(null), 2000);
    };

    const getCategoryLabel = (category: ActionCategory) => {
        switch (category) {
            case ActionCategory.CATEGORY_STAFF:
                return t('actions.categories.staff');
            case ActionCategory.CATEGORY_PLAYER:
                return t('actions.categories.player');
            case ActionCategory.CATEGORY_SYSTEM:
                return t('actions.categories.system');
            default:
                return t('actions.categories.unknown');
        }
    };

    const getCategoryBadgeClass = (category: ActionCategory) => {
        switch (category) {
            case ActionCategory.CATEGORY_STAFF:
                return 'border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400';
            case ActionCategory.CATEGORY_PLAYER:
                return 'border-blue-500/30 bg-blue-500/10 text-blue-600 dark:text-blue-400';
            case ActionCategory.CATEGORY_SYSTEM:
                return 'border-purple-500/30 bg-purple-500/10 text-purple-600 dark:text-purple-400';
            default:
                return 'border-zinc-500/30 bg-zinc-500/10 text-zinc-600 dark:text-zinc-400';
        }
    };

    const metadataRecord: Record<string, string> = (() => {
        if (selectedAction.metadata && Object.keys(selectedAction.metadata).length > 0) {
            return selectedAction.metadata;
        }
        if (selectedAction.metadataJson) {
            try {
                const parsed = JSON.parse(selectedAction.metadataJson);
                if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
                    return Object.fromEntries(
                        Object.entries(parsed).map(([k, v]) => [k, v == null ? '' : String(v)])
                    );
                }
            } catch {
                // Ignore malformed metadataJson
            }
        }
        return {};
    })();

    const metadataEntries = Object.entries(metadataRecord);
    const jsonMetadataString =
        selectedAction.metadataJson ||
        (metadataEntries.length > 0 ? JSON.stringify(metadataRecord, null, 2) : null);

    return (
        <Dialog
            open={Boolean(selectedAction)}
            onOpenChange={(open) => {
                if (!open) onClose();
            }}
        >
            <DialogContent className='max-h-[90vh] max-w-2xl overflow-y-auto sm:max-w-2xl'>
                <DialogHeader className='border-b pb-2'>
                    <div className='flex items-center justify-between gap-3'>
                        <div className='flex items-center gap-2'>
                            <ActionBadge action={selectedAction} />
                            <Badge
                                variant='outline'
                                className={`h-5.5 text-[11px] ${getCategoryBadgeClass(selectedAction.actionCategory)}`}
                            >
                                {getCategoryLabel(selectedAction.actionCategory)}
                            </Badge>
                            {selectedAction.isEvidence && (
                                <Badge
                                    variant='outline'
                                    className='h-5.5 gap-1 border-cyan-500/30 bg-cyan-500/10 text-[11px] text-cyan-600 dark:text-cyan-400'
                                >
                                    <IconLock className='size-3' />
                                    <span>{t('actions.evidence')}</span>
                                </Badge>
                            )}
                        </div>
                    </div>
                    <DialogTitle className='pt-1 text-base font-semibold'>{t('actions.detailsTitle')}</DialogTitle>
                    <DialogDescription className='text-xs'>{t('actions.detailsDesc')}</DialogDescription>
                </DialogHeader>

                <div className='space-y-4 py-2 text-xs'>
                    <div className='grid grid-cols-1 gap-2.5 rounded-lg border border-border/70 bg-muted/20 p-3 sm:grid-cols-2'>
                        <div className='flex items-center gap-2 text-muted-foreground'>
                            <IconClock className='size-4 shrink-0 text-foreground/70' />
                            <div>
                                <div className='text-[10px] font-medium tracking-wider text-muted-foreground uppercase'>
                                    {t('actions.timestamp')}
                                </div>
                                <div className='font-medium text-foreground'>
                                    {formatActionFullDate(selectedAction.createdAt)}
                                    <span className='ml-1.5 text-[11px] text-muted-foreground'>
                                        ({formatTimeAgo(selectedAction.createdAt)})
                                    </span>
                                </div>
                            </div>
                        </div>

                        {selectedAction.serverName && (
                            <div className='flex items-center gap-2 text-muted-foreground'>
                                <IconServer className='size-4 shrink-0 text-foreground/70' />
                                <div>
                                    <div className='text-[10px] font-medium tracking-wider text-muted-foreground uppercase'>
                                        {t('actions.server')}
                                    </div>
                                    <div className='font-mono font-medium text-foreground'>
                                        {selectedAction.serverName}
                                    </div>
                                </div>
                            </div>
                        )}

                        {selectedAction.location && (
                            <div className='flex items-center gap-2 text-muted-foreground sm:col-span-2'>
                                <IconMapPin className='size-4 shrink-0 text-foreground/70' />
                                <div>
                                    <div className='text-[10px] font-medium tracking-wider text-muted-foreground uppercase'>
                                        {t('actions.location')}
                                    </div>
                                    <div className='font-mono text-foreground'>
                                        {formatLocation(selectedAction.location)}
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>

                    <div className='grid grid-cols-1 gap-3 sm:grid-cols-2'>
                        <div className='space-y-2 rounded-lg border border-border/70 bg-card p-3'>
                            <div className='flex items-center gap-1.5 text-[11px] font-medium tracking-wider text-muted-foreground uppercase'>
                                <IconUser className='size-3.5' />
                                <span>{t('actions.actor')}</span>
                            </div>
                            <div className='flex items-center gap-2.5'>
                                <PlayerAvatar
                                    uuid={selectedAction.actor?.uuid}
                                    username={selectedAction.actor?.username}
                                    fallbackText={selectedAction.actor?.username ? undefined : 'AC'}
                                    size='lg'
                                    rounded='md'
                                />
                                <div className='min-w-0 flex-1'>
                                    <div className='truncate text-sm font-semibold'>
                                        {selectedAction.actor?.username || t('common.system')}
                                    </div>
                                    <div className='flex items-center gap-1 font-mono text-[11px] text-muted-foreground'>
                                        <span className='max-w-35 truncate'>
                                            {selectedAction.actor?.uuid || t('common.noUuid')}
                                        </span>
                                        {selectedAction.actor?.uuid && (
                                            <button
                                                onClick={() => handleCopy(selectedAction.actor!.uuid, 'actorUuid')}
                                                className='p-0.5 text-muted-foreground hover:text-foreground'
                                                title={t('common.copyUuid')}
                                            >
                                                {copiedField === 'actorUuid' ? (
                                                    <IconCheck className='size-3 text-emerald-500' />
                                                ) : (
                                                    <IconCopy className='size-3' />
                                                )}
                                            </button>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className='space-y-2 rounded-lg border border-border/70 bg-card p-3'>
                            <div className='flex items-center gap-1.5 text-[11px] font-medium tracking-wider text-muted-foreground uppercase'>
                                <IconShield className='size-3.5' />
                                <span>{t('actions.target')}</span>
                            </div>
                            {selectedAction.target ? (
                                <div className='flex items-center gap-2.5'>
                                    <PlayerAvatar
                                        uuid={selectedAction.target.uuid}
                                        username={selectedAction.target.username}
                                        size='lg'
                                        rounded='md'
                                    />
                                    <div className='min-w-0 flex-1'>
                                        <div className='truncate text-sm font-semibold'>
                                            {selectedAction.target.username}
                                        </div>
                                        <div className='flex items-center gap-1 font-mono text-[11px] text-muted-foreground'>
                                            <span className='max-w-35 truncate'>
                                                {selectedAction.target.uuid || t('common.noUuid')}
                                            </span>
                                            {selectedAction.target.uuid && (
                                                <button
                                                    onClick={() =>
                                                        handleCopy(selectedAction.target!.uuid, 'targetUuid')
                                                    }
                                                    className='p-0.5 text-muted-foreground hover:text-foreground'
                                                    title={t('common.copyUuid')}
                                                >
                                                    {copiedField === 'targetUuid' ? (
                                                        <IconCheck className='size-3 text-emerald-500' />
                                                    ) : (
                                                        <IconCopy className='size-3' />
                                                    )}
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            ) : (
                                <div className='flex h-9 items-center justify-center text-xs text-muted-foreground italic'>
                                    {t('actions.noTarget')}
                                </div>
                            )}
                        </div>
                    </div>

                    {metadataEntries.length > 0 && (
                        <div className='space-y-2'>
                            <div className='text-xs font-medium text-foreground'>{t('actions.metadata')}</div>
                            <div className='grid grid-cols-1 gap-2 sm:grid-cols-2'>
                                {metadataEntries.map(([key, value]) => (
                                    <div
                                        key={key}
                                        className='flex flex-col gap-0.5 rounded-md border border-border/60 bg-muted/10 p-2 text-xs'
                                    >
                                        <span className='font-mono text-[10px] font-semibold text-muted-foreground uppercase'>
                                            {key}
                                        </span>
                                        <span className='font-mono text-xs break-all text-foreground'>{value}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {jsonMetadataString && (
                        <div className='space-y-1.5'>
                            <div className='flex items-center justify-between'>
                                <span className='flex items-center gap-1.5 text-xs font-medium text-foreground'>
                                    <IconFileCode className='size-3.5' />
                                    {t('common.rawMetadata')}
                                </span>
                                <Button
                                    variant='ghost'
                                    size='xs'
                                    onClick={() => handleCopy(jsonMetadataString, 'jsonMetadata')}
                                    className='h-6 gap-1 text-[11px]'
                                >
                                    {copiedField === 'jsonMetadata' ? (
                                        <IconCheck className='size-3 text-emerald-500' />
                                    ) : (
                                        <IconCopy className='size-3' />
                                    )}
                                    <span>
                                        {copiedField === 'jsonMetadata' ? t('common.copied') : t('common.copyJson')}
                                    </span>
                                </Button>
                            </div>
                            <pre className='max-h-48 overflow-x-auto rounded-lg border border-border/70 bg-zinc-950 p-3 font-mono text-[11px] break-all whitespace-pre-wrap text-zinc-200'>
                                {jsonMetadataString}
                            </pre>
                        </div>
                    )}
                </div>

                <div className='flex justify-between border-t pt-2 align-bottom'>
                    {selectedAction.id !== 0 && (
                        <span className='mt-1 font-mono text-xs text-muted-foreground'>ID: #{selectedAction.id}</span>
                    )}
                    <Button variant='outline' size='sm' onClick={() => onClose()}>
                        {t('common.close')}
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    );
};

export default ActionDetailDialog;
