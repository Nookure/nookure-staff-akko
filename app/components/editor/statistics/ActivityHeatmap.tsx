import * as React from 'react';
import { Flame } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty';
import { Skeleton } from '@/components/ui/skeleton';
import { useTranslation } from '@/i18n/i18n';
import type { HeatmapCell } from '@/protocol/statistics';

interface ActivityHeatmapProps {
    cells: HeatmapCell[];
    timezone: string;
    loading?: boolean;
}

const DAYS = [1, 2, 3, 4, 5, 6, 7] as const;
const HOURS = Array.from({ length: 24 }, (_, i) => i);

function getIntensityClass(ratio: number): string {
    if (ratio <= 0) return 'bg-muted/40';
    if (ratio < 0.2) return 'bg-primary/15';
    if (ratio < 0.4) return 'bg-primary/30';
    if (ratio < 0.6) return 'bg-primary/50';
    if (ratio < 0.8) return 'bg-primary/75';
    return 'bg-primary';
}

export function ActivityHeatmap({ cells, timezone, loading = false }: ActivityHeatmapProps) {
    const { t } = useTranslation();

    const { cellMap, maxAvg } = React.useMemo(() => {
        const map = new Map<string, HeatmapCell>();
        let max = 0;
        for (const c of cells) {
            map.set(`${c.dayOfWeek}-${c.hour}`, c);
            if (c.averageOnline > max) max = c.averageOnline;
        }
        return { cellMap: map, maxAvg: max };
    }, [cells]);

    const dayLabel = (dow: number): string => {
        const map: Record<number, string> = {
            1: t('statistics.activity.daysShort.1'),
            2: t('statistics.activity.daysShort.2'),
            3: t('statistics.activity.daysShort.3'),
            4: t('statistics.activity.daysShort.4'),
            5: t('statistics.activity.daysShort.5'),
            6: t('statistics.activity.daysShort.6'),
            7: t('statistics.activity.daysShort.7'),
        };
        return map[dow] ?? String(dow);
    };

    return (
        <Card className='h-full'>
            <CardHeader>
                <CardTitle>{t('statistics.activity.heatmapTitle')}</CardTitle>
                <CardDescription>{t('statistics.activity.heatmapDesc', { tz: timezone })}</CardDescription>
            </CardHeader>
            <CardContent>
                {loading ? (
                    <Skeleton className='h-56 w-full rounded-lg' />
                ) : cells.length === 0 ? (
                    <Empty className='h-56 border'>
                        <EmptyHeader>
                            <EmptyMedia variant='icon'>
                                <Flame />
                            </EmptyMedia>
                            <EmptyTitle>{t('statistics.activity.noDataTitle')}</EmptyTitle>
                            <EmptyDescription>{t('statistics.activity.heatmapNoData')}</EmptyDescription>
                        </EmptyHeader>
                    </Empty>
                ) : (
                    <div className='flex flex-col gap-3'>
                        <div className='overflow-x-auto pb-1'>
                            <div className='min-w-[540px]'>
                                <div className='mb-1.5 grid grid-cols-[44px_repeat(24,minmax(0,1fr))] gap-1 text-center text-[10px] text-muted-foreground tabular-nums'>
                                    <span />
                                    {HOURS.map((h) => (
                                        <span key={h}>{h % 3 === 0 ? String(h).padStart(2, '0') : ''}</span>
                                    ))}
                                </div>
                                <div className='flex flex-col gap-1'>
                                    {DAYS.map((dow) => (
                                        <div
                                            key={dow}
                                            className='grid grid-cols-[44px_repeat(24,minmax(0,1fr))] items-center gap-1'
                                        >
                                            <span className='pr-1.5 text-right text-[11px] font-medium text-muted-foreground'>
                                                {dayLabel(dow)}
                                            </span>
                                            {HOURS.map((hour) => {
                                                const cell = cellMap.get(`${dow}-${hour}`);
                                                const ratio =
                                                    cell && maxAvg > 0 ? cell.averageOnline / maxAvg : 0;
                                                const title = cell
                                                    ? t('statistics.activity.heatmapTooltip', {
                                                          day: dayLabel(dow),
                                                          hour: String(hour).padStart(2, '0'),
                                                          avg: cell.averageOnline.toFixed(1),
                                                          peak: cell.peakOnline,
                                                          samples: cell.sampleCount,
                                                      })
                                                    : `${dayLabel(dow)} ${String(hour).padStart(2, '0')}:00 — 0`;
                                                return (
                                                    <div
                                                        key={hour}
                                                        title={title}
                                                        className={`h-6 rounded-[4px] border border-border/30 transition-transform hover:scale-110 hover:ring-1 hover:ring-foreground/40 ${getIntensityClass(ratio)}`}
                                                    />
                                                );
                                            })}
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>

                        <div className='flex items-center justify-end gap-1.5 text-[11px] text-muted-foreground'>
                            <span>{t('statistics.activity.heatmapLow')}</span>
                            <span className='size-3 rounded-[3px] border border-border/30 bg-muted/40' />
                            <span className='size-3 rounded-[3px] border border-border/30 bg-primary/15' />
                            <span className='size-3 rounded-[3px] border border-border/30 bg-primary/30' />
                            <span className='size-3 rounded-[3px] border border-border/30 bg-primary/50' />
                            <span className='size-3 rounded-[3px] border border-border/30 bg-primary/75' />
                            <span className='size-3 rounded-[3px] border border-border/30 bg-primary' />
                            <span>{t('statistics.activity.heatmapHigh')}</span>
                        </div>
                    </div>
                )}
            </CardContent>
        </Card>
    );
}
