import { ActionBadge } from '@/components/editor/actions/ActionBadge';
import ActionDetailDialog from '@/components/editor/actions/ActionDetailDialog';
import { ActionMetadataPreview } from '@/components/editor/actions/ActionMetadataPreview';
import { RelativeTime } from '@/components/editor/shared/RelativeTime';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { useTranslation } from '@/i18n/i18n';
import { getEvidenceActionEntries, isVideoUrl } from '@/lib/punishment';
import { normalizeTimestampMs } from '@/lib/utils';
import type { ActionEntry } from '@/protocol/action';
import { EvidenceType, type PunishmentEvidenceEntry } from '@/protocol/punishment';
import { useActionStore } from '@/store/action-store';
import { ExternalLink, FileText, Film, Image as ImageIcon, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';

interface EvidenceMediaPreviewProps {
    url: string;
    s3Key?: string;
    alt: string;
    openLabel: string;
    onZoom: (media: { url: string; isVideo: boolean }) => void;
}

export const EvidenceMediaPreview = ({ url, s3Key, alt, openLabel, onZoom }: EvidenceMediaPreviewProps) => {
    const initialIsVideo = isVideoUrl(url) || isVideoUrl(s3Key);
    const [mode, setMode] = useState<'image' | 'video' | 'fallback'>(initialIsVideo ? 'video' : 'image');

    useEffect(() => {
        setMode(isVideoUrl(url) || isVideoUrl(s3Key) ? 'video' : 'image');
    }, [url, s3Key]);

    if (mode === 'video') {
        return (
            <div className='overflow-hidden rounded-lg border border-border/70 bg-black'>
                <video
                    src={url}
                    controls
                    playsInline
                    preload='metadata'
                    onError={() => setMode('fallback')}
                    className='max-h-80 w-full bg-black object-contain'
                />
            </div>
        );
    }

    if (mode === 'fallback') {
        return (
            <div className='flex items-center justify-between gap-2 rounded-lg border border-border/70 bg-muted/20 px-3 py-2.5 text-xs text-muted-foreground'>
                <span className='truncate'>{alt}</span>
                <a
                    href={url}
                    target='_blank'
                    rel='noopener noreferrer'
                    className='inline-flex shrink-0 items-center gap-1 font-medium text-primary hover:underline'
                >
                    <ExternalLink className='size-3.5' />
                    {openLabel}
                </a>
            </div>
        );
    }

    return (
        <div className='overflow-hidden rounded-lg border border-border/70 bg-muted/20'>
            <button
                type='button'
                onClick={() => onZoom({ url, isVideo: false })}
                className='block w-full cursor-zoom-in'
            >
                <img
                    src={url}
                    alt={alt}
                    onError={() => setMode('video')}
                    className='max-h-64 w-full object-contain transition-transform hover:scale-[1.01]'
                    loading='lazy'
                />
            </button>
        </div>
    );
};

interface EvidenceListViewerProps {
    evidences: PunishmentEvidenceEntry[];
    emptyMessage?: string;
    canRemoveEvidence?: (evidence: PunishmentEvidenceEntry) => boolean;
    removingEvidenceId?: number | null;
    onRequestRemoveEvidence?: (evidence: PunishmentEvidenceEntry) => void;
}

export const EvidenceListViewer = ({
    evidences,
    emptyMessage,
    canRemoveEvidence,
    removingEvidenceId,
    onRequestRemoveEvidence,
}: EvidenceListViewerProps) => {
    const { t } = useTranslation();
    const actionsById = useActionStore((state) => state.actionsById);

    const [selectedAction, setSelectedAction] = useState<ActionEntry | undefined>(undefined);
    const [zoomedMedia, setZoomedMedia] = useState<{ url: string; isVideo: boolean } | null>(null);

    if (evidences.length === 0) {
        return (
            <div className='rounded-xl border border-dashed border-border/80 bg-muted/15 px-4 py-8 text-center text-xs text-muted-foreground'>
                {emptyMessage ?? t('punishments.evidence.noEvidences')}
            </div>
        );
    }

    return (
        <>
            <div className='space-y-3'>
                {evidences.map((ev) => {
                    const attachedEntries = getEvidenceActionEntries(ev, actionsById);
                    const canRemove = Boolean(onRequestRemoveEvidence && canRemoveEvidence?.(ev));
                    const hasMediaUrl =
                        Boolean(ev.evidenceUrl) &&
                        (ev.type === EvidenceType.IMAGE_URL || ev.type === EvidenceType.S3_OBJECT);
                    const video = isVideoUrl(ev.evidenceUrl) || isVideoUrl(ev.s3Key);

                    return (
                        <Card key={ev.id} className='gap-2.5 overflow-hidden py-3'>
                            <CardContent className='space-y-2.5 px-4 text-xs'>
                                <div className='flex items-center justify-between gap-2'>
                                    <div className='flex items-center gap-2'>
                                        {hasMediaUrl ? (
                                            video ? (
                                                <Film className='size-3.5 text-primary' />
                                            ) : (
                                                <ImageIcon className='size-3.5 text-primary' />
                                            )
                                        ) : (
                                            <FileText className='size-3.5 text-muted-foreground' />
                                        )}
                                        <span className='font-medium'>
                                            {ev.createdBy?.username || t('common.system')}
                                        </span>
                                        <span className='text-[11px] text-muted-foreground'>•</span>
                                        <RelativeTime timestamp={normalizeTimestampMs(ev.createdAt)} />
                                    </div>
                                    <div className='flex items-center gap-1'>
                                        {ev.evidenceUrl && (
                                            <Button
                                                variant='ghost'
                                                size='icon-xs'
                                                render={
                                                    <a
                                                        href={ev.evidenceUrl}
                                                        target='_blank'
                                                        rel='noopener noreferrer'
                                                        title={t('punishments.evidence.imageUrl')}
                                                    >
                                                        <ExternalLink className='size-3.5' />
                                                    </a>
                                                }
                                            />
                                        )}
                                        {canRemove && (
                                            <Button
                                                type='button'
                                                variant='ghost'
                                                size='icon-xs'
                                                disabled={removingEvidenceId === ev.id}
                                                onClick={() => onRequestRemoveEvidence?.(ev)}
                                                className='text-muted-foreground hover:text-destructive'
                                            >
                                                <Trash2 className='size-3.5' />
                                            </Button>
                                        )}
                                    </div>
                                </div>

                                {hasMediaUrl && ev.evidenceUrl && (
                                    <EvidenceMediaPreview
                                        url={ev.evidenceUrl}
                                        s3Key={ev.s3Key}
                                        alt={ev.note || `Evidence #${ev.id}`}
                                        openLabel={t('punishments.evidence.imageUrl')}
                                        onZoom={setZoomedMedia}
                                    />
                                )}

                                {ev.note && (
                                    <p className='rounded-md bg-muted/30 px-2.5 py-2 text-foreground'>{ev.note}</p>
                                )}

                                {attachedEntries.length > 0 && (
                                    <div className='space-y-1.5 pt-1'>
                                        <div className='text-[10px] font-medium tracking-wider text-muted-foreground uppercase'>
                                            {t('punishments.evidence.attachedActions')}
                                        </div>
                                        <div className='space-y-1'>
                                            {attachedEntries.map(({ id, action }) => (
                                                <button
                                                    key={id}
                                                    type='button'
                                                    disabled={!action}
                                                    onClick={() => action && setSelectedAction(action)}
                                                    className='flex w-full flex-col gap-1.5 rounded-md border border-border/60 bg-card/70 px-2.5 py-2 text-left transition-colors hover:border-border hover:bg-accent/40 disabled:cursor-default disabled:opacity-70'
                                                >
                                                    <div className='flex w-full items-center justify-between gap-2'>
                                                        <div className='flex min-w-0 items-center gap-2'>
                                                            <span className='font-mono text-[10px] text-muted-foreground'>
                                                                #{id}
                                                            </span>
                                                            {action ? (
                                                                <ActionBadge action={action} />
                                                            ) : (
                                                                <span className='text-muted-foreground'>
                                                                    Action #{id}
                                                                </span>
                                                            )}
                                                            {action?.actor?.username && (
                                                                <span className='truncate font-medium'>
                                                                    {action.actor.username}
                                                                </span>
                                                            )}
                                                        </div>
                                                        {action && (
                                                            <RelativeTime
                                                                timestamp={normalizeTimestampMs(action.createdAt)}
                                                            />
                                                        )}
                                                    </div>
                                                    {action && <ActionMetadataPreview action={action} />}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    );
                })}
            </div>

            <ActionDetailDialog selectedAction={selectedAction} onClose={() => setSelectedAction(undefined)} />

            {/* Lightbox for zoomed evidence */}
            <Dialog open={Boolean(zoomedMedia)} onOpenChange={(open) => !open && setZoomedMedia(null)}>
                <DialogContent className='max-w-5xl bg-black/95 p-2 sm:max-w-5xl'>
                    <DialogTitle className='sr-only'>{t('punishments.evidence.imageUrl')}</DialogTitle>
                    {zoomedMedia &&
                        (zoomedMedia.isVideo ? (
                            <video
                                src={zoomedMedia.url}
                                controls
                                autoPlay
                                playsInline
                                className='max-h-[85vh] w-full rounded-lg bg-black object-contain'
                            />
                        ) : (
                            <img
                                src={zoomedMedia.url}
                                alt='Evidence preview'
                                className='max-h-[85vh] w-full rounded-lg object-contain'
                            />
                        ))}
                </DialogContent>
            </Dialog>
        </>
    );
};
