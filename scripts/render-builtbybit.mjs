#!/usr/bin/env node
/**
 * Renders the /builtbybit route of nookure-staff-akko into crisp section-by-section
 * images (PNG or WebP) and generates a ready-to-paste BuiltByBit BBCode template.
 *
 * Usage:
 *   pnpm build
 *   pnpm render:builtbybit
 *
 * Optional flags:
 *   --url=http://localhost:5173/builtbybit   Use an already running dev/preview server
 *   --out=builtbybit-export                  Output directory (default: builtbybit-export)
 *   --format=png|webp                        Output format (default: png)
 *   --scale=2                                Device scale factor (default: 2 -> 1920px wide)
 *   --theme=dark|light                       Theme for capture (default: dark)
 *   --lang=en|es                             Language for capture (default: en)
 *   --base-image-url=https://cdn.example/    Optional URL prefix for [IMG] tags in BBCode
 */

import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const BUILD_CLIENT_DIR = path.join(ROOT_DIR, 'build', 'client');

const MIME_TYPES = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.mjs': 'application/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.svg': 'image/svg+xml',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.webp': 'image/webp',
    '.woff2': 'font/woff2',
    '.woff': 'font/woff',
    '.ico': 'image/x-icon',
};

function parseArgs(argv) {
    const args = {
        url: null,
        out: 'builtbybit-export',
        format: 'png',
        scale: 2,
        theme: 'dark',
        lang: 'en',
        baseImageUrl: '',
        executablePath: null,
    };

    for (const raw of argv) {
        if (!raw.startsWith('--')) continue;
        const [key, value = ''] = raw.slice(2).split('=');
        if (key === 'url') args.url = value;
        else if (key === 'out') args.out = value;
        else if (key === 'format' && (value === 'png' || value === 'webp')) args.format = value;
        else if (key === 'scale') args.scale = Math.max(1, Number(value) || 2);
        else if (key === 'theme' && (value === 'dark' || value === 'light')) args.theme = value;
        else if (key === 'lang' && (value === 'en' || value === 'es')) args.lang = value;
        else if (key === 'base-image-url') args.baseImageUrl = value.replace(/\/+$/, '');
        else if (key === 'executable-path') args.executablePath = value;
    }

    return args;
}

async function launchChromium(playwright, explicitPath) {
    if (explicitPath) {
        return playwright.chromium.launch({ executablePath: explicitPath });
    }

    try {
        return await playwright.chromium.launch();
    } catch (firstErr) {
        const candidates = [
            '/usr/bin/chromium-browser',
            '/usr/bin/chromium',
            '/usr/bin/google-chrome',
            '/usr/bin/google-chrome-stable',
        ];
        for (const candidate of candidates) {
            try {
                await fs.access(candidate);
                console.log(`Using system browser: ${candidate}`);
                return await playwright.chromium.launch({ executablePath: candidate });
            } catch {
                // try next candidate
            }
        }
        throw firstErr;
    }
}

async function startStaticServer(rootDir) {
    const spaFallbackPath = path.join(rootDir, '__spa-fallback.html');
    const indexHtmlPath = path.join(rootDir, 'index.html');
    let fallbackPath = indexHtmlPath;
    try {
        await fs.access(spaFallbackPath);
        fallbackPath = spaFallbackPath;
    } catch {
        try {
            await fs.access(indexHtmlPath);
        } catch {
            throw new Error(
                `Build output not found at ${rootDir}.\nRun "pnpm build" first, or pass --url=http://localhost:5173/builtbybit`
            );
        }
    }

    const server = http.createServer(async (req, res) => {
        try {
            const reqUrl = new URL(req.url || '/', 'http://127.0.0.1');
            const cleanPath = decodeURIComponent(reqUrl.pathname).replace(/^\/+/, '');
            let filePath = path.join(rootDir, cleanPath);

            // Prevent path traversal
            if (!filePath.startsWith(rootDir)) {
                res.writeHead(403);
                res.end('Forbidden');
                return;
            }

            let stat;
            try {
                stat = await fs.stat(filePath);
            } catch {
                stat = null;
            }

            if (!stat || stat.isDirectory()) {
                filePath = fallbackPath;
            }

            const ext = path.extname(filePath).toLowerCase();
            const content = await fs.readFile(filePath);
            res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
            res.end(content);
        } catch (err) {
            res.writeHead(500);
            res.end(String(err));
        }
    });

    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const address = server.address();
    const port = typeof address === 'object' && address ? address.port : 4173;

    return {
        server,
        baseUrl: `http://127.0.0.1:${port}`,
    };
}

function buildBbcode(sections, baseImageUrl, accessibleText, lang) {
    const spoilerTitle =
        lang === 'es'
            ? 'Versión en texto (Lectores de pantalla y accesibilidad)'
            : 'Text Version (Screen Readers & Accessibility)';

    const lines = [
        '[CENTER]',
        ...sections.map((section) => {
            const imgUrl = baseImageUrl
                ? `${baseImageUrl}/${section.file}`
                : `https://YOUR_IMAGE_HOST/${section.file}`;
            return `[IMG]${imgUrl}[/IMG]`;
        }),
        '',
        '[SIZE=4][B]' +
            '[URL=https://docs.nookure.com/nookure-staff/]Documentation[/URL]  •  ' +
            '[URL=https://discord.nookure.com/]Discord Support[/URL]  •  ' +
            '[URL=https://docs.nookure.com/nookure-staff/self-hosting/akko/]Self-Hosting Akko[/URL]  •  ' +
            '[URL=https://github.com/nookure]GitHub[/URL]' +
            '[/B][/SIZE]',
        '[/CENTER]',
        '',
        `[SPOILER="${spoilerTitle}"]`,
        accessibleText.trim(),
        '[/SPOILER]',
        '',
    ];

    return lines.join('\n');
}

async function main() {
    const args = parseArgs(process.argv.slice(2));
    const outDir = path.resolve(ROOT_DIR, args.out);

    let playwright;
    try {
        playwright = await import('playwright');
    } catch {
        console.error(
            'Error: "playwright" is not installed.\nInstall it with:\n  pnpm add -D playwright\n  pnpm exec playwright install chromium'
        );
        process.exit(1);
    }

    let staticServer = null;
    let targetUrl = args.url;

    try {
        if (!targetUrl) {
            const started = await startStaticServer(BUILD_CLIENT_DIR);
            staticServer = started.server;
            targetUrl = `${started.baseUrl}/builtbybit?theme=${args.theme}&lang=${args.lang}`;
        } else {
            const parsed = new URL(targetUrl);
            if (!parsed.searchParams.has('theme')) parsed.searchParams.set('theme', args.theme);
            if (!parsed.searchParams.has('lang')) parsed.searchParams.set('lang', args.lang);
            targetUrl = parsed.toString();
        }

        await fs.mkdir(outDir, { recursive: true });

        const browser = await launchChromium(playwright, args.executablePath);
        try {
            const context = await browser.newContext({
                viewport: { width: 960, height: 900 },
                deviceScaleFactor: args.scale,
                colorScheme: args.theme,
            });
            const page = await context.newPage();

            console.log(`Rendering ${targetUrl} (scale=${args.scale}x, format=${args.format})...`);
            await page.goto(targetUrl, { waitUntil: 'networkidle' });
            await page.waitForSelector('[data-bbb-ready="true"]', { timeout: 15000 });
            await page.evaluate(() => document.fonts.ready);

            // Wait for every image to finish loading AND decoding into a paintable bitmap
            await page.evaluate(async () => {
                const imgs = Array.from(document.querySelectorAll('img'));
                await Promise.all(
                    imgs.map(async (img) => {
                        img.loading = 'eager';
                        img.decoding = 'sync';
                        if (!img.complete) {
                            await new Promise((resolve) => {
                                const timer = setTimeout(resolve, 10000);
                                const done = () => {
                                    clearTimeout(timer);
                                    resolve();
                                };
                                img.addEventListener('load', done, { once: true });
                                img.addEventListener('error', done, { once: true });
                            });
                        }
                        if (typeof img.decode === 'function') {
                            try {
                                await img.decode();
                            } catch {
                                // ignore decode errors
                            }
                        }
                    })
                );
            });

            const ext = args.format === 'webp' ? 'webp' : 'png';
            const screenshotType = args.format === 'webp' ? 'jpeg' : 'png'; // Playwright supports png/jpeg natively
            const actualExt = screenshotType === 'png' ? 'png' : 'jpg';

            const sectionLocators = page.locator('[data-bbb-section]');
            const count = await sectionLocators.count();

            if (count === 0) {
                throw new Error('No [data-bbb-section] elements found on /builtbybit.');
            }

            const renderedSections = [];

            for (let i = 0; i < count; i++) {
                const el = sectionLocators.nth(i);
                const id = (await el.getAttribute('data-bbb-section')) || `section-${String(i + 1).padStart(2, '0')}`;
                const title = (await el.getAttribute('data-bbb-title')) || id;
                const file = `${id}.${actualExt}`;
                const filePath = path.join(outDir, file);

                await el.scrollIntoViewIfNeeded();
                await page.waitForTimeout(150);

                await el.screenshot({
                    path: filePath,
                    type: screenshotType,
                    animations: 'disabled',
                });

                renderedSections.push({ id, title, file });
                console.log(`  ✓ ${file} (${title})`);
            }

            // Full thread preview (only the vertical description sections)
            const fullPath = path.join(outDir, `full-thread.${actualExt}`);
            await page.locator('[data-bbb-thread="true"]').screenshot({
                path: fullPath,
                type: screenshotType,
                animations: 'disabled',
            });
            console.log(`  ✓ full-thread.${actualExt} (Full description preview)`);

            // Alternative 2:1 Cover Banner for BuiltByBit Resource Header/Thumbnail
            const coverLocator = page.locator('[data-bbb-cover="true"]');
            if ((await coverLocator.count()) > 0) {
                const coverPath = path.join(outDir, `cover-2x1.${actualExt}`);
                await coverLocator.first().screenshot({
                    path: coverPath,
                    type: screenshotType,
                    animations: 'disabled',
                });
                console.log(`  ✓ cover-2x1.${actualExt} (2:1 BuiltByBit Resource Cover — ${960 * args.scale}×${480 * args.scale})`);
            }

            // Extract structured accessible text from the rendered sections for screen readers & SEO
            const accessibleText = await page.evaluate(() => {
                const clean = (str) => (str || '').replace(/\s+/g, ' ').trim();
                const sectionEls = Array.from(document.querySelectorAll('[data-bbb-thread="true"] [data-bbb-section]'));
                const blocks = [];

                for (const section of sectionEls) {
                    const out = [];
                    const seen = new Set();

                    const pushLine = (line) => {
                        if (!line || seen.has(line)) return;
                        seen.add(line);
                        out.push(line);
                    };

                    const nodes = section.querySelectorAll('h1, h2, h3, p, ul, table');
                    for (const node of nodes) {
                        // Skip screenshot frame chrome/captions and nested elements inside tables/lists
                        if (node.closest('figure')) continue;
                        if (node.tagName !== 'TABLE' && node.closest('table')) continue;
                        if (node.tagName !== 'UL' && node.closest('ul')) continue;

                        if (node.tagName === 'H1') {
                            const txt = clean(node.textContent);
                            if (txt) pushLine(`[SIZE=5][B]${txt}[/B][/SIZE]`);
                        } else if (node.tagName === 'H2') {
                            const txt = clean(node.textContent);
                            if (txt) pushLine(`[SIZE=4][B]${txt}[/B][/SIZE]`);
                        } else if (node.tagName === 'H3') {
                            const txt = clean(node.textContent);
                            if (txt) pushLine(`[B]${txt}[/B]`);
                        } else if (node.tagName === 'P') {
                            const txt = clean(node.textContent);
                            if (!txt) continue;
                            // Skip short uppercase eyebrow labels when followed by an H2
                            if (node.className.includes('uppercase') && txt.length < 60) continue;
                            pushLine(txt);
                        } else if (node.tagName === 'UL') {
                            const items = Array.from(node.querySelectorAll('li'))
                                .map((li) => clean(li.textContent))
                                .filter(Boolean);
                            if (items.length > 0) {
                                out.push('[LIST]');
                                for (const item of items) out.push(`[*]${item}`);
                                out.push('[/LIST]');
                            }
                        } else if (node.tagName === 'TABLE') {
                            const headers = Array.from(node.querySelectorAll('thead th')).map((th) => {
                                const firstSpan = th.querySelector('span');
                                return clean((firstSpan || th).textContent);
                            });
                            const freeHeader = headers[1] || 'Free';
                            const plusHeader = headers[2] || 'NookureStaff+';
                            const rows = Array.from(node.querySelectorAll('tbody tr'));
                            if (rows.length > 0) {
                                out.push('[LIST]');
                                for (const tr of rows) {
                                    const feat = clean(tr.querySelector('th')?.textContent);
                                    const cells = Array.from(tr.querySelectorAll('td'));
                                    const readStatus = (td) => {
                                        const aria = td?.querySelector('[aria-label]')?.getAttribute('aria-label');
                                        return clean(aria || td?.textContent);
                                    };
                                    const freeVal = readStatus(cells[0]);
                                    const plusVal = readStatus(cells[1]);
                                    if (feat) {
                                        out.push(`[*][B]${feat}[/B] — ${freeHeader}: ${freeVal} | ${plusHeader}: ${plusVal}`);
                                    }
                                }
                                out.push('[/LIST]');
                            }
                        }
                    }

                    if (out.length > 0) {
                        blocks.push(out.join('\n'));
                    }
                }

                return blocks.join('\n\n');
            });

            // Generate BBCode file
            const bbcode = buildBbcode(renderedSections, args.baseImageUrl, accessibleText, args.lang);
            const bbcodePath = path.join(outDir, 'description.bbcode');
            await fs.writeFile(bbcodePath, bbcode, 'utf-8');
            console.log(`  ✓ description.bbcode (with accessible [SPOILER] text)`);

            console.log(`\nDone! Exported ${renderedSections.length} sections to ${outDir}`);
        } finally {
            await browser.close();
        }
    } finally {
        if (staticServer) {
            await new Promise((resolve) => staticServer.close(resolve));
        }
    }
}

main().catch((err) => {
    console.error(err instanceof Error ? err.message : err);
    process.exit(1);
});
