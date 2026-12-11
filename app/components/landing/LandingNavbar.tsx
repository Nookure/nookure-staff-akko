import { IconBook, IconExternalLink, IconShoppingCart } from '@tabler/icons-react';
import { LanguageSelector } from '@/components/navigation/LanguageSelector';
import { ThemeSelector } from '@/components/navigation/ThemeSelector';
import { Button } from '@/components/ui/button';
import { LANDING_LINKS, useLandingMode, useLandingTranslation } from './landing-context';

export const LandingNavbar = () => {
    const { isExport } = useLandingMode();
    const { t } = useLandingTranslation();

    if (isExport) return null;

    return (
        <header className='sticky top-0 z-50 w-full border-b border-border/70 bg-background/85 backdrop-blur-md'>
            <div className='mx-auto flex h-14 max-w-7xl items-center justify-between gap-3 px-4 sm:h-16 sm:px-6 lg:px-8'>
                <a
                    href='#hero'
                    className='flex shrink-0 items-center gap-2.5 text-foreground transition-opacity hover:opacity-90'
                >
                    <img src='/logo.png' alt='NookureStaff+' className='size-7 rounded-lg object-contain sm:size-8' />
                    <span className='font-heading text-sm font-bold tracking-tight sm:text-base'>
                        NookureStaff<span className='text-landing-accent'>+</span>
                    </span>
                </a>

                <div className='flex items-center gap-1 sm:gap-2'>
                    <ThemeSelector variant='button' />
                    <LanguageSelector />
                    <a
                        href={LANDING_LINKS.docs}
                        target='_blank'
                        rel='noopener noreferrer'
                        className='hidden sm:inline-flex'
                    >
                        <Button variant='ghost' size='sm' className='gap-1.5'>
                            <IconBook className='size-4' />
                            <span>{t('landing.nav.docs')}</span>
                        </Button>
                    </a>
                    <a href={LANDING_LINKS.builtByBit} target='_blank' rel='noopener noreferrer'>
                        <Button size='sm' className='gap-1.5 px-3 sm:px-3.5'>
                            <IconShoppingCart className='size-4 shrink-0' />
                            <span className='hidden sm:inline'>{t('landing.nav.buyNow')}</span>
                            <span className='sm:hidden'>{t('landing.nav.buyShort')}</span>
                            <IconExternalLink className='hidden size-3.5 opacity-80 sm:inline' />
                        </Button>
                    </a>
                </div>
            </div>
        </header>
    );
};
