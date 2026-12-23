// Collects everything the review agents need, once, so that no agent has to
// open a browser or run a tool itself.
//
//   node review/collect.js                       built site in _site, pages from config.json
//   node review/collect.js --pages /,/notes/     only these pages
//   node review/collect.js --url https://...     a deployed site, such as a Netlify deploy preview
//   node review/collect.js --runs 3              median of three speed runs
import { existsSync } from 'node:fs';
import { mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { chromium } from 'playwright';
import { resolvePath, serve } from './server.js';

const here = dirname(fileURLToPath(import.meta.url));
const site = join(here, '..', '_site');
const out = join(here, 'out');
const axePath = createRequire(import.meta.url).resolve('axe-core/axe.min.js');
const config = JSON.parse(await readFile(join(here, 'config.json'), 'utf8'));
const { values: args } = parseArgs({
    options: { pages: { type: 'string' }, url: { type: 'string' }, runs: { type: 'string', default: '1' } },
});
const pages = args.pages ? args.pages.split(',') : config.pages;
const runs = Number(args.runs);
if (!Number.isInteger(runs) || runs < 1) throw new Error('--runs must be a whole number, 1 or more');

const DESKTOP = { viewport: { width: 1440, height: 900 } };
const PHONE = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };
const MAX_SHOTS = 5;

const slug = (path) => path.replace(/^\/|\/$/g, '').replace(/[^\w-]+/g, '-') || 'home';
const median = (list) => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)];

if (!args.url && !existsSync(join(site, 'index.html'))) {
    throw new Error('No built site in _site. Run "npm run sass && npm run html" first.');
}

const server = args.url ? null : await serve(site);
const base = args.url ? args.url.replace(/\/$/, '') : server.url;

// Cloud containers ship their own Chromium; elsewhere Playwright finds the one it installed.
const bundled = '/opt/pw-browsers/chromium';
const browser = await chromium.launch(existsSync(bundled) ? { executablePath: bundled } : {});

async function withPage(options, work) {
    const context = await browser.newContext(options);
    try {
        return await work(await context.newPage(), context);
    } finally {
        await context.close();
    }
}

async function open(page, path) {
    const response = await page.goto(base + path, { waitUntil: 'load', timeout: 30000 });
    if (!response.ok()) throw new Error(`${path} returned ${response.status()}`);
    await page.evaluate(() => document.fonts.ready.then(() => {}));
}

// Scrolls through the page a screen at a time, as a reader would, so that scroll
// animations run and lazy images load. A full-page screenshot would miss both.
async function scrollThrough(page, onStop) {
    const { height, screen } = await page.evaluate(() => ({
        height: document.documentElement.scrollHeight, screen: innerHeight,
    }));
    const last = Math.max(0, height - screen);
    const count = Math.ceil(last / screen) + 1;
    const wanted = new Set();
    const shots = Math.min(count, MAX_SHOTS);
    for (let i = 0; i < shots; i++) wanted.add(shots === 1 ? 0 : Math.round((i * (count - 1)) / (shots - 1)));
    // Very long pages are sampled at the wanted stops only.
    for (let i = 0; i < count; i++) {
        if (count > 40 && !wanted.has(i)) continue;
        await page.evaluate((y) => scrollTo({ top: y, behavior: 'instant' }), Math.min(i * screen, last));
        await page.waitForTimeout(wanted.has(i) && onStop ? 700 : 60);
        if (wanted.has(i) && onStop) await onStop(i + 1);
    }
    return { screens: count, shots };
}

async function screenshots(path, name, options) {
    return withPage(options, async (page) => {
        await open(page, path);
        return scrollThrough(page, (n) => page.screenshot({
            path: join(out, 'shots', `${slug(path)}-${name}-${String(n).padStart(2, '0')}.jpg`), type: 'jpeg', quality: 75,
        }));
    });
}

async function accessibility(path, options) {
    return withPage(options, async (page) => {
        await open(page, path);
        await scrollThrough(page);
        await page.addScriptTag({ path: axePath });
        const results = await page.evaluate(() => axe.run(document, { resultTypes: ['violations', 'incomplete'] }));
        const trim = (rules) => rules.map((rule) => ({
            id: rule.id, impact: rule.impact, help: rule.help, count: rule.nodes.length, bestPractice: rule.tags.includes('best-practice'),
            why: rule.nodes[0].any[0]?.message || rule.nodes[0].all[0]?.message || rule.nodes[0].none[0]?.message,
            examples: rule.nodes.slice(0, 3).map((node) => node.html.slice(0, 140)),
        }));
        return { violations: trim(results.violations), needsAHuman: trim(results.incomplete) };
    });
}

// Presses Tab through the page and records where focus goes and whether it shows.
async function keyboard(path) {
    return withPage(DESKTOP, async (page) => {
        await open(page, path);
        const look = () => page.evaluate(() => {
            const el = document.activeElement;
            if (!el || el === document.body) return null;
            const style = (node) => {
                const s = getComputedStyle(node);
                return [s.outlineStyle === 'none' ? '' : `${s.outlineStyle}${s.outlineWidth}${s.outlineColor}`, s.boxShadow, s.backgroundColor, s.borderColor, s.color, s.textDecorationLine, s.transform].join('|');
            };
            const focused = style(el);
            el.blur();
            const plain = style(el);
            el.focus();
            // A link around an image can have a box much smaller than what people see.
            const boxes = [el, ...el.querySelectorAll('*')].map((node) => node.getBoundingClientRect()).filter((b) => b.width && b.height);
            const left = Math.min(...boxes.map((b) => b.left)), top = Math.min(...boxes.map((b) => b.top));
            const right = Math.max(...boxes.map((b) => b.right)), bottom = Math.max(...boxes.map((b) => b.bottom));
            return {
                element: el.outerHTML.slice(0, 110),
                name: (el.getAttribute('aria-label') || el.innerText || el.querySelector('img')?.alt || '').trim().slice(0, 60),
                changesWhenFocused: focused !== plain,
                onScreen: boxes.length > 0 && bottom > 0 && top < innerHeight && right > 0 && left < innerWidth,
                size: boxes.length ? `${Math.round(right - left)}x${Math.round(bottom - top)}` : 'no size',
                corner: { x: left, y: top },
            };
        });
        const stops = [];
        for (let i = 0; i < 40; i++) {
            await page.keyboard.press('Tab');
            const stop = await look();
            if (!stop) break;
            stops.push(stop);
            // Close-ups of the first few, because a style can change without being easy to see.
            if (i < 6 && stop.onScreen) {
                const clip = { x: Math.min(Math.max(0, stop.corner.x - 60), 1040), y: Math.min(Math.max(0, stop.corner.y - 60), 700), width: 400, height: 200 };
                await page.screenshot({ path: join(out, 'shots', `${slug(path)}-focus-${i + 1}.jpg`), type: 'jpeg', quality: 75, clip });
            }
        }
        return stops;
    });
}

// Counts words a sighted reader can see. Content faded out by CSS and waiting
// for a script counts as missing.
const visibleWords = () => {
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const lines = [];
    while (walker.nextNode()) {
        const parent = walker.currentNode.parentElement;
        const text = walker.currentNode.data.trim();
        if (!text || parent.closest('script,style,noscript,template')) continue;
        if (parent.checkVisibility({ opacityProperty: true, visibilityProperty: true })) lines.push(text);
    }
    return lines;
};

async function resilience(path) {
    const withJs = await withPage(DESKTOP, async (page) => {
        await open(page, path);
        const seen = new Set();
        const collect = async () => (await page.evaluate(visibleWords)).forEach((line) => seen.add(line));
        await collect();
        await scrollThrough(page, collect);
        return seen;
    });
    const withoutJs = await withPage({ ...DESKTOP, javaScriptEnabled: false }, async (page) => {
        await open(page, path);
        await page.waitForTimeout(700);
        await page.screenshot({ path: join(out, 'shots', `${slug(path)}-nojs.jpg`), type: 'jpeg', quality: 75 });
        return new Set(await page.evaluate(visibleWords));
    });
    const reducedMotion = await withPage({ ...DESKTOP, reducedMotion: 'reduce' }, async (page) => {
        await open(page, path);
        const running = new Set();
        await scrollThrough(page, async () => {
            const names = await page.evaluate(() => document.getAnimations()
                .filter((a) => a.playState === 'running')
                // Colour changes and fades are fine with reduced motion. Movement is not.
                .filter((a) => !a.transitionProperty || /^(transform|translate|rotate|scale|top|right|bottom|left|width|height|margin.*|offset-distance)$/.test(a.transitionProperty))
                .map((a) => `${a.animationName || a.transitionProperty || 'script animation'} on ${a.effect?.target?.tagName?.toLowerCase()}.${a.effect?.target?.getAttribute('class') || ''}`));
            names.forEach((n) => running.add(n));
        });
        return [...running];
    });
    const narrow = await withPage({ viewport: { width: 320, height: 640 } }, async (page) => {
        await open(page, path);
        await scrollThrough(page);
        await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
        await page.screenshot({ path: join(out, 'shots', `${slug(path)}-320px.jpg`), type: 'jpeg', quality: 75 });
        return page.evaluate(() => {
            const width = document.documentElement.clientWidth;
            const wide = [...document.querySelectorAll('body *')].filter((el) => el.getBoundingClientRect().right > width + 1);
            return {
                scrollsSideways: document.documentElement.scrollWidth > width + 1,
                widerThanScreen: wide.slice(0, 5).map((el) => el.outerHTML.slice(0, 100)),
            };
        });
    });
    const missing = [...withJs].filter((line) => !withoutJs.has(line));
    return { textBlocksWithJs: withJs.size, missingWithoutJs: missing.length, missingExamples: missing.slice(0, 12), stillMovingWithReducedMotion: reducedMotion, at320px: narrow };
}

async function markup(path) {
    return withPage({ ...DESKTOP, javaScriptEnabled: false }, async (page) => {
        await open(page, path);
        return page.evaluate(() => {
            const all = (selector, read) => [...document.querySelectorAll(selector)].map(read);
            const meta = (key) => all(`meta[name="${key}"],meta[property="${key}"]`, (el) => el.content);
            return {
                lang: document.documentElement.lang,
                title: document.title,
                description: meta('description'),
                canonical: all('link[rel="canonical"]', (el) => el.href),
                headLinks: all('head link', (el) => `${el.rel} ${el.getAttribute('href')}`),
                robots: meta('robots'),
                social: Object.fromEntries(['og:title', 'og:description', 'og:image', 'og:url', 'og:type', 'twitter:card'].map((k) => [k, meta(k)])),
                structuredData: all('script[type="application/ld+json"]', (el) => el.textContent.slice(0, 1500)),
                microdataTypes: all('[itemtype]', (el) => el.getAttribute('itemtype')),
                headings: all('h1,h2,h3,h4,h5,h6', (el) => `${el.tagName} ${el.textContent.trim().slice(0, 90)}`),
                landmarks: all('header,nav,main,aside,footer,[role]', (el) => el.getAttribute('role') || el.tagName.toLowerCase()),
                images: all('img', (el) => ({ src: el.getAttribute('src')?.slice(0, 120), alt: el.getAttribute('alt'), sized: el.hasAttribute('width') && el.hasAttribute('height'), loading: el.loading })).slice(0, 40),
                words: document.body.innerText.trim().split(/\s+/).length,
            };
        });
    });
}

// A mid-range phone on slow 4G, with the latency, bandwidth and CPU slowdown Lighthouse
// uses. A local build has no DNS or TLS cost, so real visits are slower than this.
async function speedRun(path) {
    return withPage(PHONE, async (page, context) => {
        const cdp = await context.newCDPSession(page);
        await cdp.send('Network.enable');
        await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 1.6e6 / 8, uploadThroughput: 750e3 / 8 });
        await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
        const requests = new Map();
        cdp.on('Network.responseReceived', (e) => requests.set(e.requestId, { url: e.response.url, type: e.type, status: e.response.status, kb: 0 }));
        cdp.on('Network.loadingFinished', (e) => { if (requests.has(e.requestId)) requests.get(e.requestId).kb = e.encodedDataLength / 1024; });
        const failed = [];
        page.on('requestfailed', (r) => failed.push(r.url().slice(0, 140)));
        await page.addInitScript(() => {
            window.__speed = { lcp: 0, element: '', cls: 0, blocking: 0 };
            const watch = (type, each) => new PerformanceObserver((list) => list.getEntries().forEach(each)).observe({ type, buffered: true });
            watch('largest-contentful-paint', (e) => { __speed.lcp = e.startTime; __speed.element = e.element?.outerHTML.slice(0, 140) || ''; });
            watch('layout-shift', (e) => { if (!e.hadRecentInput) __speed.cls += e.value; });
            watch('longtask', (e) => { __speed.blocking += Math.max(0, e.duration - 50); });
        });
        await page.goto(base + path, { waitUntil: 'load', timeout: 60000 });
        await page.waitForTimeout(500);
        const speed = await page.evaluate(() => __speed);
        const list = [...requests.values()];
        const sum = (type) => Math.round(list.filter((r) => !type || r.type === type).reduce((total, r) => total + r.kb, 0));
        return {
            lcpMs: Math.round(speed.lcp), lcpElement: speed.element, cls: Number(speed.cls.toFixed(3)), blockingMs: Math.round(speed.blocking),
            totalKb: sum(), scriptKb: sum('Script'), styleKb: sum('Stylesheet'), fontKb: sum('Font'), imageKb: sum('Image'), requests: list.length,
            largest: list.sort((a, b) => b.kb - a.kb).slice(0, 8).map((r) => `${Math.round(r.kb)} KB ${r.type} ${r.url.replace(base, '').slice(0, 120)}`),
            errors: [...list.filter((r) => r.status >= 400).map((r) => `${r.status} ${r.url.replace(base, '').slice(0, 140)}`), ...failed],
        };
    });
}

async function speed(path) {
    const all = [];
    for (let i = 0; i < runs; i++) all.push(await speedRun(path));
    const result = all.at(-1);
    for (const key of ['lcpMs', 'cls', 'blockingMs']) result[key] = median(all.map((run) => run[key]));
    return result;
}

// Checks every internal link in the built site, not only the pages under review.
async function brokenLinks() {
    const files = (await readdir(site, { recursive: true })).filter((file) => file.endsWith('.html'));
    const seen = new Map();
    const broken = new Map();
    for (const file of files) {
        const html = await readFile(join(site, file), 'utf8');
        const from = new URL(file.replace(/index\.html$/, '').replaceAll('\\', '/'), 'https://site.invalid/');
        for (const [, , quoted, bare] of html.matchAll(/<a\s[^>]*?href=(("[^"]*")|([^\s>"']+))/g)) {
            const href = (quoted ? quoted.slice(1, -1) : bare).trim().replaceAll('&amp;', '&');
            let url;
            try {
                url = new URL(href, from);
            } catch {
                continue;
            }
            // Notes are served by a Netlify function, so they never exist on disk.
            if (url.origin !== from.origin || url.pathname.startsWith('/note/')) continue;
            if (!seen.has(url.pathname)) seen.set(url.pathname, Boolean(await resolvePath(site, url.pathname)));
            if (!seen.get(url.pathname)) {
                if (!broken.has(url.pathname)) broken.set(url.pathname, new Set());
                broken.get(url.pathname).add(from.pathname);
            }
        }
    }
    return [...broken].map(([target, sources]) => ({ target, linkedFrom: sources.size, examples: [...sources].slice(0, 3) })).sort((a, b) => b.linkedFrom - a.linkedFrom);
}

async function pool(jobs, size) {
    const queue = [...jobs];
    await Promise.all(Array.from({ length: size }, async () => { while (queue.length) await queue.shift()(); }));
}

const evidence = Object.fromEntries(pages.map((path) => [path, { problems: [] }]));
const attempt = (path, key, work) => async () => {
    try {
        evidence[path][key] = await work();
    } catch (error) {
        evidence[path].problems.push(`${key}: ${error.message.split('\n')[0]}`);
    }
};

await rm(out, { recursive: true, force: true });
await mkdir(join(out, 'shots'), { recursive: true });
try {
    // Speed first and one at a time: anything else running would skew it.
    for (const path of pages) await attempt(path, 'speed', () => speed(path))();
    await pool(pages.flatMap((path) => [
        attempt(path, 'desktop', () => screenshots(path, 'desktop', DESKTOP)),
        attempt(path, 'phone', () => screenshots(path, 'phone', PHONE)),
        attempt(path, 'axeDesktop', () => accessibility(path, DESKTOP)),
        attempt(path, 'axePhone', () => accessibility(path, PHONE)),
        attempt(path, 'keyboard', () => keyboard(path)),
        attempt(path, 'resilience', () => resilience(path)),
        attempt(path, 'markup', () => markup(path)),
    ]), 4);
} finally {
    await browser.close();
    server?.close();
}
const broken = args.url ? null : await brokenLinks();

const pick = (read) => Object.fromEntries(pages.map((path) => [path, read(evidence[path])]));
const save = (name, data) => writeFile(join(out, name), JSON.stringify(data, null, 1));
await save('speed.json', pick((e) => e.speed));
// Reviewers pay for every line they read, so phone results list only what desktop doesn't have.
const onlyNew = (rules, known) => rules.filter((rule) => !known.some((other) => other.id === rule.id && other.count >= rule.count));
await save('accessibility.json', pick(({ axeDesktop: d, axePhone: p, keyboard }) => ({
    desktop: d,
    phoneOnly: d && p ? { violations: onlyNew(p.violations, d.violations), needsAHuman: onlyNew(p.needsAHuman, d.needsAHuman) } : p,
    keyboard: keyboard?.map((stop) => [stop.name || `NO NAME ${stop.element}`, stop.size, stop.changesWhenFocused ? '' : 'NO VISIBLE FOCUS', stop.onScreen ? '' : 'OFF SCREEN'].filter(Boolean).join(' | ')),
})));
await save('resilience.json', pick((e) => e.resilience));
await save('markup.json', pick((e) => e.markup));
if (broken) await save('broken-links.json', broken);

const fails = [];
for (const path of pages) {
    const e = evidence[path];
    if (e.problems.length) fails.push(`${path} could not be fully checked. ${e.problems.join('; ')}`);
    for (const [key, limit] of Object.entries(config.budgets)) {
        if (e.speed && e.speed[key] > limit) fails.push(`${path} ${key} is ${e.speed[key]}, budget ${limit}`);
    }
    if (e.speed?.errors.length) fails.push(`${path} has ${e.speed.errors.length} failed requests, such as ${e.speed.errors[0]}`);
    const rules = new Map();
    for (const view of [e.axeDesktop, e.axePhone]) {
        view?.violations.filter((v) => !v.bestPractice).forEach((v) => rules.set(v.id, Math.max(v.count, rules.get(v.id) || 0)));
    }
    if (rules.size) fails.push(`${path} axe: ${[...rules].map(([id, count]) => `${id} (${count})`).join(', ')}`);
    const unseen = e.keyboard?.filter((stop) => !stop.changesWhenFocused).length;
    if (unseen) fails.push(`${path} ${unseen} of the first ${e.keyboard.length} keyboard stops show no change when focused`);
    const r = e.resilience;
    if (r?.missingWithoutJs) fails.push(`${path} ${r.missingWithoutJs} of ${r.textBlocksWithJs} text blocks are missing without JavaScript`);
    if (r?.stillMovingWithReducedMotion.length) fails.push(`${path} still animates with reduced motion: ${r.stillMovingWithReducedMotion.slice(0, 3).join('; ')}`);
    if (r?.at320px.scrollsSideways) fails.push(`${path} scrolls sideways at 320px wide`);
    const m = e.markup;
    if (m) {
        if (!m.title) fails.push(`${path} has no title`);
        if (m.description.length !== 1 || !m.description[0]) fails.push(`${path} needs exactly one meta description, has ${m.description.filter(Boolean).length}`);
        if (m.canonical.length !== 1) fails.push(`${path} needs exactly one canonical link, has ${m.canonical.length}`);
        const h1s = m.headings.filter((h) => h.startsWith('H1')).length;
        if (h1s !== 1) fails.push(`${path} needs exactly one h1, has ${h1s}`);
    }
}
const titles = Map.groupBy(pages.filter((p) => evidence[p].markup), (p) => evidence[p].markup.title);
for (const [title, paths] of titles) if (paths.length > 1) fails.push(`${paths.join(', ')} share the title "${title}"`);
if (broken?.length) fails.push(`${broken.length} internal link targets do not exist (broken-links.json)`);

const cell = (value) => value ?? 'n/a';
const summary = [
    '# Evidence summary', '',
    `Source: ${args.url || 'local build in _site'}. Speed is ${runs === 1 ? 'one run' : `the median of ${runs} runs`} on an emulated mid-range phone over slow 4G.`, '',
    '| Page | LCP ms | CLS | Blocking ms | Total KB | JS KB | CSS KB | Font KB | Image KB | Shots taken / screens (desktop, phone) |',
    '| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |',
    ...pages.map((path) => {
        const { speed: s = {}, desktop: d, phone: p } = evidence[path];
        return `| ${[path, s.lcpMs, s.cls, s.blockingMs, s.totalKb, s.scriptKb, s.styleKb, s.fontKb, s.imageKb, `${cell(d?.shots)}/${cell(d?.screens)}, ${cell(p?.shots)}/${cell(p?.screens)}`].map(cell).join(' | ')} |`;
    }),
    '', `## Failed checks (${fails.length})`, '', ...(fails.length ? fails.map((f) => `- ${f}`) : ['None.']), '',
].join('\n');
await writeFile(join(out, 'summary.md'), summary);
console.log(summary);
console.log(`Evidence written to ${relative(process.cwd(), out) || out}`);
