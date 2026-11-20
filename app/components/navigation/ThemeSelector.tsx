import { useEffect, useState } from 'react';
import { IconCheck, IconDeviceDesktop, IconMoon, IconSun } from '@tabler/icons-react';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useTranslation } from '@/i18n/i18n';
import { cn } from '@/lib/utils';
import { useTheme } from '@/store/theme-store';

export interface ThemeSelectorProps {
    variant?: 'button' | 'dropdown';
    className?: string;
}

export const ThemeSelector = ({ variant = 'dropdown', className }: ThemeSelectorProps) => {
    const { theme, resolvedTheme, systemTheme, setTheme, toggleTheme } = useTheme();
    const { t } = useTranslation();
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);
    }, []);

    const activeResolved = mounted ? resolvedTheme : 'light';
    const ActiveIcon = activeResolved === 'dark' ? IconMoon : IconSun;
    const systemCurrentLabel = systemTheme === 'dark' ? t('common.themeDark') : t('common.themeLight');

    if (variant === 'button') {
        return (
            <Button
                variant='ghost'
                size='sm'
                onClick={toggleTheme}
                className={cn(
                    'h-8 gap-1.5 px-2 text-xs font-medium text-muted-foreground hover:text-foreground',
                    className
                )}
                title={t('common.theme')}
                aria-label={t('common.theme')}
            >
                <ActiveIcon className='size-4' />
                <span className='sr-only'>{t('common.theme')}</span>
            </Button>
        );
    }

    return (
        <DropdownMenu>
            <DropdownMenuTrigger>
                <Button
                    variant='ghost'
                    size='sm'
                    className={cn(
                        'h-8 gap-1.5 px-2 text-xs font-medium text-muted-foreground hover:text-foreground',
                        className
                    )}
                    title={t('common.theme')}
                    aria-label={t('common.theme')}
                >
                    <ActiveIcon className='size-4' />
                    <span className='sr-only'>{t('common.theme')}</span>
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align='end' className='w-44'>
                <DropdownMenuItem
                    onClick={() => setTheme('light')}
                    className='flex cursor-pointer items-center justify-between text-xs'
                >
                    <span className='flex items-center gap-2'>
                        <IconSun className='size-3.5' />
                        <span>{t('common.themeLight')}</span>
                    </span>
                    {theme === 'light' && <IconCheck className='size-3.5 text-primary' />}
                </DropdownMenuItem>
                <DropdownMenuItem
                    onClick={() => setTheme('dark')}
                    className='flex cursor-pointer items-center justify-between text-xs'
                >
                    <span className='flex items-center gap-2'>
                        <IconMoon className='size-3.5' />
                        <span>{t('common.themeDark')}</span>
                    </span>
                    {theme === 'dark' && <IconCheck className='size-3.5 text-primary' />}
                </DropdownMenuItem>
                <DropdownMenuItem
                    onClick={() => setTheme('system')}
                    className='flex cursor-pointer items-center justify-between text-xs'
                >
                    <span className='flex items-center gap-2'>
                        <IconDeviceDesktop className='size-3.5' />
                        <span>{t('common.themeSystemWithCurrent', { current: systemCurrentLabel })}</span>
                    </span>
                    {theme === 'system' && <IconCheck className='size-3.5 text-primary' />}
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
    );
};

export default ThemeSelector;
