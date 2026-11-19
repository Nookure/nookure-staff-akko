import { useTranslation, type Locale } from '@/i18n/i18n';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { IconCheck, IconLanguage } from '@tabler/icons-react';
import { cn } from '@/lib/utils';

export interface LanguageSelectorProps {
    variant?: 'button' | 'dropdown' | 'icon';
    className?: string;
}

export const LanguageSelector = ({ variant = 'dropdown', className }: LanguageSelectorProps) => {
    const { locale, setLocale, toggleLocale, t } = useTranslation();

    if (variant === 'button') {
        return (
            <Button
                variant='ghost'
                size='sm'
                onClick={toggleLocale}
                className={cn('gap-1.5 font-mono text-xs uppercase', className)}
                title={t('common.language')}
            >
                <IconLanguage className='size-4' />
                <span>{locale}</span>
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
                >
                    <IconLanguage className='size-4' />
                    <span className='font-mono uppercase'>{locale}</span>
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align='end' className='w-36'>
                <DropdownMenuItem
                    onClick={() => setLocale('es')}
                    className='flex cursor-pointer items-center justify-between text-xs'
                >
                    <span className='flex items-center gap-2'>
                        <span>🇪🇸</span>
                        <span>Español</span>
                    </span>
                    {locale === 'es' && <IconCheck className='size-3.5 text-primary' />}
                </DropdownMenuItem>
                <DropdownMenuItem
                    onClick={() => setLocale('en')}
                    className='flex cursor-pointer items-center justify-between text-xs'
                >
                    <span className='flex items-center gap-2'>
                        <span>🇬🇧</span>
                        <span>English</span>
                    </span>
                    {locale === 'en' && <IconCheck className='size-3.5 text-primary' />}
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
    );
};

export default LanguageSelector;
