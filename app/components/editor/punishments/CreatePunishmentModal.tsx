import { ActionPickerModal } from '@/components/editor/punishments/ActionPickerModal';
import { getPunishmentIcon } from '@/components/editor/punishments/PunishmentTypeBadge';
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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { toast } from '@/components/ui/toast';
import { useDaiana } from '@/hooks/daiana';
import { useTranslation } from '@/i18n/i18n';
import {
    isTemporaryPunishmentType,
    parseDurationToSeconds,
    PUNISHMENT_TYPE_META,
    SELECTABLE_PUNISHMENT_TYPES,
} from '@/lib/punishment';
import { cn } from '@/lib/utils';
import {
    CreatePunishmentRequest,
    CreatePunishmentResponse,
    PunishmentType,
    type PunishmentEntry,
    type PunishmentTemplate,
} from '@/protocol/punishment';
import { useActionStore } from '@/store/action-store';
import { usePunishmentStore } from '@/store/punishment-store';
import { Gavel, Link as LinkIcon, ListChecks, Sparkles, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';

interface CreatePunishmentModalProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    initialTarget?: string;
    initialAttachedActionIds?: number[];
    onCreated?: (punishment: PunishmentEntry) => void;
}

const QUICK_DURATIONS = ['15m', '30m', '1h', '6h', '12h', '1d', '7d', '30d'] as const;
const SUGGESTED_CATEGORIES = ['Cheating', 'Toxicity', 'Spam', 'Griefing', 'Bug Abuse', 'Advertising'] as const;

export const CreatePunishmentModal = ({
    open,
    onOpenChange,
    initialTarget = '',
    initialAttachedActionIds = [],
    onCreated,
}: CreatePunishmentModalProps) => {
    const { t } = useTranslation();
    const { serverApi, isAuthenticated } = useDaiana();
    const templates = usePunishmentStore((state) => state.punishmentTemplates);
    const upsertPunishment = usePunishmentStore((state) => state.upsertPunishment);
    const actionsById = useActionStore((state) => state.actionsById);

    const [target, setTarget] = useState(initialTarget);
    const [type, setType] = useState<PunishmentType>(PunishmentType.TEMP_BAN);
    const [reason, setReason] = useState('');
    const [durationString, setDurationString] = useState('1h');
    const [category, setCategory] = useState('');
    const [silent, setSilent] = useState(false);
    const [initialEvidenceUrl, setInitialEvidenceUrl] = useState('');
    const [attachedActionIds, setAttachedActionIds] = useState<number[]>(initialAttachedActionIds);
    const [selectedTemplateKey, setSelectedTemplateKey] = useState<string | null>(null);
    const [templateScope, setTemplateScope] = useState<'all' | 'matching'>('all');

    const [actionPickerOpen, setActionPickerOpen] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);

    useEffect(() => {
        if (!open) return;
        setErrorMessage(null);
        if (initialTarget) {
            setTarget(initialTarget);
        }
        if (initialAttachedActionIds.length > 0) {
            setAttachedActionIds(initialAttachedActionIds);
        }
    }, [open, initialTarget, initialAttachedActionIds]);

    const isTemporary = isTemporaryPunishmentType(type);

    const visibleTemplates = useMemo(() => {
        if (templateScope === 'matching') {
            return templates.filter((tpl) => tpl.type === type);
        }
        return templates;
    }, [templateScope, templates, type]);

    const applyTemplate = (tpl: PunishmentTemplate) => {
        setSelectedTemplateKey(`${tpl.type}:${tpl.key}`);
        setType(tpl.type);
        setReason(tpl.reason);
        if (tpl.duration && isTemporaryPunishmentType(tpl.type)) {
            setDurationString(tpl.duration);
        }
        if (tpl.type === PunishmentType.WARN) {
            setCategory(tpl.key || tpl.displayName);
        }
    };

    const handleRemoveActionId = (actionId: number) => {
        setAttachedActionIds((prev) => prev.filter((id) => id !== actionId));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!target.trim() || !reason.trim() || !serverApi || !isAuthenticated || submitting) return;

        setSubmitting(true);
        setErrorMessage(null);

        try {
            const durationSeconds = isTemporary ? parseDurationToSeconds(durationString) : undefined;
            const request = CreatePunishmentRequest.create({
                target: target.trim(),
                type,
                reason: reason.trim(),
                durationSeconds,
                silent,
                category: category.trim() || undefined,
                initialEvidenceUrl: initialEvidenceUrl.trim() || undefined,
                attachedActionIds,
            });

            const response = await serverApi.sendRequest(request, CreatePunishmentRequest, CreatePunishmentResponse);
            if (!response.success) {
                setErrorMessage(response.errorMessage || 'Failed to apply sanction');
                return;
            }

            if (response.punishment) {
                upsertPunishment(response.punishment);
                onCreated?.(response.punishment);
            }

            toast.add({
                type: 'success',
                title: t('punishments.modal.createTitle'),
                description: `${target.trim()} — ${reason.trim()}`,
            });

            setReason('');
            setCategory('');
            setInitialEvidenceUrl('');
            setAttachedActionIds([]);
            setSelectedTemplateKey(null);
            onOpenChange(false);
        } catch (err) {
            console.error('Failed to create punishment:', err);
            setErrorMessage(err instanceof Error ? err.message : 'Failed to apply sanction');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <>
            <Dialog open={open} onOpenChange={onOpenChange}>
                <DialogContent className='flex max-h-[90vh] max-w-2xl flex-col gap-0 overflow-hidden p-0 sm:max-w-2xl'>
                    <form onSubmit={handleSubmit} className='flex max-h-[90vh] flex-col'>
                        <DialogHeader className='border-b border-border/70 px-5 py-4'>
                            <div className='flex items-center gap-2.5'>
                                <div className='flex size-8 items-center justify-center rounded-lg bg-rose-500/10 text-rose-600 dark:text-rose-400'>
                                    <Gavel className='size-4' />
                                </div>
                                <div>
                                    <DialogTitle>{t('punishments.modal.createTitle')}</DialogTitle>
                                    <DialogDescription className='text-xs'>
                                        {t('punishments.subtitle')}
                                    </DialogDescription>
                                </div>
                            </div>
                        </DialogHeader>

                        <div className='flex-1 space-y-4 overflow-y-auto px-5 py-4 text-xs'>
                            {errorMessage && (
                                <Alert variant='destructive'>
                                    <AlertDescription className='text-xs'>{errorMessage}</AlertDescription>
                                </Alert>
                            )}

                            {/* Target Input */}
                            <div className='space-y-1.5'>
                                <Label htmlFor='punishment-target' className='text-xs'>
                                    {t('punishments.modal.targetLabel')} <span className='text-rose-500'>*</span>
                                </Label>
                                <Input
                                    id='punishment-target'
                                    value={target}
                                    onChange={(e) => setTarget(e.target.value)}
                                    placeholder='Steve, 192.168.1.1, UUID...'
                                    required
                                    className='h-8 text-xs'
                                />
                            </div>

                            {/* Server Punishment Templates (0x1E) */}
                            {templates.length > 0 && (
                                <div className='space-y-2 rounded-lg border border-border/70 bg-muted/20 p-3'>
                                    <div className='flex flex-wrap items-center justify-between gap-2'>
                                        <div className='flex items-center gap-1.5'>
                                            <Sparkles className='size-3.5 text-amber-500' />
                                            <span className='font-medium text-foreground'>
                                                {t('punishments.modal.templatesLabel')}
                                            </span>
                                            <Badge variant='secondary' className='h-4 px-1.5 font-mono text-[10px]'>
                                                {visibleTemplates.length}
                                            </Badge>
                                        </div>
                                        <div className='flex items-center gap-1'>
                                            <Button
                                                type='button'
                                                size='xs'
                                                variant={templateScope === 'all' ? 'default' : 'outline'}
                                                onClick={() => setTemplateScope('all')}
                                                className='h-6 text-[11px]'
                                            >
                                                {t('punishments.modal.allTemplates')}
                                            </Button>
                                            <Button
                                                type='button'
                                                size='xs'
                                                variant={templateScope === 'matching' ? 'default' : 'outline'}
                                                onClick={() => setTemplateScope('matching')}
                                                className='h-6 text-[11px]'
                                            >
                                                {t('punishments.modal.matchingTemplates')}
                                            </Button>
                                        </div>
                                    </div>
                                    <p className='text-[11px] text-muted-foreground'>
                                        {t('punishments.modal.templatesHint')}
                                    </p>
                                    <div className='flex max-h-36 flex-wrap gap-1.5 overflow-y-auto pt-0.5'>
                                        {visibleTemplates.map((tpl) => {
                                            const tplId = `${tpl.type}:${tpl.key}`;
                                            const isSelected = selectedTemplateKey === tplId;
                                            const meta = PUNISHMENT_TYPE_META[tpl.type];
                                            return (
                                                <button
                                                    key={tplId}
                                                    type='button'
                                                    onClick={() => applyTemplate(tpl)}
                                                    className={cn(
                                                        'inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-left text-[11px] transition-colors',
                                                        isSelected
                                                            ? 'border-primary bg-primary/10 font-medium text-foreground'
                                                            : 'border-border/70 bg-card hover:border-border hover:bg-accent/50'
                                                    )}
                                                    title={`${tpl.reason}${tpl.duration ? ` (${tpl.duration})` : ''}`}
                                                >
                                                    <span className={cn('size-1.5 rounded-full', meta?.dotClass)} />
                                                    <span>{tpl.displayName || tpl.key}</span>
                                                    {tpl.duration && (
                                                        <span className='font-mono text-[10px] text-muted-foreground'>
                                                            {tpl.duration}
                                                        </span>
                                                    )}
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}

                            {/* Sanction Type Selector */}
                            <div className='space-y-1.5'>
                                <Label className='text-xs'>{t('punishments.modal.typeLabel')}</Label>
                                <div className='grid grid-cols-2 gap-1.5 sm:grid-cols-4'>
                                    {SELECTABLE_PUNISHMENT_TYPES.map((tType) => {
                                        const meta = PUNISHMENT_TYPE_META[tType];
                                        const isSelected = type === tType;
                                        return (
                                            <button
                                                key={tType}
                                                type='button'
                                                onClick={() => {
                                                    setType(tType);
                                                    setSelectedTemplateKey(null);
                                                }}
                                                className={cn(
                                                    'flex items-center gap-1.5 rounded-lg border px-2.5 py-2 text-left text-xs transition-colors',
                                                    isSelected
                                                        ? 'border-primary bg-primary/10 font-medium text-foreground ring-1 ring-primary/30'
                                                        : 'border-border/70 bg-card/60 text-muted-foreground hover:border-border hover:bg-accent/40 hover:text-foreground'
                                                )}
                                            >
                                                {getPunishmentIcon(tType, 'size-3.5 shrink-0')}
                                                <span className='truncate'>
                                                    {t(`punishments.types.${meta.key}` as const)}
                                                </span>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* Duration (only for temporary types) */}
                            {isTemporary && (
                                <div className='space-y-1.5'>
                                    <Label htmlFor='punishment-duration' className='text-xs'>
                                        {t('punishments.modal.durationLabel')}
                                    </Label>
                                    <Input
                                        id='punishment-duration'
                                        value={durationString}
                                        onChange={(e) => setDurationString(e.target.value)}
                                        placeholder='1h, 7d, 30d...'
                                        className='h-8 font-mono text-xs'
                                    />
                                    <div className='flex flex-wrap gap-1 pt-0.5'>
                                        {QUICK_DURATIONS.map((preset) => (
                                            <Button
                                                key={preset}
                                                type='button'
                                                size='xs'
                                                variant={durationString === preset ? 'default' : 'outline'}
                                                onClick={() => setDurationString(preset)}
                                                className='h-6 font-mono text-[11px]'
                                            >
                                                {preset}
                                            </Button>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Reason */}
                            <div className='space-y-1.5'>
                                <Label htmlFor='punishment-reason' className='text-xs'>
                                    {t('punishments.modal.reasonLabel')} <span className='text-rose-500'>*</span>
                                </Label>
                                <Textarea
                                    id='punishment-reason'
                                    value={reason}
                                    onChange={(e) => setReason(e.target.value)}
                                    rows={2}
                                    required
                                    className='min-h-16 text-xs'
                                />
                            </div>

                            {/* Category + Quick Categories */}
                            <div className='space-y-1.5'>
                                <Label htmlFor='punishment-category' className='text-xs'>
                                    {t('punishments.modal.categoryLabel')}
                                </Label>
                                <Input
                                    id='punishment-category'
                                    value={category}
                                    onChange={(e) => setCategory(e.target.value)}
                                    placeholder='Cheating, Toxicity, Spam...'
                                    className='h-8 text-xs'
                                />
                                <div className='flex flex-wrap gap-1 pt-0.5'>
                                    {SUGGESTED_CATEGORIES.map((cat) => (
                                        <Button
                                            key={cat}
                                            type='button'
                                            size='xs'
                                            variant={category === cat ? 'default' : 'outline'}
                                            onClick={() => setCategory(cat)}
                                            className='h-6 text-[11px]'
                                        >
                                            {cat}
                                        </Button>
                                    ))}
                                </div>
                            </div>

                            {/* Initial Evidence URL */}
                            <div className='space-y-1.5'>
                                <Label htmlFor='punishment-evidence-url' className='flex items-center gap-1.5 text-xs'>
                                    <LinkIcon className='size-3.5 text-muted-foreground' />
                                    {t('punishments.modal.initialEvidenceUrlLabel')}
                                </Label>
                                <Input
                                    id='punishment-evidence-url'
                                    type='url'
                                    value={initialEvidenceUrl}
                                    onChange={(e) => setInitialEvidenceUrl(e.target.value)}
                                    placeholder='https://...'
                                    className='h-8 text-xs'
                                />
                            </div>

                            {/* Attached Audit Actions */}
                            <div className='space-y-2 rounded-lg border border-border/70 bg-muted/15 p-3'>
                                <div className='flex items-center justify-between gap-2'>
                                    <Label className='flex items-center gap-1.5 text-xs'>
                                        <ListChecks className='size-3.5 text-muted-foreground' />
                                        {t('punishments.modal.attachedActionsLabel')}
                                    </Label>
                                    <Button
                                        type='button'
                                        size='xs'
                                        variant='outline'
                                        onClick={() => setActionPickerOpen(true)}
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
                                                        onClick={() => handleRemoveActionId(actionId)}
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

                            {/* Silent Switch */}
                            <div className='flex items-center justify-between rounded-lg border border-border/70 bg-muted/20 px-3 py-2'>
                                <Label
                                    htmlFor='punishment-silent-switch'
                                    className='cursor-pointer text-xs text-muted-foreground select-none'
                                >
                                    {t('punishments.modal.silentLabel')}
                                </Label>
                                <Switch
                                    id='punishment-silent-switch'
                                    checked={silent}
                                    onCheckedChange={(checked) => setSilent(Boolean(checked))}
                                />
                            </div>
                        </div>

                        <DialogFooter className='m-0 border-t border-border/70 bg-muted/40 px-5 py-3'>
                            <Button
                                type='button'
                                variant='outline'
                                size='sm'
                                onClick={() => onOpenChange(false)}
                                disabled={submitting}
                            >
                                {t('punishments.modal.cancel')}
                            </Button>
                            <Button
                                type='submit'
                                size='sm'
                                variant='destructive'
                                disabled={submitting || !isAuthenticated || !target.trim() || !reason.trim()}
                                className='gap-1.5'
                            >
                                <Gavel className='size-3.5' />
                                {submitting ? t('punishments.modal.submitting') : t('punishments.modal.submit')}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            <ActionPickerModal
                open={actionPickerOpen}
                onOpenChange={setActionPickerOpen}
                initialSelectedIds={attachedActionIds}
                initialActorFilter={target}
                onConfirm={setAttachedActionIds}
            />
        </>
    );
};
