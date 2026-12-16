import type { Route } from './+types/home';
import { DesktopChaptersSidebar, MobileChaptersBar, useLandingChapters } from '@/components/landing/LandingChaptersNav';
import { LandingContent } from '@/components/landing/LandingContent';
import { LandingFooter } from '@/components/landing/LandingFooter';
import { LandingNavbar } from '@/components/landing/LandingNavbar';
import { LANDING_LINKS, LandingProvider } from '@/components/landing/landing-context';
import { en } from '@/i18n/locales/en';

const SITE_URL = 'https://staff.nookure.com';
const OG_IMAGE = `${SITE_URL}/landing/editor-dashboard.png`;

const SEO_KEYWORDS = [
    'minecraft staff management plugin',
    'minecraft punishment plugin',
    'minecraft moderation plugin',
    'minecraft staffmode plugin',
    'paper punishment plugin',
    'spigot punishment plugin',
    'velocity ban plugin',
    'folia moderation plugin',
    'minecraft inventory rollback plugin',
    'minecraft freeze screenshare plugin',
    'litebans alternative',
    'plugin de sanciones minecraft',
    'plugin de gestion de staff minecraft',
    'plugin de moderacion minecraft',
    'plugin staffmode minecraft',
    'plugin de bans mutes paper velocity',
].join(', ');

export function meta(_args: Route.MetaArgs) {
    const title = en.landing.meta.title;
    const description = en.landing.meta.description;

    return [
        { title },
        { name: 'description', content: description },
        { name: 'keywords', content: SEO_KEYWORDS },
        { name: 'author', content: 'Nookure' },
        { name: 'theme-color', content: '#ff4040' },
        { name: 'robots', content: 'index, follow, max-image-preview:large, max-snippet:-1' },
        { tagName: 'link', rel: 'canonical', href: `${SITE_URL}/` },
        { property: 'og:type', content: 'website' },
        { property: 'og:site_name', content: 'NookureStaff+' },
        { property: 'og:locale', content: 'en_US' },
        { property: 'og:locale:alternate', content: 'es_ES' },
        { property: 'og:url', content: `${SITE_URL}/` },
        { property: 'og:title', content: title },
        { property: 'og:description', content: description },
        { property: 'og:image', content: OG_IMAGE },
        {
            property: 'og:image:alt',
            content: 'NookureStaff+ live web dashboard for Minecraft staff management and punishments',
        },
        { name: 'twitter:card', content: 'summary_large_image' },
        { name: 'twitter:title', content: title },
        { name: 'twitter:description', content: description },
        { name: 'twitter:image', content: OG_IMAGE },
    ];
}

const JSON_LD = {
    '@context': 'https://schema.org',
    '@graph': [
        {
            '@type': 'WebSite',
            '@id': `${SITE_URL}/#website`,
            url: `${SITE_URL}/`,
            name: 'NookureStaff+',
            description: en.landing.meta.description,
            inLanguage: ['en', 'es'],
        },
        {
            '@type': 'SoftwareApplication',
            '@id': `${SITE_URL}/#software`,
            name: 'NookureStaff+',
            alternateName: ['NookureStaff Plus', 'NookureStaff'],
            applicationCategory: 'GameApplication',
            applicationSubCategory: 'Minecraft Server Management & Moderation Plugin',
            operatingSystem: 'Paper 1.21+, Folia, Spigot 1.21+, Velocity 3.4+',
            softwareRequirements:
                'Java 25, Paper 1.21+ (recommended), Folia, or Spigot 1.21+, Velocity 3.4.0+ (optional for networks)',
            inLanguage: ['en', 'es'],
            url: `${SITE_URL}/`,
            image: OG_IMAGE,
            screenshot: [
                `${SITE_URL}/landing/editor-dashboard.png`,
                `${SITE_URL}/landing/editor-punishments.png`,
                `${SITE_URL}/landing/editor-players.png`,
                `${SITE_URL}/landing/ingame-punish-gui.png`,
                `${SITE_URL}/landing/ingame-rollback-gui.png`,
            ],
            description: en.landing.meta.description,
            keywords: SEO_KEYWORDS,
            featureList: [
                'StaffMode with custom hotbar items and inventory isolation',
                'Full Minecraft punishment system (bans, tempbans, IP-bans, mutes, warns, kicks)',
                'Warning auto-escalation ladders and high-staff approval queues',
                'Mandatory evidence policy with direct image and video uploads',
                'Automatic inventory rollback engine with interactive preview GUI',
                'Alt account detection (/dupeip) with join alerts and approvals',
                'Packet-level Vanish, Glow, Freeze & Screenshare tools',
                'Real-time web dashboard and moderation panel (no hosting or open ports required)',
                'Multi-server and multi-proxy network synchronization (Redis, Velocity, MySQL)',
                'Built-in LiteBans migration importer',
            ],
            offers: {
                '@type': 'Offer',
                url: LANDING_LINKS.builtByBit,
                availability: 'https://schema.org/InStock',
            },
            sameAs: [LANDING_LINKS.builtByBit, LANDING_LINKS.docs, LANDING_LINKS.github, LANDING_LINKS.discord],
            publisher: {
                '@type': 'Organization',
                name: 'Nookure',
                url: 'https://docs.nookure.com',
                logo: `${SITE_URL}/logo.png`,
            },
        },
        {
            '@type': 'FAQPage',
            '@id': `${SITE_URL}/#faq`,
            mainEntity: [
                {
                    '@type': 'Question',
                    name: en.landing.faq.items.q1,
                    acceptedAnswer: { '@type': 'Answer', text: en.landing.faq.items.a1 },
                },
                {
                    '@type': 'Question',
                    name: en.landing.faq.items.q2,
                    acceptedAnswer: { '@type': 'Answer', text: en.landing.faq.items.a2 },
                },
                {
                    '@type': 'Question',
                    name: en.landing.faq.items.q3,
                    acceptedAnswer: { '@type': 'Answer', text: en.landing.faq.items.a3 },
                },
                {
                    '@type': 'Question',
                    name: en.landing.faq.items.q4,
                    acceptedAnswer: { '@type': 'Answer', text: en.landing.faq.items.a4 },
                },
            ],
        },
    ],
};

const LandingShell = () => {
    const { chapters, activeId, setActiveId } = useLandingChapters();

    return (
        <div className='flex min-h-svh flex-col bg-background text-foreground antialiased'>
            <LandingNavbar />
            <MobileChaptersBar chapters={chapters} activeId={activeId} onSelect={setActiveId} />

            <div className='mx-auto flex w-full max-w-7xl flex-1'>
                <DesktopChaptersSidebar chapters={chapters} activeId={activeId} onSelect={setActiveId} />
                <main className='min-w-0 flex-1'>
                    <LandingContent />
                </main>
            </div>

            <LandingFooter />

            <script type='application/ld+json' dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD) }} />
        </div>
    );
};

export default function Home() {
    return (
        <LandingProvider mode='web'>
            <LandingShell />
        </LandingProvider>
    );
}
