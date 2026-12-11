import { LANDING_LINKS, useLandingMode, useLandingTranslation } from './landing-context';

export const LandingFooter = () => {
    const { isExport } = useLandingMode();
    const { t } = useLandingTranslation();

    if (isExport) return null;

    const year = new Date().getFullYear();

    const links = [
        { href: LANDING_LINKS.builtByBit, label: t('landing.footer.linkBuiltByBit') },
        { href: LANDING_LINKS.docs, label: t('landing.footer.linkDocs') },
        { href: LANDING_LINKS.selfHostAkko, label: t('landing.footer.linkSelfHost') },
        { href: LANDING_LINKS.discord, label: t('landing.footer.linkDiscord') },
        { href: LANDING_LINKS.github, label: t('landing.footer.linkGithub') },
    ];

    return (
        <footer className='border-t border-border/70 bg-card/40'>
            <div className='mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-4 py-10 sm:flex-row sm:items-center sm:px-6 lg:px-8'>
                <div className='flex flex-col gap-2'>
                    <div className='flex items-center gap-2.5'>
                        <img src='/logo.png' alt='NookureStaff+' className='size-7 rounded-md object-contain' />
                        <span className='font-heading text-sm font-bold tracking-tight text-foreground'>
                            NookureStaff<span className='text-landing-accent'>+</span>
                        </span>
                    </div>
                    <p className='max-w-sm text-xs text-muted-foreground'>{t('landing.footer.tagline')}</p>
                    <p className='text-xs text-muted-foreground/80'>{t('landing.footer.copyright', { year })}</p>
                </div>

                <div className='flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-muted-foreground'>
                    {links.map((link) => (
                        <a
                            key={link.href}
                            href={link.href}
                            target='_blank'
                            rel='noopener noreferrer'
                            className='transition-colors hover:text-foreground'
                        >
                            {link.label}
                        </a>
                    ))}
                </div>
            </div>
        </footer>
    );
};
