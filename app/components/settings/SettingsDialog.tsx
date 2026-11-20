import * as React from 'react';
import { Clock, Monitor, Moon, Palette, Sun } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Separator } from '@/components/ui/separator';
import { useTranslation, type Locale } from '@/i18n/i18n';
import { cn } from '@/lib/utils';
import { useSettings, type TimeFormat } from '@/store/settings-store';
import { useTheme, type Theme } from '@/store/theme-store';

type SettingsSectionId = 'formatting' | 'appearance';

interface SettingsSectionItem {
    id: SettingsSectionId;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
}

interface SettingsDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    initialSection?: SettingsSectionId;
}

/**
 * Application settings modal with a category sidebar for extensible preferences.
 */
export function SettingsDialog({ open, onOpenChange, initialSection = 'formatting' }: SettingsDialogProps) {
    const { t, locale, setLocale } = useTranslation();
    const { timeFormat, setTimeFormat } = useSettings();
    const { theme, setTheme } = useTheme();
    const [activeSection, setActiveSection] = React.useState<SettingsSectionId>(initialSection);

    React.useEffect(() => {
        if (open) {
            setActiveSection(initialSection);
        }
    }, [initialSection, open]);

    const sections: SettingsSectionItem[] = React.useMemo(
        () => [
            {
                id: 'formatting',
                label: t('settings.sections.formatting'),
                icon: Clock,
            },
            {
                id: 'appearance',
                label: t('settings.sections.appearance'),
                icon: Palette,
            },
        ],
        [t]
    );

    const livePreview = React.useMemo(() => {
        const now = new Date();
        return new Intl.DateTimeFormat(locale === 'es' ? 'es-ES' : 'en-US', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hour12: timeFormat === '12h',
        }).format(now);
    }, [locale, timeFormat]);

    const timeFormatOptions: { value: TimeFormat; label: string; example: string }[] = [
        {
            value: '24h',
            label: t('settings.formatting.format24h'),
            example: t('settings.formatting.format24hExample'),
        },
        {
            value: '12h',
            label: t('settings.formatting.format12h'),
            example: t('settings.formatting.format12hExample'),
        },
    ];

    const themeOptions: { value: Theme; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
        { value: 'light', label: t('settings.appearance.themeLight'), icon: Sun },
        { value: 'dark', label: t('settings.appearance.themeDark'), icon: Moon },
        { value: 'system', label: t('settings.appearance.themeSystem'), icon: Monitor },
    ];

    const localeOptions: { value: Locale; label: string }[] = [
        { value: 'es', label: 'Español' },
        { value: 'en', label: 'English' },
    ];

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className='flex h-[460px] max-h-[85vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-2xl md:flex-row'>
                <aside
                    aria-label={t('settings.title')}
                    className='flex shrink-0 flex-col border-b bg-muted/30 p-3 md:w-52 md:border-r md:border-b-0'
                >
                    <DialogHeader className='px-2 pb-3'>
                        <DialogTitle className='text-sm font-semibold'>{t('settings.title')}</DialogTitle>
                        <DialogDescription className='text-xs'>{t('settings.description')}</DialogDescription>
                    </DialogHeader>

                    <nav className='flex flex-row gap-1 overflow-x-auto md:flex-col'>
                        {sections.map((section) => {
                            const Icon = section.icon;
                            const isActive = activeSection === section.id;
                            return (
                                <button
                                    key={section.id}
                                    type='button'
                                    onClick={() => setActiveSection(section.id)}
                                    className={cn(
                                        'flex items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-medium whitespace-nowrap transition-colors',
                                        isActive
                                            ? 'bg-accent text-accent-foreground'
                                            : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                                    )}
                                >
                                    <Icon className='size-4 shrink-0' />
                                    <span>{section.label}</span>
                                </button>
                            );
                        })}
                    </nav>
                </aside>

                <div className='flex min-h-0 flex-1 flex-col overflow-y-auto p-5'>
                    {activeSection === 'formatting' && (
                        <div className='flex flex-col gap-5'>
                            <div>
                                <h3 className='text-sm font-semibold'>{t('settings.formatting.title')}</h3>
                                <p className='mt-0.5 text-xs text-muted-foreground'>
                                    {t('settings.formatting.description')}
                                </p>
                            </div>

                            <Separator />

                            <div className='flex flex-col gap-3'>
                                <div>
                                    <div className='text-xs font-medium'>
                                        {t('settings.formatting.timeFormatLabel')}
                                    </div>
                                    <div className='text-xs text-muted-foreground'>
                                        {t('settings.formatting.timeFormatDesc')}
                                    </div>
                                </div>

                                <div className='grid grid-cols-1 gap-2 sm:grid-cols-2'>
                                    {timeFormatOptions.map((option) => {
                                        const selected = timeFormat === option.value;
                                        return (
                                            <button
                                                key={option.value}
                                                type='button'
                                                role='radio'
                                                aria-checked={selected}
                                                onClick={() => setTimeFormat(option.value)}
                                                className={cn(
                                                    'flex flex-col items-start gap-1 rounded-lg border p-3 text-left transition-colors',
                                                    selected
                                                        ? 'border-primary bg-primary/5 ring-1 ring-primary'
                                                        : 'border-border hover:bg-muted/50'
                                                )}
                                            >
                                                <span className='text-xs font-medium'>{option.label}</span>
                                                <span className='text-xs text-muted-foreground tabular-nums'>
                                                    {option.example}
                                                </span>
                                            </button>
                                        );
                                    })}
                                </div>

                                <div className='flex items-center justify-between rounded-lg border bg-muted/20 px-3 py-2 text-xs'>
                                    <span className='text-muted-foreground'>
                                        {t('settings.formatting.previewLabel')}
                                    </span>
                                    <span className='font-medium tabular-nums'>{livePreview}</span>
                                </div>
                            </div>
                        </div>
                    )}

                    {activeSection === 'appearance' && (
                        <div className='flex flex-col gap-5'>
                            <div>
                                <h3 className='text-sm font-semibold'>{t('settings.appearance.title')}</h3>
                                <p className='mt-0.5 text-xs text-muted-foreground'>
                                    {t('settings.appearance.description')}
                                </p>
                            </div>

                            <Separator />

                            <div className='flex flex-col gap-3'>
                                <div>
                                    <div className='text-xs font-medium'>{t('settings.appearance.themeLabel')}</div>
                                    <div className='text-xs text-muted-foreground'>
                                        {t('settings.appearance.themeDesc')}
                                    </div>
                                </div>

                                <div className='grid grid-cols-3 gap-2'>
                                    {themeOptions.map((option) => {
                                        const Icon = option.icon;
                                        const selected = theme === option.value;
                                        return (
                                            <button
                                                key={option.value}
                                                type='button'
                                                role='radio'
                                                aria-checked={selected}
                                                onClick={() => setTheme(option.value)}
                                                className={cn(
                                                    'flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors',
                                                    selected
                                                        ? 'border-primary bg-primary/5 ring-1 ring-primary'
                                                        : 'border-border hover:bg-muted/50'
                                                )}
                                            >
                                                <Icon className='size-3.5 shrink-0' />
                                                <span>{option.label}</span>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            <Separator />

                            <div className='flex flex-col gap-3'>
                                <div>
                                    <div className='text-xs font-medium'>{t('settings.appearance.languageLabel')}</div>
                                    <div className='text-xs text-muted-foreground'>
                                        {t('settings.appearance.languageDesc')}
                                    </div>
                                </div>

                                <div className='grid grid-cols-2 gap-2'>
                                    {localeOptions.map((option) => {
                                        const selected = locale === option.value;
                                        return (
                                            <button
                                                key={option.value}
                                                type='button'
                                                role='radio'
                                                aria-checked={selected}
                                                onClick={() => setLocale(option.value)}
                                                className={cn(
                                                    'flex items-center justify-center rounded-lg border px-3 py-2 text-xs font-medium transition-colors',
                                                    selected
                                                        ? 'border-primary bg-primary/5 ring-1 ring-primary'
                                                        : 'border-border hover:bg-muted/50'
                                                )}
                                            >
                                                {option.label}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </DialogContent>
        </Dialog>
    );
}
