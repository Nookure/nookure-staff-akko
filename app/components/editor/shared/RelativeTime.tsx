import * as React from 'react';
import { useTranslation } from '@/i18n/i18n';
import { cn } from '@/lib/utils';
import { useSettings } from '@/store/settings-store';

interface RelativeTimeProps {
    timestamp: number;
    className?: string;
}

function formatRelative(timestampMs: number, locale: string): string {
    const now = Date.now();
    const diffSeconds = Math.round((timestampMs - now) / 1000);
    const absSeconds = Math.abs(diffSeconds);

    const rtf = new Intl.RelativeTimeFormat(locale === 'es' ? 'es' : 'en', { numeric: 'auto' });

    if (absSeconds < 60) {
        return rtf.format(diffSeconds, 'second');
    }
    const diffMinutes = Math.round(diffSeconds / 60);
    if (Math.abs(diffMinutes) < 60) {
        return rtf.format(diffMinutes, 'minute');
    }
    const diffHours = Math.round(diffMinutes / 60);
    if (Math.abs(diffHours) < 24) {
        return rtf.format(diffHours, 'hour');
    }
    const diffDays = Math.round(diffHours / 24);
    return rtf.format(diffDays, 'day');
}

export function RelativeTime({ timestamp, className }: RelativeTimeProps) {
    const { locale } = useTranslation();
    const { hour12 } = useSettings();
    const [, setTick] = React.useState(0);

    React.useEffect(() => {
        const interval = setInterval(() => setTick((t) => t + 1), 30_000);
        return () => clearInterval(interval);
    }, []);

    if (!timestamp || timestamp <= 0) {
        return <span className={cn('text-xs text-muted-foreground', className)}>—</span>;
    }

    const date = new Date(timestamp);
    const fullDate = new Intl.DateTimeFormat(locale === 'es' ? 'es-ES' : 'en-US', {
        dateStyle: 'medium',
        timeStyle: 'medium',
        hour12,
    }).format(date);

    return (
        <time
            dateTime={date.toISOString()}
            title={fullDate}
            className={cn('text-xs whitespace-nowrap text-muted-foreground tabular-nums', className)}
        >
            {formatRelative(timestamp, locale)}
        </time>
    );
}
