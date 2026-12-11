import type { Config } from '@react-router/dev/config';

export default {
    // Keep SPA mode for dynamic /editor/:roomId routes while prerendering '/' for SEO
    ssr: false,
    prerender: ['/'],
} satisfies Config;
