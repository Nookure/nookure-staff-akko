import { DateRangePicker, type DateTimeRange } from '@/components/editor/shared/DateRangePicker';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useTranslation } from '@/i18n/i18n';
import { Download, RefreshCw, Server } from 'lucide-react';

export type StatisticsRangePreset = '24h' | '7d' | '30d' | '90d' | 'all' | 'custom';

export interface ResolvedStatisticsWindow {
    fromTimestamp?: number;
    toTimestamp?: number;
    fromDate?: string;
    toDate?: string;
    durationHours: number;
}

function toLocalIsoDate(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

export function resolveStatisticsWindow(
    preset: StatisticsRangePreset,
    customRange: DateTimeRange
): ResolvedStatisticsWindow {
    const now = new Date();
    const nowMs = now.getTime();

    if (preset === 'custom' && (customRange.from || customRange.to)) {
        const fromMs = customRange.from ? customRange.from.getTime() : undefined;
        const toMs = customRange.to ? customRange.to.getTime() : nowMs;
        const durationHours = fromMs ? Math.max(1, (toMs - fromMs) / (1000 * 60 * 60)) : 24 * 30;
        return {
            fromTimestamp: fromMs,
            toTimestamp: toMs,
            fromDate: customRange.from ? toLocalIsoDate(customRange.from) : undefined,
            toDate: toLocalIsoDate(new Date(toMs)),
            durationHours,
        };
    }

    if (preset === 'all') {
        return {
            fromTimestamp: undefined,
            toTimestamp: nowMs,
            fromDate: undefined,
            toDate: toLocalIsoDate(now),
            durationHours: 24 * 365,
        };
    }

    const daysMap: Record<'24h' | '7d' | '30d' | '90d', number> = {
        '24h': 1,
        '7d': 7,
        '30d': 30,
        '90d': 90,
    };

    const effectivePreset = preset === 'custom' ? '7d' : preset;
    const days = daysMap[effectivePreset];
    const fromMs = nowMs - days * 24 * 60 * 60 * 1000;
    const fromDateObj = new Date(now);
    fromDateObj.setDate(fromDateObj.getDate() - Math.max(0, days - 1));

    return {
        fromTimestamp: fromMs,
        toTimestamp: nowMs,
        fromDate: toLocalIsoDate(fromDateObj),
        toDate: toLocalIsoDate(now),
        durationHours: days * 24,
    };
}

interface StatisticsFilterBarProps {
    preset: StatisticsRangePreset;
    onPresetChange: (preset: StatisticsRangePreset) => void;
    customRange: DateTimeRange;
    onCustomRangeChange: (range: DateTimeRange) => void;
    showAllOption?: boolean;
    availableServers?: string[];
    selectedServer?: string;
    onServerChange?: (server: string) => void;
    loading?: boolean;
    onRefresh?: () => void;
    onExportCsv?: () => void;
    onExportJson?: () => void;
}

export function StatisticsFilterBar({
    preset,
    onPresetChange,
    customRange,
    onCustomRangeChange,
    showAllOption = false,
    availableServers,
    selectedServer = '',
    onServerChange,
    loading = false,
    onRefresh,
    onExportCsv,
    onExportJson,
}: StatisticsFilterBarProps) {
    const { t } = useTranslation();

    const handleCustomChange = (next: DateTimeRange) => {
        onCustomRangeChange(next);
        if (next.from || next.to) {
            onPresetChange('custom');
        } else if (preset === 'custom') {
            onPresetChange('7d');
        }
    };

    const handlePresetSelect = (next: string) => {
        const nextPreset = next as StatisticsRangePreset;
        onPresetChange(nextPreset);
        if (nextPreset !== 'custom') {
            onCustomRangeChange({});
        }
    };

    return (
        <div className='flex flex-wrap items-center gap-2'>
            <Tabs value={preset === 'custom' ? '' : preset} onValueChange={handlePresetSelect}>
                <TabsList className='h-8'>
                    <TabsTrigger value='24h' className='px-2.5 text-xs'>
                        {t('statistics.ranges.24h')}
                    </TabsTrigger>
                    <TabsTrigger value='7d' className='px-2.5 text-xs'>
                        {t('statistics.ranges.7d')}
                    </TabsTrigger>
                    <TabsTrigger value='30d' className='px-2.5 text-xs'>
                        {t('statistics.ranges.30d')}
                    </TabsTrigger>
                    <TabsTrigger value='90d' className='px-2.5 text-xs'>
                        {t('statistics.ranges.90d')}
                    </TabsTrigger>
                    {showAllOption && (
                        <TabsTrigger value='all' className='px-2.5 text-xs'>
                            {t('statistics.ranges.all')}
                        </TabsTrigger>
                    )}
                </TabsList>
            </Tabs>

            <DateRangePicker
                value={customRange}
                onChange={handleCustomChange}
                placeholder={t('statistics.ranges.custom')}
            />

            {availableServers && onServerChange && (
                <DropdownMenu>
                    <DropdownMenuTrigger
                        render={
                            <Button
                                type='button'
                                variant='outline'
                                size='xs'
                                className='h-8 gap-1.5 text-xs font-normal'
                            />
                        }
                    >
                        <Server className='size-3.5 text-muted-foreground' />
                        <span className='max-w-36 truncate'>
                            {selectedServer ? selectedServer : t('statistics.proxyGlobal')}
                        </span>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align='end' className='min-w-44'>
                        <DropdownMenuItem onClick={() => onServerChange('')}>
                            {t('statistics.proxyGlobal')}
                        </DropdownMenuItem>
                        {availableServers.map((srv) => (
                            <DropdownMenuItem key={srv} onClick={() => onServerChange(srv)}>
                                {srv}
                            </DropdownMenuItem>
                        ))}
                    </DropdownMenuContent>
                </DropdownMenu>
            )}

            <div className='ml-auto flex items-center gap-1.5'>
                {onRefresh && (
                    <Button
                        type='button'
                        variant='outline'
                        size='xs'
                        className='h-8 gap-1.5 text-xs'
                        onClick={onRefresh}
                        disabled={loading}
                    >
                        <RefreshCw className={loading ? 'size-3.5 animate-spin' : 'size-3.5'} />
                        <span className='hidden sm:inline'>{t('statistics.refresh')}</span>
                    </Button>
                )}

                {(onExportCsv || onExportJson) && (
                    <DropdownMenu>
                        <DropdownMenuTrigger
                            render={
                                <Button type='button' variant='outline' size='xs' className='h-8 gap-1.5 text-xs' />
                            }
                        >
                            <Download className='size-3.5' />
                            <span className='hidden sm:inline'>{t('statistics.export')}</span>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align='end'>
                            {onExportCsv && (
                                <DropdownMenuItem onClick={onExportCsv}>{t('statistics.exportCsv')}</DropdownMenuItem>
                            )}
                            {onExportJson && (
                                <DropdownMenuItem onClick={onExportJson}>{t('statistics.exportJson')}</DropdownMenuItem>
                            )}
                        </DropdownMenuContent>
                    </DropdownMenu>
                )}
            </div>
        </div>
    );
}
