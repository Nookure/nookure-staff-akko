import { useCallback } from 'react';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { es, type Translations } from './locales/es';
import { en } from './locales/en';

export type Locale = 'es' | 'en';

export const dictionaries: Record<Locale, Translations> = {
    es,
    en,
};

type NestedKeyOf<ObjectType extends object> = {
    [Key in keyof ObjectType & string]: ObjectType[Key] extends object
        ? `${Key}.${NestedKeyOf<ObjectType[Key]>}`
        : `${Key}`;
}[keyof ObjectType & string];

export type TranslationKey = NestedKeyOf<Translations>;

interface I18nState {
    locale: Locale;
    setLocale: (locale: Locale) => void;
    toggleLocale: () => void;
}

const getInitialLocale = (): Locale => {
    if (typeof window !== 'undefined' && window.navigator) {
        const lang = window.navigator.language || '';
        if (lang.toLowerCase().startsWith('es')) {
            return 'es';
        }
    }

    return 'en';
};

export const useI18nStore = create<I18nState>()(
    persist(
        (set) => ({
            locale: getInitialLocale(),
            setLocale: (locale) => set({ locale }),
            toggleLocale: () => set((state) => ({ locale: state.locale === 'es' ? 'en' : 'es' })),
        }),
        {
            name: 'akko_locale_storage',
        }
    )
);

/**
 * Retrieve translated string by dot notation path with optional interpolation params.
 */
export function translate(
    locale: Locale,
    key: TranslationKey | string,
    params?: Record<string, string | number>
): string {
    const dictionary = dictionaries[locale] || dictionaries.es;
    const keys = key.split('.');

    let current: any = dictionary;
    for (const k of keys) {
        if (current && typeof current === 'object' && k in current) {
            current = current[k];
        } else {
            // Fallback to Spanish dictionary if key is missing
            let fallback: any = dictionaries.es;
            for (const fk of keys) {
                if (fallback && typeof fallback === 'object' && fk in fallback) {
                    fallback = fallback[fk];
                } else {
                    return key;
                }
            }
            current = fallback;
            break;
        }
    }

    if (typeof current !== 'string') {
        return key;
    }

    let result = current;
    if (params) {
        Object.entries(params).forEach(([paramKey, paramValue]) => {
            result = result.replaceAll(`{${paramKey}}`, String(paramValue));
        });
    }

    return result;
}

/**
 * React Hook for using translations in components.
 */
export function useTranslation() {
    const { locale, setLocale, toggleLocale } = useI18nStore();

    const t = useCallback(
        (key: TranslationKey, params?: Record<string, string | number>): string => {
            return translate(locale, key, params);
        },
        [locale]
    );

    return {
        t,
        locale,
        setLocale,
        toggleLocale,
    };
}

export default useTranslation;
