import { DateRangePicker } from '@/components/editor/shared/DateRangePicker';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { useTranslation } from '@/i18n/i18n';
import { countAdvancedChatFilters, hasActiveChatFilters, type ChatFilterState } from '@/lib/chat';
import { cn } from '@/lib/utils';
import { PauseCircle, RefreshCw, RotateCcw, Search, SlidersHorizontal, X } from 'lucide-react';
import { useId, useState } from 'react';

interface ChatFilterBarProps {
    draftFilters: ChatFilterState;
    appliedFilters: ChatFilterState;
    pausedLiveCount: number;
    loading: boolean;
    onDraftChange: (updater: (prev: ChatFilterState) => ChatFilterState) => void;
    onApply: () => void;
    onReset: () => void;
    onRefresh: () => void;
}

export function ChatFilterBar({
    draftFilters,
    appliedFilters,
    pausedLiveCount,
    loading,
    onDraftChange,
    onApply,
    onReset,
    onRefresh,
}: ChatFilterBarProps) {
    const { t } = useTranslation();
    const [showAdvanced, setShowAdvanced] = useState(false);
    const akkoSwitchId = useId();

    const advancedCount = countAdvancedChatFilters(draftFilters);
    const hasDraftOrApplied = hasActiveChatFilters(draftFilters) || hasActiveChatFilters(appliedFilters);
    const filtersActive = hasActiveChatFilters(appliedFilters);

    const handleSubmit = (event: React.FormEvent) => {
        event.preventDefault();
        onApply();
    };

    return (
        <div className='flex flex-col gap-2.5'>
            <form onSubmit={handleSubmit} className='flex flex-wrap items-center gap-2'>
                <div className='relative min-w-52 flex-1'>
                    <Search className='pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground' />
                    <Input
                        value={draftFilters.searchQuery}
                        onChange={(e) => onDraftChange((prev) => ({ ...prev, searchQuery: e.target.value }))}
                        placeholder={t('chat.searchPlaceholder')}
                        className='h-8 pr-8 pl-8 text-xs'
                    />
                    {draftFilters.searchQuery && (
                        <Button
                            type='button'
                            variant='ghost'
                            size='icon-xs'
                            onClick={() => {
                                onDraftChange((prev) => ({ ...prev, searchQuery: '' }));
                            }}
                            className='absolute top-1/2 right-1 -translate-y-1/2 text-muted-foreground'
                            title={t('chat.clearFilters')}
                        >
                            <X className='size-3' />
                        </Button>
                    )}
                </div>

                <Button type='submit' size='xs' variant='secondary' className='h-8 px-3'>
                    <Search className='size-3.5' />
                    <span>{t('chat.search')}</span>
                </Button>

                <Button
                    type='button'
                    size='xs'
                    variant={showAdvanced || advancedCount > 0 ? 'secondary' : 'outline'}
                    onClick={() => setShowAdvanced((prev) => !prev)}
                    className='h-8 gap-1.5 px-2.5'
                >
                    <SlidersHorizontal className='size-3.5' />
                    <span className='hidden sm:inline'>{t('chat.filters')}</span>
                    {advancedCount > 0 && (
                        <Badge variant='default' className='h-4 min-w-4 px-1 text-[10px] tabular-nums'>
                            {advancedCount}
                        </Badge>
                    )}
                </Button>

                <div className='flex items-center gap-2 rounded-lg border border-border/80 bg-background px-2.5 py-1'>
                    <Switch
                        id={akkoSwitchId}
                        checked={draftFilters.fromAkkoOnly}
                        onCheckedChange={(checked) => {
                            onDraftChange((prev) => ({ ...prev, fromAkkoOnly: checked }));
                        }}
                    />
                    <Label htmlFor={akkoSwitchId} className='cursor-pointer text-xs font-normal whitespace-nowrap'>
                        {t('chat.fromAkkoOnly')}
                    </Label>
                </div>

                {hasDraftOrApplied && (
                    <Button type='button' size='xs' variant='ghost' onClick={onReset} className='h-8 gap-1 px-2.5'>
                        <RotateCcw className='size-3.5' />
                        <span className='hidden sm:inline'>{t('chat.clearFilters')}</span>
                    </Button>
                )}

                <Button
                    type='button'
                    size='icon-xs'
                    variant='outline'
                    onClick={onRefresh}
                    disabled={loading}
                    className='h-8 w-8'
                    title={t('chat.refresh')}
                >
                    <RefreshCw className={cn('size-3.5', loading && 'animate-spin')} />
                </Button>
            </form>

            {showAdvanced && (
                <div className='grid grid-cols-1 gap-2 rounded-lg border border-border/70 bg-muted/25 p-2.5 md:grid-cols-3'>
                    <Input
                        value={draftFilters.sender}
                        onChange={(e) => onDraftChange((prev) => ({ ...prev, sender: e.target.value }))}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                                e.preventDefault();
                                onApply();
                            }
                        }}
                        placeholder={t('chat.senderPlaceholder')}
                        className='h-8 bg-background text-xs'
                    />
                    <Input
                        value={draftFilters.serverName}
                        onChange={(e) => onDraftChange((prev) => ({ ...prev, serverName: e.target.value }))}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                                e.preventDefault();
                                onApply();
                            }
                        }}
                        placeholder={t('chat.serverPlaceholder')}
                        className='h-8 bg-background text-xs'
                    />
                    <DateRangePicker
                        value={draftFilters.dateRange}
                        onChange={(dateRange) => onDraftChange((prev) => ({ ...prev, dateRange }))}
                        className='w-full'
                    />
                </div>
            )}

            {filtersActive && (
                <Alert className='flex flex-wrap items-center justify-between gap-2 border-amber-500/30 bg-amber-500/10 py-2 text-amber-800 dark:text-amber-300'>
                    <div className='flex items-center gap-2 text-xs'>
                        <PauseCircle className='size-4 shrink-0' />
                        <AlertDescription className='text-xs text-inherit'>
                            <span className='font-medium'>{t('chat.livePausedTitle')}.</span>{' '}
                            {pausedLiveCount > 0
                                ? t('chat.livePausedWithCount', { count: pausedLiveCount })
                                : t('chat.livePausedDesc')}
                        </AlertDescription>
                    </div>
                    <Button
                        type='button'
                        size='xs'
                        variant='outline'
                        onClick={onReset}
                        className='h-7 border-amber-500/40 bg-background/80 text-xs'
                    >
                        {t('chat.resumeLive')}
                    </Button>
                </Alert>
            )}
        </div>
    );
}
