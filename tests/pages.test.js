// Every page of the built site: it opens without errors, and nothing it points to on the site is missing.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { brokenLinks } from '../review/links.js';
import { launch, openTab } from './browser.js';
import { built, everyPage, open } from './site.js';

// Old pages with faults of their own. The two posts run their example code instead of showing it.
const KNOWN = ['/stuff/', '/posts/the-google-maps-api/', '/posts/installing-ckeditor-with-standalone-tiddlywiki/'];
const isKnown = (path) => KNOWN.some((known) => path.startsWith(known));

let site;
let browser;
before(async () => { [site, browser] = await Promise.all([open(), launch()]); });
after(async () => { await browser?.close(); site?.close(); });

test('nothing is missing that a page links to or shows', async () => {
    const broken = await brokenLinks(built);
    assert.deepEqual(broken.filter(({ examples }) => !examples.every(isKnown)), []);
});

test('an old tag page leads to one that exists, and has no page of its own', async () => {
    const rules = (await readFile(join(built, '_redirects'), 'utf8')).split('\n').filter((line) => line.startsWith('/')).map((line) => line.split(' '));
    const pages = new Set(await everyPage());
    assert.ok(rules.length);
    // A page wins over a redirect on Netlify, so one that is still built would hide its redirect.
    assert.deepEqual(rules.filter(([from, to]) => pages.has(from) || !pages.has(to)), []);
});

test('every page opens without errors', async () => {
    const pages = (await everyPage()).filter((path) => !isKnown(path));
    // There are over 1,500 tag pages, all made from one template, so a few stand in for them.
    const tags = pages.filter((path) => path.startsWith('/tags/'));
    const queue = [...pages.filter((path) => !tags.includes(path)), ...tags.filter((path, i) => i % 200 === 0)];
    assert.ok(queue.length > 100, `only ${queue.length} pages were built`);
    const wrong = [];
    await Promise.all(Array.from({ length: 4 }, async () => {
        while (queue.length) {
            const path = queue.shift();
            const { page, problems, close } = await openTab(browser, site);
            await page.goto(site.url + path);
            wrong.push(...problems);
            await close();
        }
    }));
    assert.deepEqual(wrong, []);
});

test('the final post wave uses the same background as the following section on a phone and desktop', async (t) => {
    for (const [width, colorScheme] of [[390, 'dark'], [1366, 'light']]) {
        const { page, close } = await openTab(browser, site, { viewport: { width, height: 844 }, colorScheme, reducedMotion: 'reduce' });
        t.after(close);
        await page.goto(`${site.url}/posts/building-epping-forest-finds/`);
        const colors = await page.locator('.wave.next-forest').evaluate((wave) => ({
            following: getComputedStyle(document.querySelector('.more-on')).backgroundColor,
            halves: [...wave.children].map((half) => {
                const style = getComputedStyle(half);
                return { color: style.backgroundColor, mask: style.maskImage };
            }),
        }));
        assert.equal(colors.halves.length, 2);
        for (const half of colors.halves) {
            assert.equal(half.color, colors.following);
            assert.match(half.mask, /data:image\/svg\+xml/);
        }
    }
});

test('Forest Finds has a compact still on the home page without removing the films from its post', async (t) => {
    const path = '/posts/building-epping-forest-finds/';
    for (const width of [390, 1366]) {
        const { page, problems, close } = await openTab(browser, site, { viewport: { width, height: 844 }, reducedMotion: 'reduce' });
        t.after(close);
        await page.goto(site.url + '/');
        const entry = page.locator('.entry').filter({ has: page.locator(`.entry-link[href="${path}"]`) });
        assert.equal(await entry.count(), 1);
        const screenshot = entry.locator('.entry-screenshot');
        assert.equal(await screenshot.count(), 1);
        assert.equal(await screenshot.getAttribute('href'), path);
        assert.equal(await entry.locator('.entry-shots, .entry-shot, video').count(), 0);
        await screenshot.scrollIntoViewIfNeeded();
        const image = screenshot.locator('img');
        await image.evaluate((img) => img.decode());
        const size = await image.evaluate((img) => ({
            natural: [img.naturalWidth, img.naturalHeight],
            rendered: [img.width, img.height],
            documentWidth: document.documentElement.scrollWidth,
            alt: img.alt,
        }));
        assert.deepEqual(size.natural, [1060, 668]);
        assert.ok(size.rendered[0] <= 380 && size.rendered[0] > 0);
        assert.ok(size.rendered[1] <= 242 && size.rendered[1] > 0);
        assert.ok(size.documentWidth <= width);
        assert.match(size.alt, /3D overview of Epping Forest.*Loughton/);
        await screenshot.click();
        await page.waitForURL(site.url + path);
        assert.equal(await page.locator('.screen-fan .screen[data-poster]').count(), 4);
        assert.deepEqual(problems, []);
    }
});

test('the Forest Finds post has its own generated 3D social card', async (t) => {
    const { page, problems, close } = await openTab(browser, site);
    t.after(close);
    await page.goto(site.url + '/posts/building-epping-forest-finds/');
    const meta = (property) => page.locator(`meta[property="${property}"]`).getAttribute('content');
    assert.equal(await meta('og:title'), 'Building Epping Forest Finds with AI agents');
    assert.equal(await meta('og:description'), 'What building an offline-first map with AI agents taught me about engineering, trust and fast feedback.');
    assert.match(await meta('og:image:alt'), /Loughton.*St John the Baptist Church.*Lopping Hall.*blue plaque/);
    const image = new URL(await meta('og:image'));
    assert.equal(image.pathname, '/cards/posts/building-epping-forest-finds.jpg');
    assert.equal(await meta('og:image:width'), '1200');
    assert.equal(await meta('og:image:height'), '630');
    const size = await page.evaluate(async (path) => {
        const img = new Image();
        img.src = path;
        await img.decode();
        return [img.naturalWidth, img.naturalHeight];
    }, image.pathname);
    assert.deepEqual(size, [1200, 630]);
    assert.deepEqual(problems, []);
});

test('the Forest Finds coins glint on interaction but respect reduced motion', async (t) => {
    for (const reducedMotion of ['no-preference', 'reduce']) {
        const { page, close } = await openTab(browser, site, { viewport: { width: 1366, height: 900 }, reducedMotion });
        t.after(close);
        await page.goto(`${site.url}/posts/building-epping-forest-finds/`);
        const coins = page.locator('.community-showcase .rank-coin');
        assert.equal(await coins.count(), 7);
        const coin = coins.first();
        await coin.scrollIntoViewIfNeeded();
        await coin.hover();
        const effect = await coin.evaluate((el) => ({
            pulse: getComputedStyle(el).animationName,
            glint: getComputedStyle(el, '::after').animationName,
            brightness: getComputedStyle(el.querySelector('img')).filter,
        }));
        if (reducedMotion === 'reduce') {
            assert.equal(effect.pulse, 'none');
            assert.equal(effect.glint, 'none');
            assert.match(effect.brightness, /brightness/);
        } else {
            assert.equal(effect.pulse, 'rank-coin-pulse');
            assert.equal(effect.glint, 'rank-coin-glint');
        }
    }
});

test('searching the notes finds one by the words in its drawing', async (t) => {
    const { page, problems, close } = await openTab(browser, site);
    t.after(close);
    await page.goto(`${site.url}/notes/`);
    await page.getByRole('button', { name: 'Search the notes' }).click();
    const box = page.getByRole('searchbox');
    const found = page.locator('.found-notes a');
    await box.fill('pigeon');
    await found.first().waitFor();
    assert.ok(await found.count() < 10, 'only the notes that match are shown');
    await box.fill('zzzzzz');
    await page.getByText('No notes match').waitFor();
    assert.equal(await found.count(), 0);
    await page.getByRole('button', { name: 'Close the search' }).click();
    await page.locator('.bands').waitFor();
    assert.deepEqual(problems, []);
});

test('the Keep it simple talk plays with captions, and its post has the words', async (t) => {
    const { page, problems, close } = await openTab(browser, site);
    t.after(close);
    for (const path of ['/talks/', '/', '/posts/kiss-complexity-killed-the-cat/']) {
        await page.goto(site.url + path);
        await page.click('.recording[data-captions]');
        const captions = await page.locator('.recording video').evaluate(async (video) => {
            const { track } = video.querySelector('track');
            const loaded = new Promise((resolve) => video.querySelector('track').addEventListener('load', resolve));
            track.mode = 'showing';
            await loaded;
            return track.cues.length;
        });
        assert.ok(captions > 300, `${path} has ${captions} captions`);
    }
    await page.click('.transcript summary');
    assert.match(await page.locator('.transcript p').first().innerText(), /^Lovely\. I'm Simon McManus/);
    assert.deepEqual(problems, []);
});
