import { ActionPickerModal } from '@/components/editor/punishments/ActionPickerModal';
import { Alert, AlertDescription } from '@/components/ui/alert';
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
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { toast } from '@/components/ui/toast';
import { useDaiana } from '@/hooks/daiana';
import { useTranslation } from '@/i18n/i18n';
import { isImageFile, isVideoFile, resolveMediaMimeType, uploadFileDirectlyToS3 } from '@/lib/punishment';
import {
    EvidenceConfirmUploadRequest,
    EvidenceConfirmUploadResponse,
    EvidencePresignedUploadRequest,
    EvidencePresignedUploadResponse,
    EvidenceType,
    type PunishmentEntry,
    type PunishmentEvidenceEntry,
} from '@/protocol/punishment';
import { useActionStore } from '@/store/action-store';
import { usePunishmentStore } from '@/store/punishment-store';
import { Activity, FileUp, Image as ImageIcon, ListChecks, Upload, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

interface AddEvidenceModalProps {
    punishment: PunishmentEntry | null;
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onAdded?: (evidence: PunishmentEvidenceEntry) => void;
}

export const AddEvidenceModal = ({ punishment, open, onOpenChange, onAdded }: AddEvidenceModalProps) => {
    const { t } = useTranslation();
    const { serverApi, isAuthenticated } = useDaiana();
    const addEvidenceToPunishment = usePunishmentStore((state) => state.addEvidenceToPunishment);
    const actionsById = useActionStore((state) => state.actionsById);

    const [mode, setMode] = useState<'photo' | 'action'>('photo');
    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);
    const [note, setNote] = useState('');
    const [attachedActionIds, setAttachedActionIds] = useState<number[]>([]);
    const [actionPickerOpen, setActionPickerOpen] = useState(false);

    const [isDragOver, setIsDragOver] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(0);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement | null>(null);

    useEffect(() => {
        if (!selectedFile) {
            setPreviewUrl(null);
            return;
        }
        if (isImageFile(selectedFile) || isVideoFile(selectedFile)) {
            const url = URL.createObjectURL(selectedFile);
            setPreviewUrl(url);
            return () => URL.revokeObjectURL(url);
        }
        setPreviewUrl(null);
    }, [selectedFile]);

    useEffect(() => {
        if (!open) {
            setErrorMessage(null);
            setUploadProgress(0);
        }
    }, [open]);

    if (!punishment) return null;

    const targetUsername = punishment.target?.username || '';

    const resetForm = () => {
        setSelectedFile(null);
        setNote('');
        setAttachedActionIds([]);
        setUploadProgress(0);
        setErrorMessage(null);
    };

    const handleFileSelect = (file: File) => {
        setSelectedFile(file);
        setErrorMessage(null);
    };

    const handleS3UploadSubmit = async () => {
        if (!selectedFile || !serverApi || !isAuthenticated || uploading) return;

        setUploading(true);
        setUploadProgress(0);
        setErrorMessage(null);

        try {
            const contentType = resolveMediaMimeType(selectedFile);

            // 1. Request presigned S3 upload URL
            const presignedReq = EvidencePresignedUploadRequest.create({
                punishmentId: punishment.id,
                contentType,
                contentLength: selectedFile.size,
            });
            const presignedRes = await serverApi.sendRequest(
                presignedReq,
                EvidencePresignedUploadRequest,
                EvidencePresignedUploadResponse
            );

            if (!presignedRes.success || !presignedRes.uploadUrl || !presignedRes.objectKey) {
                throw new Error(presignedRes.errorMessage || 'Failed to obtain presigned upload URL');
            }

            // 2. Upload binary directly to S3/R2
            await uploadFileDirectlyToS3(presignedRes.uploadUrl, selectedFile, setUploadProgress, contentType);

            // 3. Confirm upload with backend
            const confirmReq = EvidenceConfirmUploadRequest.create({
                punishmentId: punishment.id,
                objectKey: presignedRes.objectKey,
                type: EvidenceType.S3_OBJECT,
                note: note.trim() || undefined,
                attachedActionIds,
            });
            const confirmRes = await serverApi.sendRequest(
                confirmReq,
                EvidenceConfirmUploadRequest,
                EvidenceConfirmUploadResponse
            );

            if (!confirmRes.success) {
                throw new Error(confirmRes.errorMessage || 'Failed to confirm evidence upload');
            }

            if (confirmRes.evidence) {
                addEvidenceToPunishment(punishment.id, confirmRes.evidence);
                onAdded?.(confirmRes.evidence);
            }

            toast.add({
                type: 'success',
                title: t('punishments.evidence.uploadTitle'),
                description: `#${punishment.id}`,
            });

            resetForm();
            onOpenChange(false);
        } catch (err) {
            console.error('S3 evidence upload failed:', err);
            setErrorMessage(err instanceof Error ? err.message : 'Error uploading evidence');
            setUploadProgress(0);
        } finally {
            setUploading(false);
        }
    };

    const handleActionEvidenceSubmit = async () => {
        if (attachedActionIds.length === 0 || !serverApi || !isAuthenticated || uploading) return;

        setUploading(true);
        setErrorMessage(null);

        try {
            const confirmReq = EvidenceConfirmUploadRequest.create({
                punishmentId: punishment.id,
                objectKey: '',
                type: EvidenceType.ACTION_LOGS,
                note: note.trim() || undefined,
                attachedActionIds,
            });
            const confirmRes = await serverApi.sendRequest(
                confirmReq,
                EvidenceConfirmUploadRequest,
                EvidenceConfirmUploadResponse
            );

            if (!confirmRes.success) {
                throw new Error(confirmRes.errorMessage || 'Failed to attach actions as evidence');
            }

            if (confirmRes.evidence) {
                addEvidenceToPunishment(punishment.id, confirmRes.evidence);
                onAdded?.(confirmRes.evidence);
            }

            toast.add({
                type: 'success',
                title: t('punishments.evidence.saveActionEvidence'),
                description: `#${punishment.id}`,
            });

            resetForm();
            onOpenChange(false);
        } catch (err) {
            console.error('Action evidence save failed:', err);
            setErrorMessage(err instanceof Error ? err.message : 'Error saving action evidence');
        } finally {
            setUploading(false);
        }
    };

    return (
        <>
            <Dialog open={open} onOpenChange={(next) => !uploading && onOpenChange(next)}>
                <DialogContent className='flex max-h-[88vh] max-w-xl flex-col gap-0 overflow-hidden p-0 sm:max-w-xl'>
                    <DialogHeader className='border-b border-border/70 px-5 py-4'>
                        <DialogTitle className='flex items-center gap-2'>
                            <Upload className='size-4 text-primary' />
                            {t('punishments.evidence.uploadTitle')} — #{punishment.id}
                        </DialogTitle>
                        <DialogDescription className='text-xs'>
                            {t('punishments.evidence.uploadDesc')}
                        </DialogDescription>
                    </DialogHeader>

                    <div className='flex-1 space-y-4 overflow-y-auto px-5 py-4 text-xs'>
                        {errorMessage && (
                            <Alert variant='destructive'>
                                <AlertDescription className='text-xs'>{errorMessage}</AlertDescription>
                            </Alert>
                        )}

                        <Tabs value={mode} onValueChange={(v) => setMode(v as 'photo' | 'action')}>
                            <TabsList className='grid w-full grid-cols-2'>
                                <TabsTrigger value='photo' className='gap-1.5 text-xs'>
                                    <ImageIcon className='size-3.5' />
                                    {t('punishments.evidence.optionPhoto')}
                                </TabsTrigger>
                                <TabsTrigger value='action' className='gap-1.5 text-xs'>
                                    <Activity className='size-3.5' />
                                    {t('punishments.evidence.optionAction')}
                                </TabsTrigger>
                            </TabsList>

                            {/* Mode 1: Direct S3 Photo/Video Upload */}
                            <TabsContent value='photo' className='mt-4 space-y-3'>
                                <input
                                    ref={fileInputRef}
                                    type='file'
                                    accept='image/*,video/*'
                                    className='hidden'
                                    onChange={(e) => {
                                        const file = e.target.files?.[0];
                                        if (file) handleFileSelect(file);
                                    }}
                                />

                                <div
                                    onClick={() => !uploading && fileInputRef.current?.click()}
                                    onDragOver={(e) => {
                                        e.preventDefault();
                                        setIsDragOver(true);
                                    }}
                                    onDragLeave={() => setIsDragOver(false)}
                                    onDrop={(e) => {
                                        e.preventDefault();
                                        setIsDragOver(false);
                                        const file = e.dataTransfer.files?.[0];
                                        if (file) handleFileSelect(file);
                                    }}
                                    className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-5 text-center transition-colors ${
                                        isDragOver
                                            ? 'border-primary bg-primary/10'
                                            : 'border-border/80 bg-muted/20 hover:border-primary/60 hover:bg-muted/35'
                                    }`}
                                >
                                    {selectedFile ? (
                                        <div className='w-full space-y-2'>
                                            {previewUrl && isImageFile(selectedFile) && (
                                                <img
                                                    src={previewUrl}
                                                    alt={selectedFile.name}
                                                    className='mx-auto max-h-44 rounded-lg border object-contain'
                                                />
                                            )}
                                            {previewUrl && isVideoFile(selectedFile) && (
                                                <video
                                                    src={previewUrl}
                                                    controls
                                                    playsInline
                                                    preload='metadata'
                                                    onClick={(e) => e.stopPropagation()}
                                                    className='mx-auto max-h-48 w-full rounded-lg border bg-black object-contain'
                                                />
                                            )}
                                            <div className='flex items-center justify-center gap-2'>
                                                <span className='max-w-64 truncate font-medium text-foreground'>
                                                    {selectedFile.name}
                                                </span>
                                                <span className='text-muted-foreground'>
                                                    ({(selectedFile.size / 1024 / 1024).toFixed(2)} MB)
                                                </span>
                                                <Button
                                                    type='button'
                                                    size='icon-xs'
                                                    variant='ghost'
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        setSelectedFile(null);
                                                    }}
                                                >
                                                    <X className='size-3.5' />
                                                </Button>
                                            </div>
                                        </div>
                                    ) : (
                                        <>
                                            <FileUp className='mb-2 size-7 text-muted-foreground' />
                                            <p className='font-medium text-foreground'>
                                                {isDragOver
                                                    ? t('punishments.dropFilesHere')
                                                    : t('punishments.dragDropNotice')}
                                            </p>
                                            <p className='mt-0.5 text-[11px] text-muted-foreground'>
                                                {t('punishments.evidence.optionPhotoDesc')}
                                            </p>
                                        </>
                                    )}
                                </div>

                                {uploading && (
                                    <div className='space-y-1'>
                                        <div className='flex items-center justify-between text-[11px] text-muted-foreground'>
                                            <span>{t('punishments.evidence.uploading')}</span>
                                            <span className='font-mono tabular-nums'>{uploadProgress}%</span>
                                        </div>
                                        <Progress value={uploadProgress} />
                                    </div>
                                )}
                            </TabsContent>

                            {/* Mode 2: Action Logs Evidence */}
                            <TabsContent value='action' className='mt-4 space-y-2'>
                                <p className='text-muted-foreground'>{t('punishments.evidence.optionActionDesc')}</p>
                            </TabsContent>
                        </Tabs>

                        {/* Attached Actions Picker (optional in photo mode, required in action mode) */}
                        <div className='space-y-2 rounded-lg border border-border/70 bg-muted/15 p-3'>
                            <div className='flex items-center justify-between gap-2'>
                                <Label className='flex items-center gap-1.5 text-xs'>
                                    <ListChecks className='size-3.5 text-muted-foreground' />
                                    {t('punishments.evidence.attachedActions')}
                                </Label>
                                <Button
                                    type='button'
                                    size='xs'
                                    variant='outline'
                                    onClick={() => setActionPickerOpen(true)}
                                    disabled={uploading}
                                >
                                    {t('punishments.evidence.selectActionsButton')}
                                </Button>
                            </div>
                            {attachedActionIds.length > 0 && (
                                <div className='flex flex-wrap gap-1.5'>
                                    {attachedActionIds.map((actionId) => {
                                        const cached = actionsById[actionId];
                                        return (
                                            <Badge
                                                key={actionId}
                                                variant='secondary'
                                                className='gap-1 pr-1 font-mono text-[11px]'
                                            >
                                                <span>
                                                    #{actionId}
                                                    {cached?.actionTypeId ? ` (${cached.actionTypeId})` : ''}
                                                </span>
                                                <button
                                                    type='button'
                                                    onClick={() =>
                                                        setAttachedActionIds((prev) =>
                                                            prev.filter((id) => id !== actionId)
                                                        )
                                                    }
                                                    className='rounded p-0.5 hover:bg-muted-foreground/20'
                                                >
                                                    <X className='size-3' />
                                                </button>
                                            </Badge>
                                        );
                                    })}
                                </div>
                            )}
                        </div>

                        {/* Evidence Note */}
                        <div className='space-y-1.5'>
                            <Label htmlFor='evidence-note-input' className='text-xs'>
                                {t('punishments.evidence.textNote')}
                            </Label>
                            <Textarea
                                id='evidence-note-input'
                                value={note}
                                onChange={(e) => setNote(e.target.value)}
                                placeholder={t('punishments.evidence.notePlaceholder')}
                                rows={2}
                                disabled={uploading}
                                className='min-h-16 text-xs'
                            />
                        </div>
                    </div>

                    <DialogFooter className='m-0 border-t border-border/70 bg-muted/40 px-5 py-3'>
                        <Button
                            type='button'
                            variant='outline'
                            size='sm'
                            onClick={() => onOpenChange(false)}
                            disabled={uploading}
                        >
                            {t('punishments.modal.cancel')}
                        </Button>
                        {mode === 'photo' ? (
                            <Button
                                type='button'
                                size='sm'
                                onClick={handleS3UploadSubmit}
                                disabled={!selectedFile || uploading || !isAuthenticated}
                                className='gap-1.5'
                            >
                                <Upload className='size-3.5' />
                                {uploading
                                    ? t('punishments.evidence.uploading')
                                    : t('punishments.evidence.uploadButton')}
                            </Button>
                        ) : (
                            <Button
                                type='button'
                                size='sm'
                                onClick={handleActionEvidenceSubmit}
                                disabled={attachedActionIds.length === 0 || uploading || !isAuthenticated}
                                className='gap-1.5'
                            >
                                <ListChecks className='size-3.5' />
                                {uploading
                                    ? t('punishments.evidence.savingEvidence')
                                    : t('punishments.evidence.saveActionEvidence')}
                            </Button>
                        )}
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            <ActionPickerModal
                open={actionPickerOpen}
                onOpenChange={setActionPickerOpen}
                initialSelectedIds={attachedActionIds}
                initialActorFilter={targetUsername}
                onConfirm={setAttachedActionIds}
            />
        </>
    );
};
