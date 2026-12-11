import { useEffect, useState } from 'react';
import { IconBook, IconBrandDiscord, IconChevronDown, IconListTree } from '@tabler/icons-react';
import { cn } from '@/lib/utils';
import { LANDING_LINKS, useLandingMode, useLandingTranslation } from './landing-context';

export interface ChapterItem {
    id: string;
    label: string;
}

export const useLandingChapters = () => {
    const { t } = useLandingTranslation();
    const [activeId, setActiveId] = useState<string>('hero');

    const chapters: ChapterItem[] = [
        { id: 'hero', label: t('landing.nav.overview') },
        { id: 'web-editor', label: t('landing.nav.webEditor') },
        { id: 'moderation', label: t('landing.nav.moderation') },
        { id: 'staff-toolkit', label: t('landing.nav.toolkit') },
        { id: 'comparison', label: t('landing.nav.comparison') },
        { id: 'architecture', label: t('landing.nav.architecture') },
        { id: 'faq', label: t('landing.nav.faq') },
    ];

    useEffect(() => {
        if (typeof window === 'undefined' || typeof IntersectionObserver === 'undefined') return;

        const elements = chapters
            .map((c) => document.getElementById(c.id))
            .filter((el): el is HTMLElement => el !== null);

        if (elements.length === 0) return;

        const observer = new IntersectionObserver(
            (entries) => {
                const visible = entries
                    .filter((e) => e.isIntersecting)
                    .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
                if (visible.length > 0 && visible[0].target.id) {
                    setActiveId(visible[0].target.id);
                }
            },
            {
                rootMargin: '-20% 0px -65% 0px',
                threshold: 0,
            }
        );

        elements.forEach((el) => observer.observe(el));
        return () => observer.disconnect();
    }, []);

    return { chapters, activeId, setActiveId };
};

/**
 * VitePress-style collapsible chapters bar for mobile & tablet (< xl).
 */
export const MobileChaptersBar = ({
    chapters,
    activeId,
    onSelect,
}: {
    chapters: ChapterItem[];
    activeId: string;
    onSelect: (id: string) => void;
}) => {
    const { isExport } = useLandingMode();
    const { t } = useLandingTranslation();
    const [open, setOpen] = useState(false);

    if (isExport) return null;

    const currentChapter = chapters.find((c) => c.id === activeId) ?? chapters[0];

    return (
        <div className='sticky top-14 z-40 border-b border-border/60 bg-background/95 backdrop-blur-md sm:top-16 xl:hidden'>
            <div className='mx-auto flex max-w-7xl items-center justify-between px-4 py-2 sm:px-6'>
                <button
                    type='button'
                    onClick={() => setOpen((prev) => !prev)}
                    aria-expanded={open}
                    aria-controls='mobile-chapters-menu'
                    className='flex w-full items-center justify-between gap-2 text-left text-xs font-medium text-muted-foreground transition-colors hover:text-foreground'
                >
                    <span className='flex min-w-0 items-center gap-2'>
                        <IconListTree className='size-4 shrink-0 text-landing-accent' />
                        <span className='shrink-0'>{t('landing.nav.chaptersTitle')}</span>
                        <span aria-hidden='true' className='text-border'>
                            /
                        </span>
                        <span className='truncate font-semibold text-foreground'>{currentChapter.label}</span>
                    </span>
                    <IconChevronDown
                        className={cn('size-4 shrink-0 transition-transform duration-200', open && 'rotate-180')}
                    />
                </button>
            </div>

            {open && (
                <nav
                    id='mobile-chapters-menu'
                    aria-label={t('landing.nav.chaptersTitle')}
                    className='border-t border-border/60 bg-background/98 px-4 py-3 shadow-lg sm:px-6'
                >
                    <ul className='space-y-1 border-l border-border/80 pl-3'>
                        {chapters.map((chapter) => {
                            const isActive = chapter.id === activeId;
                            return (
                                <li key={chapter.id}>
                                    <a
                                        href={`#${chapter.id}`}
                                        onClick={() => {
                                            onSelect(chapter.id);
                                            setOpen(false);
                                        }}
                                        className={cn(
                                            'block rounded-r-md py-1.5 pl-2.5 text-sm transition-colors',
                                            isActive
                                                ? '-ml-[13px] border-l-2 border-landing-accent pl-[12px] font-semibold text-foreground'
                                                : 'text-muted-foreground hover:text-foreground'
                                        )}
                                    >
                                        {chapter.label}
                                    </a>
                                </li>
                            );
                        })}
                    </ul>

                    <div className='mt-3 flex items-center gap-4 border-t border-border/60 pt-3 text-xs font-medium text-muted-foreground sm:hidden'>
                        <a
                            href={LANDING_LINKS.docs}
                            target='_blank'
                            rel='noopener noreferrer'
                            className='inline-flex items-center gap-1.5 hover:text-foreground'
                        >
                            <IconBook className='size-3.5 text-landing-accent' />
                            <span>{t('landing.nav.docs')}</span>
                        </a>
                        <a
                            href={LANDING_LINKS.discord}
                            target='_blank'
                            rel='noopener noreferrer'
                            className='inline-flex items-center gap-1.5 hover:text-foreground'
                        >
                            <IconBrandDiscord className='size-3.5 text-landing-accent' />
                            <span>Discord</span>
                        </a>
                    </div>
                </nav>
            )}
        </div>
    );
};

/**
 * VitePress-style sticky chapters sidebar for desktop (xl+).
 */
export const DesktopChaptersSidebar = ({
    chapters,
    activeId,
    onSelect,
}: {
    chapters: ChapterItem[];
    activeId: string;
    onSelect: (id: string) => void;
}) => {
    const { isExport } = useLandingMode();
    const { t } = useLandingTranslation();

    if (isExport) return null;

    return (
        <aside aria-label={t('landing.nav.chaptersTitle')} className='hidden w-52 shrink-0 xl:block'>
            <div className='sticky top-24 py-6 pr-4 pl-6'>
                <p className='mb-3 flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.14em] text-muted-foreground uppercase'>
                    <IconListTree className='size-3.5 text-landing-accent' />
                    <span>{t('landing.nav.chaptersTitle')}</span>
                </p>
                <ul className='space-y-1 border-l border-border/70'>
                    {chapters.map((chapter) => {
                        const isActive = chapter.id === activeId;
                        return (
                            <li key={chapter.id}>
                                <a
                                    href={`#${chapter.id}`}
                                    onClick={() => onSelect(chapter.id)}
                                    className={cn(
                                        '-ml-px block border-l-2 py-1.5 pl-3.5 text-xs transition-colors',
                                        isActive
                                            ? 'border-landing-accent font-semibold text-foreground'
                                            : 'border-transparent text-muted-foreground hover:border-border hover:text-foreground'
                                    )}
                                >
                                    {chapter.label}
                                </a>
                            </li>
                        );
                    })}
                </ul>
            </div>
        </aside>
    );
};
