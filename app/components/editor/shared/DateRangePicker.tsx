import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useTranslation } from '@/i18n/i18n';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { enUS as dateFnsEnUS, es as dateFnsEs } from 'date-fns/locale';
import { Calendar as CalendarIcon, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { DateRange } from 'react-day-picker';
import { enUS as rdpEnUS, es as rdpEs } from 'react-day-picker/locale';

export interface DateTimeRange {
    from?: Date;
    to?: Date;
}

interface DateRangePickerProps {
    value: DateTimeRange;
    onChange: (range: DateTimeRange) => void;
    placeholder?: string;
    fromLabel?: string;
    toLabel?: string;
    clearLabel?: string;
    className?: string;
    align?: 'start' | 'center' | 'end';
}

function pad2(n: number): string {
    return String(n).padStart(2, '0');
}

function formatTimeValue(date?: Date, fallback = '00:00'): string {
    if (!date) return fallback;
    return `${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
}

function applyTime(date: Date, timeStr: string, endOfMinute = false): Date {
    const [hRaw, mRaw] = timeStr.split(':');
    const hours = Number(hRaw);
    const minutes = Number(mRaw);
    const next = new Date(date);
    if (!Number.isNaN(hours) && !Number.isNaN(minutes)) {
        next.setHours(hours, minutes, endOfMinute ? 59 : 0, endOfMinute ? 999 : 0);
    }
    return next;
}

export const DateRangePicker = ({
    value,
    onChange,
    placeholder,
    fromLabel,
    toLabel,
    clearLabel,
    className,
    align = 'start',
}: DateRangePickerProps) => {
    const { locale, t } = useTranslation();
    const [timeZone, setTimeZone] = useState<string | undefined>(undefined);
    const [fromTime, setFromTime] = useState(() => formatTimeValue(value.from, '00:00'));
    const [toTime, setToTime] = useState(() => formatTimeValue(value.to, '23:59'));

    useEffect(() => {
        setTimeZone(Intl.DateTimeFormat().resolvedOptions().timeZone);
    }, []);

    useEffect(() => {
        if (!value.from) setFromTime('00:00');
        if (!value.to) setToTime('23:59');
    }, [value.from, value.to]);

    const dateFnsLocale = locale === 'es' ? dateFnsEs : dateFnsEnUS;
    const rdpLocale = locale === 'es' ? rdpEs : rdpEnUS;

    const resolvedFromLabel = fromLabel ?? t('actions.fromDate');
    const resolvedToLabel = toLabel ?? t('actions.toDate');
    const resolvedPlaceholder = placeholder ?? `${resolvedFromLabel} – ${resolvedToLabel}`;
    const resolvedClearLabel = clearLabel ?? t('playersPage.resetFilters');

    const handleCalendarSelect = (range: DateRange | undefined) => {
        if (!range) {
            onChange({});
            return;
        }
        const nextFrom = range.from ? applyTime(range.from, fromTime, false) : undefined;
        const nextTo = range.to ? applyTime(range.to, toTime, true) : undefined;
        onChange({ from: nextFrom, to: nextTo });
    };

    const handleFromTimeChange = (nextTime: string) => {
        setFromTime(nextTime);
        if (value.from) {
            onChange({ ...value, from: applyTime(value.from, nextTime, false) });
        }
    };

    const handleToTimeChange = (nextTime: string) => {
        setToTime(nextTime);
        if (value.to) {
            onChange({ ...value, to: applyTime(value.to, nextTime, true) });
        }
    };

    const hasValue = Boolean(value.from || value.to);

    const displayLabel = (() => {
        if (value.from && value.to) {
            return `${format(value.from, 'dd MMM yyyy HH:mm', { locale: dateFnsLocale })} – ${format(value.to, 'dd MMM yyyy HH:mm', { locale: dateFnsLocale })}`;
        }
        if (value.from) {
            return `${resolvedFromLabel}: ${format(value.from, 'dd MMM yyyy HH:mm', { locale: dateFnsLocale })}`;
        }
        if (value.to) {
            return `${resolvedToLabel}: ${format(value.to, 'dd MMM yyyy HH:mm', { locale: dateFnsLocale })}`;
        }
        return null;
    })();

    return (
        <div className={cn('inline-flex items-center gap-1', className)}>
            <Popover>
                <PopoverTrigger
                    render={
                        <Button
                            type='button'
                            variant='outline'
                            size='xs'
                            data-empty={!hasValue}
                            className='h-8 justify-start gap-1.5 text-left text-xs font-normal data-[empty=true]:text-muted-foreground'
                        />
                    }
                >
                    <CalendarIcon className='size-3.5 shrink-0' />
                    <span className='truncate'>{displayLabel ?? resolvedPlaceholder}</span>
                </PopoverTrigger>
                <PopoverContent align={align} className='w-auto p-0'>
                    <Calendar
                        mode='range'
                        numberOfMonths={2}
                        selected={{ from: value.from, to: value.to }}
                        onSelect={handleCalendarSelect}
                        locale={rdpLocale}
                        timeZone={timeZone}
                        captionLayout='dropdown'
                    />
                    <div className='flex flex-wrap items-center justify-between gap-2 border-t border-border/60 bg-muted/20 px-3 py-2'>
                        <div className='flex items-center gap-2'>
                            <div className='flex items-center gap-1.5'>
                                <Label className='text-[11px] text-muted-foreground'>{resolvedFromLabel}</Label>
                                <Input
                                    type='time'
                                    value={fromTime}
                                    onChange={(e) => handleFromTimeChange(e.target.value)}
                                    disabled={!value.from}
                                    className='h-7 w-24 px-2 text-xs tabular-nums'
                                />
                            </div>
                            <div className='flex items-center gap-1.5'>
                                <Label className='text-[11px] text-muted-foreground'>{resolvedToLabel}</Label>
                                <Input
                                    type='time'
                                    value={toTime}
                                    onChange={(e) => handleToTimeChange(e.target.value)}
                                    disabled={!value.to}
                                    className='h-7 w-24 px-2 text-xs tabular-nums'
                                />
                            </div>
                        </div>

                        {hasValue && (
                            <Button
                                type='button'
                                variant='ghost'
                                size='xs'
                                onClick={() => onChange({})}
                                className='h-7 gap-1 text-xs text-muted-foreground'
                            >
                                <X className='size-3' />
                                {resolvedClearLabel}
                            </Button>
                        )}
                    </div>
                </PopoverContent>
            </Popover>

            {hasValue && (
                <Button
                    type='button'
                    variant='ghost'
                    size='icon-xs'
                    onClick={() => onChange({})}
                    className='h-8 w-8 text-muted-foreground hover:text-foreground'
                    title={resolvedClearLabel}
                >
                    <X className='size-3.5' />
                </Button>
            )}
        </div>
    );
};
