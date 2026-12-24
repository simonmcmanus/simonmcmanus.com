// Every page of the built site: it opens without errors, and nothing it points to on the site is missing.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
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

test('searching the notes finds one by the words in its drawing', { skip: !existsSync(join(built, 'js/note-search.js')) && 'Notes has no search yet' }, async (t) => {
    const { page, problems, close } = await openTab(browser, site);
    t.after(close);
    await page.goto(`${site.url}/notes/`);
    await page.fill('#note-search', 'pigeon');
    await page.locator('.found-notes a:visible').first().waitFor();
    assert.ok(await page.locator('.found-notes a:visible').count() < 27, 'only the notes that match are shown');
    await page.fill('#note-search', 'zzzzzz');
    await page.locator('.found-notes a:visible').first().waitFor({ state: 'hidden' });
    assert.deepEqual(problems, []);
});
