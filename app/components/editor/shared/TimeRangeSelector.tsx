import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useTranslation } from '@/i18n/i18n';

export type StatsTimeRange = 'today' | 'yesterday' | '7d' | '30d';

interface TimeRangeSelectorProps {
    value: StatsTimeRange;
    onChange: (value: StatsTimeRange) => void;
    className?: string;
}

export function TimeRangeSelector({ value, onChange, className }: TimeRangeSelectorProps) {
    const { t } = useTranslation();

    return (
        <Tabs value={value} onValueChange={(nextValue) => onChange(nextValue as StatsTimeRange)} className={className}>
            <TabsList className='h-8'>
                <TabsTrigger value='today' className='px-2.5 text-xs'>
                    {t('dashboard.ranges.today')}
                </TabsTrigger>
                <TabsTrigger value='yesterday' className='px-2.5 text-xs'>
                    {t('dashboard.ranges.yesterday')}
                </TabsTrigger>
                <TabsTrigger value='7d' className='px-2.5 text-xs'>
                    {t('dashboard.ranges.last7Days')}
                </TabsTrigger>
                <TabsTrigger value='30d' className='px-2.5 text-xs'>
                    {t('dashboard.ranges.last30Days')}
                </TabsTrigger>
            </TabsList>
        </Tabs>
    );
}
