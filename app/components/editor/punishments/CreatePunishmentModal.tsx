import { ActionPickerModal } from '@/components/editor/punishments/ActionPickerModal';
import { getPunishmentIcon, PunishmentTypeBadge } from '@/components/editor/punishments/PunishmentTypeBadge';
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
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
import { Check, Clock, Gavel, ListChecks, SlidersHorizontal, Sparkles, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';

interface CreatePunishmentModalProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    initialTarget?: string;
    initialAttachedActionIds?: number[];
    onCreated?: (punishment: PunishmentEntry) => void;
}

const EMPTY_ACTION_IDS: number[] = [];

type ModalMode = 'templates' | 'custom';
type TemplateTypeGroup = 'ban' | 'mute' | 'ipban' | 'ipmute' | 'warn' | 'kick';

const TEMPLATE_GROUPS: Array<{
    id: TemplateTypeGroup;
    iconType: PunishmentType;
    types: PunishmentType[];
    labelKey: 'ban' | 'mute' | 'ipBan' | 'ipMute' | 'warn' | 'kick';
}> = [
    { id: 'ban', iconType: PunishmentType.BAN, types: [PunishmentType.BAN, PunishmentType.TEMP_BAN], labelKey: 'ban' },
    {
        id: 'mute',
        iconType: PunishmentType.MUTE,
        types: [PunishmentType.MUTE, PunishmentType.TEMP_MUTE],
        labelKey: 'mute',
    },
    { id: 'warn', iconType: PunishmentType.WARN, types: [PunishmentType.WARN], labelKey: 'warn' },
    { id: 'kick', iconType: PunishmentType.KICK, types: [PunishmentType.KICK], labelKey: 'kick' },
    { id: 'ipban', iconType: PunishmentType.IP_BAN, types: [PunishmentType.IP_BAN], labelKey: 'ipBan' },
    { id: 'ipmute', iconType: PunishmentType.IP_MUTE, types: [PunishmentType.IP_MUTE], labelKey: 'ipMute' },
];

const QUICK_DURATIONS = ['15m', '30m', '1h', '6h', '12h', '1d', '7d', '30d'] as const;
const SUGGESTED_CATEGORIES = ['Cheating', 'Toxicity', 'Spam', 'Griefing', 'Bug Abuse', 'Advertising'] as const;

export const CreatePunishmentModal = ({
    open,
    onOpenChange,
    initialTarget = '',
    initialAttachedActionIds = EMPTY_ACTION_IDS,
    onCreated,
}: CreatePunishmentModalProps) => {
    const { t } = useTranslation();
    const { serverApi, isAuthenticated } = useDaiana();
    const templates = usePunishmentStore((state) => state.punishmentTemplates);
    const upsertPunishment = usePunishmentStore((state) => state.upsertPunishment);
    const actionsById = useActionStore((state) => state.actionsById);

    const [mode, setMode] = useState<ModalMode>('templates');
    const [activeGroup, setActiveGroup] = useState<TemplateTypeGroup>('ban');

    const [target, setTarget] = useState(initialTarget);
    const [type, setType] = useState<PunishmentType>(PunishmentType.TEMP_BAN);
    const [reason, setReason] = useState('');
    const [durationString, setDurationString] = useState('1h');
    const [category, setCategory] = useState('');
    const [silent, setSilent] = useState(false);
    const [attachedActionIds, setAttachedActionIds] = useState<number[]>(initialAttachedActionIds);
    const [selectedTemplateKey, setSelectedTemplateKey] = useState<string | null>(null);

    const [actionPickerOpen, setActionPickerOpen] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const wasOpenRef = useRef(false);

    const templatesByGroup = useMemo(() => {
        const grouped: Record<TemplateTypeGroup, PunishmentTemplate[]> = {
            ban: [],
            mute: [],
            ipban: [],
            ipmute: [],
            warn: [],
            kick: [],
        };
        for (const tpl of templates) {
            const group = TEMPLATE_GROUPS.find((g) => g.types.includes(tpl.type));
            if (group) {
                grouped[group.id].push(tpl);
            }
        }
        return grouped;
    }, [templates]);

    useEffect(() => {
        const justOpened = open && !wasOpenRef.current;
        wasOpenRef.current = open;
        if (!justOpened) return;

        setErrorMessage(null);
        setSelectedTemplateKey(null);
        setMode(templates.length > 0 ? 'templates' : 'custom');
        const firstGroupWithTemplates = TEMPLATE_GROUPS.find((g) => templatesByGroup[g.id].length > 0);
        if (firstGroupWithTemplates) {
            setActiveGroup(firstGroupWithTemplates.id);
        }
        if (initialTarget) {
            setTarget(initialTarget);
        }
        setAttachedActionIds(initialAttachedActionIds);
    }, [open, initialTarget, initialAttachedActionIds, templates.length, templatesByGroup]);

    const isTemporary = isTemporaryPunishmentType(type);
    const groupTemplates = templatesByGroup[activeGroup];

    const applyTemplate = (tpl: PunishmentTemplate) => {
        setSelectedTemplateKey(`${tpl.type}:${tpl.key}`);
        setType(tpl.type);
        setReason(tpl.reason);
        if (tpl.duration && isTemporaryPunishmentType(tpl.type)) {
            setDurationString(tpl.duration);
        } else {
            setDurationString('');
        }
        if (tpl.type === PunishmentType.WARN) {
            setCategory(tpl.key || tpl.displayName);
        } else {
            setCategory('');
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

                            {/* Target Input (shared across both tabs) */}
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

                            {/* Two Main Tabs: Templates vs Custom */}
                            <Tabs value={mode} onValueChange={(v) => setMode(v as ModalMode)}>
                                <TabsList className='grid w-full grid-cols-2'>
                                    <TabsTrigger value='templates' className='gap-1.5 text-xs'>
                                        <Sparkles className='size-3.5 text-amber-500' />
                                        {t('punishments.modal.templatesTab')}
                                        {templates.length > 0 && (
                                            <Badge
                                                variant='secondary'
                                                className='ml-0.5 h-4 px-1.5 font-mono text-[10px]'
                                            >
                                                {templates.length}
                                            </Badge>
                                        )}
                                    </TabsTrigger>
                                    <TabsTrigger value='custom' className='gap-1.5 text-xs'>
                                        <SlidersHorizontal className='size-3.5' />
                                        {t('punishments.modal.customTab')}
                                    </TabsTrigger>
                                </TabsList>

                                {/* TAB 1: Templates grouped by sanction type */}
                                <TabsContent value='templates' className='mt-3 space-y-3'>
                                    {/* Type Group Selector */}
                                    <div className='grid grid-cols-2 gap-1.5 sm:grid-cols-3'>
                                        {TEMPLATE_GROUPS.map((group) => {
                                            const count = templatesByGroup[group.id].length;
                                            const isSelected = activeGroup === group.id;
                                            return (
                                                <button
                                                    key={group.id}
                                                    type='button'
                                                    onClick={() => setActiveGroup(group.id)}
                                                    className={cn(
                                                        'flex items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-left text-xs transition-colors',
                                                        isSelected
                                                            ? 'border-primary bg-primary/10 font-medium text-foreground ring-1 ring-primary/30'
                                                            : 'border-border/70 bg-card/60 text-muted-foreground hover:border-border hover:bg-accent/40 hover:text-foreground'
                                                    )}
                                                >
                                                    <span className='flex min-w-0 items-center gap-1.5'>
                                                        {getPunishmentIcon(group.iconType, 'size-3.5 shrink-0')}
                                                        <span className='truncate'>
                                                            {t(`punishments.templateGroups.${group.labelKey}` as const)}
                                                        </span>
                                                    </span>
                                                    <Badge
                                                        variant='secondary'
                                                        className='h-4 px-1.5 font-mono text-[10px]'
                                                    >
                                                        {count}
                                                    </Badge>
                                                </button>
                                            );
                                        })}
                                    </div>

                                    {/* Templates for the selected type group */}
                                    {groupTemplates.length === 0 ? (
                                        <div className='rounded-lg border border-dashed border-border/80 bg-muted/15 py-8 text-center text-xs text-muted-foreground'>
                                            {t('punishments.modal.noTemplatesForType')}
                                        </div>
                                    ) : (
                                        <div className='grid grid-cols-1 gap-2 sm:grid-cols-2'>
                                            {groupTemplates.map((tpl) => {
                                                const tplId = `${tpl.type}:${tpl.key}`;
                                                const isSelected = selectedTemplateKey === tplId;
                                                return (
                                                    <button
                                                        key={tplId}
                                                        type='button'
                                                        onClick={() => applyTemplate(tpl)}
                                                        className={cn(
                                                            'flex flex-col gap-1.5 rounded-lg border p-3 text-left transition-colors',
                                                            isSelected
                                                                ? 'border-primary bg-primary/10 ring-1 ring-primary/30'
                                                                : 'border-border/70 bg-card/60 hover:border-border hover:bg-accent/40'
                                                        )}
                                                    >
                                                        <div className='flex items-start justify-between gap-2'>
                                                            <span className='font-semibold text-foreground'>
                                                                {tpl.displayName || tpl.key}
                                                            </span>
                                                            {isSelected && (
                                                                <Check className='size-4 shrink-0 text-primary' />
                                                            )}
                                                        </div>
                                                        <p className='line-clamp-2 text-[11px] text-muted-foreground'>
                                                            {tpl.reason}
                                                        </p>
                                                        <div className='mt-auto flex flex-wrap items-center gap-1.5 pt-1'>
                                                            <PunishmentTypeBadge
                                                                type={tpl.type}
                                                                className='h-5 text-[10px]'
                                                            />
                                                            {tpl.duration && (
                                                                <Badge
                                                                    variant='outline'
                                                                    className='h-5 gap-1 font-mono text-[10px]'
                                                                >
                                                                    <Clock className='size-2.5' />
                                                                    {tpl.duration}
                                                                </Badge>
                                                            )}
                                                        </div>
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    )}
                                </TabsContent>

                                {/* TAB 2: Custom Sanction Form */}
                                <TabsContent value='custom' className='mt-3 space-y-4'>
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
                                            {t('punishments.modal.reasonLabel')}{' '}
                                            <span className='text-rose-500'>*</span>
                                        </Label>
                                        <Textarea
                                            id='punishment-reason'
                                            value={reason}
                                            onChange={(e) => {
                                                setReason(e.target.value);
                                                setSelectedTemplateKey(null);
                                            }}
                                            rows={2}
                                            required={mode === 'custom'}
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
                                </TabsContent>
                            </Tabs>

                            {/* Shared Optional Evidence & Silent Options */}
                            <div className='space-y-3 border-t border-border/60 pt-3'>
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
