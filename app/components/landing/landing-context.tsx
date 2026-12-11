import { createContext, useCallback, useContext, type ReactNode } from 'react';
import { translate, useI18nStore, type Locale, type TranslationKey } from '@/i18n/i18n';
import { cn } from '@/lib/utils';

export type LandingMode = 'web' | 'builtbybit';

export const LANDING_LINKS = {
    builtByBit: 'https://builtbybit.com/resources/nookure-staff-staffmode-staff-utils.25460/',
    docs: 'https://docs.nookure.com/nookure-staff/',
    selfHostAkko: 'https://docs.nookure.com/nookure-staff/self-hosting/akko/',
    discord: 'https://discord.nookure.com/',
    github: 'https://github.com/nookure',
} as const;

interface LandingContextValue {
    mode: LandingMode;
    isExport: boolean;
    forcedLocale?: Locale;
}

const LandingContext = createContext<LandingContextValue>({
    mode: 'web',
    isExport: false,
});

export interface LandingProviderProps {
    mode: LandingMode;
    forcedLocale?: Locale;
    children: ReactNode;
}

export const LandingProvider = ({ mode, forcedLocale, children }: LandingProviderProps) => {
    return (
        <LandingContext.Provider
            value={{
                mode,
                isExport: mode === 'builtbybit',
                forcedLocale,
            }}
        >
            {children}
        </LandingContext.Provider>
    );
};

export const useLandingMode = () => {
    return useContext(LandingContext);
};

export const useLandingTranslation = () => {
    const { forcedLocale } = useLandingMode();
    const storeLocale = useI18nStore((s) => s.locale);
    const activeLocale: Locale = forcedLocale ?? storeLocale;

    const t = useCallback(
        (key: TranslationKey, params?: Record<string, string | number>): string => {
            return translate(activeLocale, key, params);
        },
        [activeLocale]
    );

    return { t, locale: activeLocale };
};

export interface LandingSectionProps {
    id: string;
    bbbId: string;
    bbbTitle: string;
    className?: string;
    children: ReactNode;
}

/**
 * Wraps each logical landing section so it renders seamlessly both in the responsive
 * web landing page and as an individually capturable slice in /builtbybit mode.
 */
export const LandingSection = ({ id, bbbId, bbbTitle, className, children }: LandingSectionProps) => {
    const { isExport } = useLandingMode();

    return (
        <section
            id={id}
            data-bbb-section={bbbId}
            data-bbb-title={bbbTitle}
            className={cn(
                'relative w-full',
                isExport ? 'bg-background px-10 py-11' : 'scroll-mt-32 py-16 sm:py-20 xl:scroll-mt-20',
                className
            )}
        >
            <div className={cn('mx-auto w-full', isExport ? 'max-w-none' : 'max-w-5xl px-4 sm:px-6 lg:px-8')}>
                {children}
            </div>
        </section>
    );
};
