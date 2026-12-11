import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import type { Route } from './+types/builtbybit';
import { BuiltByBitCoverBanner } from '@/components/landing/BuiltByBitCoverBanner';
import { LandingContent } from '@/components/landing/LandingContent';
import { LandingProvider } from '@/components/landing/landing-context';
import type { Locale } from '@/i18n/i18n';
import { en } from '@/i18n/locales/en';
import { cn } from '@/lib/utils';

export function meta(_args: Route.MetaArgs) {
    return [
        { title: `${en.landing.meta.title} — BuiltByBit Export` },
        { name: 'robots', content: 'noindex, nofollow' },
    ];
}

export default function BuiltByBitExport() {
    const [searchParams] = useSearchParams();
    const [ready, setReady] = useState(false);

    const themeParam = searchParams.get('theme');
    const isDark = themeParam !== 'light';

    const langParam = searchParams.get('lang');
    const forcedLocale: Locale = langParam === 'es' ? 'es' : 'en';

    useEffect(() => {
        const root = document.documentElement;
        const previousDark = root.classList.contains('dark');
        root.classList.toggle('dark', isDark);

        let cancelled = false;
        const markReady = () => {
            if (!cancelled) setReady(true);
        };

        if (typeof document !== 'undefined' && 'fonts' in document) {
            document.fonts.ready.then(markReady).catch(markReady);
        } else {
            markReady();
        }

        return () => {
            cancelled = true;
            root.classList.toggle('dark', previousDark);
        };
    }, [isDark]);

    return (
        <LandingProvider mode='builtbybit' forcedLocale={forcedLocale}>
            <div
                data-bbb-root='true'
                data-bbb-ready={ready ? 'true' : 'false'}
                className={cn('min-h-screen w-full bg-background text-foreground antialiased', isDark && 'dark')}
            >
                <div data-bbb-thread='true' className='mx-auto w-[960px] overflow-hidden bg-background'>
                    <LandingContent />
                </div>

                {/* Standalone 2:1 Cover Banner for BuiltByBit Resource Thumbnail/Cover */}
                <div className='mx-auto mt-12 w-[960px] border-t border-border/60 pt-12 pb-12'>
                    <BuiltByBitCoverBanner />
                </div>
            </div>
        </LandingProvider>
    );
}
